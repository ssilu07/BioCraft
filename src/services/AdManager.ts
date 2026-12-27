/**
 * AdManager.ts
 * Unified Google AdMob Controller for BioCraft (Banner, Interstitial, Rewarded).
 * - Uses native `BannerDock` plugin on Android so banner ads live in a dedicated
 *   non-overlapping LinearLayout container stacked strictly BELOW the WebView
 *   (zero overlap with 3D cell canvas, HUD controls, Lab Hub, or modals)
 * - Gathers Google UMP consent before initializing MobileAds
 * - Automatically switches to Google Test Ad IDs in debug/dev builds
 * - Never hides the banner on `visibilitychange` and safely recovers on resume/online
 * - Strict cooldown & natural-break pacing for interstitials
 */

import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
  BannerAdPluginEvents,
  AdMobBannerSize,
  AdOptions,
  RewardAdOptions,
  AdMobRewardItem,
  RewardAdPluginEvents,
  InterstitialAdPluginEvents,
} from '@capacitor-community/admob';
import { MONETIZATION_CONFIG } from '../config/monetizationConfig';

interface BannerDockPlugin {
  showBanner(options: { adId: string; isTesting?: boolean }): Promise<{ docked: boolean }>;
  hideBanner(): Promise<{ hidden: boolean }>;
  setTheme(options: { theme: 'dark' | 'light' }): Promise<void>;
  addListener(
    eventName: 'bannerLoaded',
    listenerFunc: (info: { docked: boolean; widthDp: number; heightDp: number }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'bannerFailed',
    listenerFunc: (info: { code: number; message: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'bannerHidden',
    listenerFunc: (info: { docked: boolean }) => void
  ): Promise<PluginListenerHandle>;
}

const BannerDock = registerPlugin<BannerDockPlugin>('BannerDock');

type BannerHeightListener = (heightPx: number) => void;

export interface InterstitialTriggerOptions {
  /** True for major natural breaks (cell burst/autopsy, reset, mission complete, daily complete) */
  force?: boolean;
  /** Optional debug label */
  reason?: string;
}

class AdManagerService {
  private initialized = false;
  private initializingPromise: Promise<void> | null = null;
  private isNative = false;
  private isProActive = false;
  private canRequestAds = true;
  private useNativeBannerDock = false;

  // Banner state
  private bannerVisible = false;
  private bannerDocked = false;
  private bannerHeightPx = 0;
  private bannerListenersBound = false;
  private lifecycleListenersBound = false;
  private bannerRetryTimer: number | null = null;
  private bannerRetryAttempt = 0;
  private currentTheme: 'dark' | 'light' = 'dark';
  private bannerHeightListeners = new Set<BannerHeightListener>();

  // Interstitial state
  private readonly sessionStartedAt = Date.now();
  private interstitialLoaded = false;
  private isPreparingInterstitial = false;
  private isShowingInterstitial = false;
  private interstitialListenersBound = false;
  private lastInterstitialShownAt = 0;
  private interstitialActionCount = 0;
  private interstitialRetryTimer: number | null = null;
  private interstitialRetryAttempt = 0;

  // Rewarded state
  private rewardedLoaded = false;
  private isPreparingRewarded = false;
  private isShowingRewarded = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.useNativeBannerDock =
      this.isNative &&
      Capacitor.getPlatform() === 'android' &&
      Capacitor.isPluginAvailable('BannerDock');
  }

  // ---------------------------------------------------------------------------
  // Banner Height & Dock State (drives CSS vars & React state)
  // ---------------------------------------------------------------------------
  getBannerHeight(): number {
    return this.bannerHeightPx;
  }

  isBannerDocked(): boolean {
    return this.bannerDocked;
  }

  onBannerHeightChange(listener: BannerHeightListener): () => void {
    this.bannerHeightListeners.add(listener);
    listener(this.bannerHeightPx);
    return () => {
      this.bannerHeightListeners.delete(listener);
    };
  }

  private setBannerDockedState(docked: boolean): void {
    this.bannerDocked = docked;
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (docked) {
        // Native LinearLayout already shrunk the WebView strictly above the banner;
        // keep CSS offset 0px and let :root[data-ad-banner="docked"] zero --safe-bottom.
        root.setAttribute('data-ad-banner', 'docked');
        root.style.setProperty('--ad-banner-height', '0px');
      } else if (this.bannerHeightPx > 0) {
        root.setAttribute('data-ad-banner', 'overlay');
      } else {
        root.removeAttribute('data-ad-banner');
      }
    }
  }

  private setBannerHeight(heightPx: number): void {
    // When the native non-overlapping dock is active, the WebView itself is already
    // sized strictly above the banner — CSS height offset must remain 0px.
    const clamped = this.useNativeBannerDock ? 0 : Math.max(0, Math.round(heightPx));
    if (this.bannerHeightPx === clamped) return;
    this.bannerHeightPx = clamped;

    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.style.setProperty('--ad-banner-height', `${clamped}px`);
      if (!this.bannerDocked) {
        if (clamped > 0) {
          root.setAttribute('data-ad-banner', 'overlay');
        } else {
          root.removeAttribute('data-ad-banner');
        }
      }
    }

    for (const listener of this.bannerHeightListeners) {
      try {
        listener(clamped);
      } catch {
        // ignore subscriber errors
      }
    }
  }

  async setBannerTheme(theme: 'dark' | 'light'): Promise<void> {
    this.currentTheme = theme;
    if (!this.useNativeBannerDock) return;
    try {
      await BannerDock.setTheme({ theme });
    } catch {
      // ignore if plugin unavailable
    }
  }

  // ---------------------------------------------------------------------------
  // Core Initialization (UMP Consent -> AdMob SDK -> Listeners)
  // ---------------------------------------------------------------------------
  async initialize(): Promise<void> {
    if (this.initialized || !this.isNative) return;
    if (this.initializingPromise) return this.initializingPromise;

    this.initializingPromise = (async () => {
      try {
        // 1. Gather Google UMP Consent before requesting ads (EEA/UK/CH compliance)
        try {
          let consent = await AdMob.requestConsentInfo();
          if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
            consent = await AdMob.showConsentForm();
          }
          this.canRequestAds = consent.canRequestAds !== false;
        } catch {
          // Offline or UMP not configured — degrade gracefully
          this.canRequestAds = true;
        }

        if (!this.canRequestAds) {
          return;
        }

        // 2. Initialize AdMob SDK
        await AdMob.initialize({
          initializeForTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        });
        this.initialized = true;
        await this.bindBannerListeners();
        await this.bindInterstitialListeners();
        this.bindLifecycleRecovery();

        if (this.useNativeBannerDock) {
          void this.setBannerTheme(this.currentTheme);
        }
      } catch (err) {
        console.warn('[AdManager] Init skipped or failed:', err);
      } finally {
        this.initializingPromise = null;
      }
    })();

    return this.initializingPromise;
  }

  private async bindBannerListeners(): Promise<void> {
    if (this.bannerListenersBound || !this.isNative) return;
    this.bannerListenersBound = true;
    try {
      if (this.useNativeBannerDock) {
        await BannerDock.addListener('bannerLoaded', () => {
          this.bannerRetryAttempt = 0;
          this.clearBannerRetry();
          if (!this.isProActive && this.bannerVisible) {
            this.setBannerDockedState(true);
            this.setBannerHeight(0);
          }
        });
        await BannerDock.addListener('bannerFailed', () => {
          this.setBannerDockedState(false);
          this.setBannerHeight(0);
          this.scheduleBannerRetry();
        });
        await BannerDock.addListener('bannerHidden', () => {
          this.setBannerDockedState(false);
          this.setBannerHeight(0);
        });
        return;
      }

      // Fallback listener path (e.g. non-Android native platforms)
      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (info: AdMobBannerSize) => {
        if (!this.isProActive && this.bannerVisible && info && info.height > 0) {
          this.setBannerHeight(info.height);
        } else if (info && info.height === 0) {
          this.setBannerHeight(0);
        }
      });
      await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        this.bannerRetryAttempt = 0;
        this.clearBannerRetry();
        if (!this.isProActive && this.bannerVisible && this.bannerHeightPx === 0) {
          this.setBannerHeight(60);
        }
      });
      await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        if (this.bannerHeightPx !== 0) {
          this.setBannerHeight(0);
        }
        this.scheduleBannerRetry();
      });
    } catch (err) {
      console.warn('[AdManager] bindBannerListeners failed:', err);
    }
  }

  private bindLifecycleRecovery(): void {
    if (this.lifecycleListenersBound || typeof document === 'undefined') return;
    this.lifecycleListenersBound = true;

    const recoverBanner = () => {
      if (!this.isNative || !this.initialized || this.isProActive || !this.canRequestAds) return;
      // Never hide banner on visibilitychange; only restore/retry when visible or back online
      if (!this.bannerDocked && this.bannerHeightPx === 0) {
        void this.showBanner(false);
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        recoverBanner();
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', recoverBanner);
    }
  }

  private clearBannerRetry(): void {
    if (this.bannerRetryTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.bannerRetryTimer);
      this.bannerRetryTimer = null;
    }
  }

  private scheduleBannerRetry(): void {
    if (this.isProActive || !this.isNative || typeof window === 'undefined') return;
    this.clearBannerRetry();
    const delayMs = Math.min(120000, 15000 * Math.pow(2, this.bannerRetryAttempt));
    this.bannerRetryAttempt = Math.min(this.bannerRetryAttempt + 1, 4);
    this.bannerRetryTimer = window.setTimeout(() => {
      this.bannerRetryTimer = null;
      if (!this.isProActive && !this.bannerDocked && this.bannerHeightPx === 0) {
        void this.showBanner(false);
      }
    }, delayMs);
  }

  private async bindInterstitialListeners(): Promise<void> {
    if (this.interstitialListenersBound || !this.isNative) return;
    this.interstitialListenersBound = true;
    try {
      await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
        this.interstitialLoaded = true;
        this.isPreparingInterstitial = false;
        this.interstitialRetryAttempt = 0;
        this.clearInterstitialRetry();
      });
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
        this.interstitialLoaded = false;
        this.isPreparingInterstitial = false;
        this.scheduleInterstitialRetry();
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
        this.isShowingInterstitial = true;
        this.interstitialLoaded = false;
      });
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => {
        this.isShowingInterstitial = false;
        this.interstitialLoaded = false;
        this.scheduleInterstitialRetry(4000);
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
        this.isShowingInterstitial = false;
        this.interstitialLoaded = false;
      });
    } catch (err) {
      console.warn('[AdManager] bindInterstitialListeners failed:', err);
    }
  }

  private clearInterstitialRetry(): void {
    if (this.interstitialRetryTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.interstitialRetryTimer);
      this.interstitialRetryTimer = null;
    }
  }

  private scheduleInterstitialRetry(overrideDelayMs?: number): void {
    if (this.isProActive || !this.isNative || typeof window === 'undefined') return;
    this.clearInterstitialRetry();
    const backoff =
      overrideDelayMs ?? Math.min(60000, 10000 * Math.pow(2, this.interstitialRetryAttempt));
    this.interstitialRetryAttempt = Math.min(this.interstitialRetryAttempt + 1, 4);
    this.interstitialRetryTimer = window.setTimeout(() => {
      this.interstitialRetryTimer = null;
      if (!this.isProActive && !this.interstitialLoaded && !this.isShowingInterstitial) {
        void this.prepareInterstitial(false);
      }
    }, backoff);
  }

  // ---------------------------------------------------------------------------
  // Banner Controls (Dedicated Native Non-Overlapping Dock on Android)
  // ---------------------------------------------------------------------------
  async showBanner(isPro: boolean): Promise<void> {
    this.isProActive = isPro;
    if (isPro) {
      await this.hideBanner();
      return;
    }
    if (!this.isNative) {
      this.setBannerDockedState(false);
      this.setBannerHeight(0);
      return;
    }

    await this.initialize();
    if (!this.initialized || !this.canRequestAds || this.isProActive) return;

    if (this.useNativeBannerDock) {
      try {
        this.bannerVisible = true;
        await BannerDock.setTheme({ theme: this.currentTheme });
        await BannerDock.showBanner({
          adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_BANNER,
          isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        });
      } catch (err) {
        this.bannerVisible = false;
        this.setBannerDockedState(false);
        this.setBannerHeight(0);
        console.warn('[AdManager] BannerDock.showBanner failed:', err);
      }
      return;
    }

    // Fallback for non-Android native platforms
    if (this.bannerVisible) {
      try {
        await AdMob.resumeBanner();
        if (this.bannerHeightPx === 0) {
          this.setBannerHeight(60);
        }
      } catch {
        this.bannerVisible = false;
      }
      if (this.bannerVisible) return;
    }

    const options: BannerAdOptions = {
      adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_BANNER,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
    };

    try {
      this.bannerVisible = true;
      await AdMob.showBanner(options);
    } catch (err) {
      this.bannerVisible = false;
      this.setBannerHeight(0);
      console.warn('[AdManager] showBanner failed:', err);
    }
  }

  async hideBanner(): Promise<void> {
    this.isProActive = true;
    this.clearBannerRetry();
    this.clearInterstitialRetry();
    this.setBannerDockedState(false);
    this.setBannerHeight(0);

    if (!this.isNative || !this.bannerVisible) return;
    this.bannerVisible = false;
    try {
      if (this.useNativeBannerDock) {
        await BannerDock.hideBanner();
      } else {
        await AdMob.hideBanner();
      }
    } catch (err) {
      console.warn('[AdManager] hideBanner failed:', err);
    }
  }

  // ---------------------------------------------------------------------------
  // Interstitial Controls (High Show Rate + Respectful Pacing)
  // ---------------------------------------------------------------------------
  async prepareInterstitial(isPro = this.isProActive): Promise<void> {
    if (isPro || !this.isNative || !this.canRequestAds) return;
    if (this.interstitialLoaded || this.isPreparingInterstitial || this.isShowingInterstitial) {
      return;
    }

    await this.initialize();
    if (!this.initialized || !this.canRequestAds || this.isProActive) return;

    this.isPreparingInterstitial = true;
    const options: AdOptions = {
      adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_INTERSTITIAL,
      isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
    };

    try {
      await AdMob.prepareInterstitial(options);
      this.interstitialLoaded = true;
      this.interstitialRetryAttempt = 0;
    } catch (err) {
      this.interstitialLoaded = false;
      console.warn('[AdManager] prepareInterstitial failed:', err);
      this.scheduleInterstitialRetry();
    } finally {
      this.isPreparingInterstitial = false;
    }
  }

  async showInterstitialIfReady(
    isPro: boolean,
    opts: InterstitialTriggerOptions = {}
  ): Promise<boolean> {
    this.isProActive = isPro;
    if (isPro || !this.isNative || !this.canRequestAds || this.isShowingInterstitial || this.isShowingRewarded) {
      return false;
    }

    const now = Date.now();
    const force = Boolean(opts.force);

    // Grace period from cold start so users never get hit immediately on launch
    const minLaunchGrace = force ? 15 * 1000 : MONETIZATION_CONFIG.INTERSTITIAL_FIRST_DELAY_MS;
    if (now - this.sessionStartedAt < minLaunchGrace) {
      return false;
    }

    // Cooldown between consecutive interstitials
    if (now - this.lastInterstitialShownAt < MONETIZATION_CONFIG.INTERSTITIAL_COOLDOWN_MS) {
      if (!force) {
        this.interstitialActionCount += 1;
      }
      return false;
    }

    // For minor transitions (closing a lab modal), require at least N actions
    if (!force) {
      this.interstitialActionCount += 1;
      if (this.interstitialActionCount < MONETIZATION_CONFIG.INTERSTITIAL_MIN_ACTIONS) {
        // Preload right before threshold so the next natural break has an ad ready
        if (this.interstitialActionCount === MONETIZATION_CONFIG.INTERSTITIAL_MIN_ACTIONS - 1) {
          void this.prepareInterstitial(false);
        }
        return false;
      }
    }

    await this.initialize();
    if (!this.initialized || !this.canRequestAds) return false;

    // Never stall gameplay waiting for a network fetch — only show when already loaded
    if (!this.interstitialLoaded) {
      void this.prepareInterstitial(false);
      return false;
    }

    try {
      this.isShowingInterstitial = true;
      this.interstitialLoaded = false;
      this.lastInterstitialShownAt = Date.now();
      this.interstitialActionCount = 0;
      await AdMob.showInterstitial();
      return true;
    } catch (err) {
      this.isShowingInterstitial = false;
      this.interstitialLoaded = false;
      console.warn('[AdManager] showInterstitial failed:', err);
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Rewarded Video Controls (Lazy Preload + Instant Playback)
  // ---------------------------------------------------------------------------
  async prepareRewarded(isPro = this.isProActive): Promise<void> {
    if (isPro || !this.isNative || !this.canRequestAds) return;
    if (this.rewardedLoaded || this.isPreparingRewarded || this.isShowingRewarded) return;

    await this.initialize();
    if (!this.initialized || !this.canRequestAds) return;

    this.isPreparingRewarded = true;
    const options: RewardAdOptions = {
      adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_REWARDED,
      isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
    };

    try {
      await AdMob.prepareRewardVideoAd(options);
      this.rewardedLoaded = true;
    } catch (err) {
      this.rewardedLoaded = false;
      console.warn('[AdManager] prepareRewarded failed:', err);
    } finally {
      this.isPreparingRewarded = false;
    }
  }

  async showRewardedAd(): Promise<boolean> {
    // In browser preview, simulate a successful rewarded ad so developer can test the unlock flow
    if (!this.isNative) {
      return true;
    }
    if (this.isShowingRewarded) {
      return false;
    }

    await this.initialize();
    if (!this.initialized || !this.canRequestAds) return false;

    this.isShowingRewarded = true;

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let rewarded = false;
      const handles: PluginListenerHandle[] = [];

      const safetyTimer =
        typeof window !== 'undefined'
          ? window.setTimeout(() => {
              void finish(false);
            }, 60000)
          : null;

      const finish = async (result: boolean) => {
        if (settled) return;
        settled = true;
        if (safetyTimer !== null && typeof window !== 'undefined') {
          window.clearTimeout(safetyTimer);
        }
        this.isShowingRewarded = false;
        this.rewardedLoaded = false;
        for (const h of handles) {
          try {
            await h.remove();
          } catch {
            // ignore
          }
        }
        resolve(result);
      };

      void (async () => {
        try {
          handles.push(
            await AdMob.addListener(RewardAdPluginEvents.Rewarded, (_reward: AdMobRewardItem) => {
              rewarded = true;
            })
          );
          handles.push(
            await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
              void finish(rewarded);
            })
          );
          handles.push(
            await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
              void finish(false);
            })
          );
          handles.push(
            await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
              void finish(false);
            })
          );

          if (!this.rewardedLoaded) {
            const options: RewardAdOptions = {
              adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_REWARDED,
              isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
            };
            await AdMob.prepareRewardVideoAd(options);
            this.rewardedLoaded = true;
          }

          await AdMob.showRewardVideoAd();
        } catch (err) {
          console.warn('[AdManager] showRewardedAd failed:', err);
          void finish(false);
        }
      })();
    });
  }
}

export const adManager = new AdManagerService();
