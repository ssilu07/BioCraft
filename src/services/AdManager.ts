/**
 * AdManager.ts
 * Unified Google AdMob Controller for BioCraft (Banner, Interstitial, Rewarded).
 * - Automatically respects Pro Subscription & 15-min Rewarded Pass status
 * - Tracks live Adaptive Banner height and publishes `--ad-banner-height` CSS var
 *   so HUD panels, Codon ribbon, and microscope controls NEVER overlap or clip
 * - Single-flight preloading with safe retry backoff for high show rate & zero wasted requests
 * - Strict cooldown & natural-break pacing (policy-safe, non-spammy)
 */

import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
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

  // Banner state
  private bannerVisible = false;
  private bannerHeightPx = 0;
  private bannerListenersBound = false;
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
  }

  // ---------------------------------------------------------------------------
  // Banner Height Subscription (drives CSS var & React state)
  // ---------------------------------------------------------------------------
  getBannerHeight(): number {
    return this.bannerHeightPx;
  }

  onBannerHeightChange(listener: BannerHeightListener): () => void {
    this.bannerHeightListeners.add(listener);
    listener(this.bannerHeightPx);
    return () => {
      this.bannerHeightListeners.delete(listener);
    };
  }

  private setBannerHeight(heightPx: number): void {
    const clamped = Math.max(0, Math.round(heightPx));
    if (this.bannerHeightPx === clamped) return;
    this.bannerHeightPx = clamped;

    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--ad-banner-height', `${clamped}px`);
    }

    for (const listener of this.bannerHeightListeners) {
      try {
        listener(clamped);
      } catch {
        // ignore subscriber errors
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Core Initialization
  // ---------------------------------------------------------------------------
  async initialize(): Promise<void> {
    if (this.initialized || !this.isNative) return;
    if (this.initializingPromise) return this.initializingPromise;

    this.initializingPromise = (async () => {
      try {
        await AdMob.initialize({
          initializeForTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        });
        this.initialized = true;
        await this.bindBannerListeners();
        await this.bindInterstitialListeners();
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
      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (info: AdMobBannerSize) => {
        if (!this.isProActive && this.bannerVisible && info && info.height > 0) {
          this.setBannerHeight(info.height);
        }
      });
      await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        if (!this.isProActive && this.bannerVisible && this.bannerHeightPx === 0) {
          // Adaptive banner safe fallback height until SizeChanged reports exact px
          this.setBannerHeight(60);
        }
      });
      await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        if (this.bannerHeightPx !== 0) {
          this.setBannerHeight(0);
        }
      });
    } catch (err) {
      console.warn('[AdManager] bindBannerListeners failed:', err);
    }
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
        if (!this.isProActive) {
          void this.prepareInterstitial(false);
        }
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
  // Banner Controls
  // ---------------------------------------------------------------------------
  async showBanner(isPro: boolean): Promise<void> {
    this.isProActive = isPro;
    if (isPro) {
      await this.hideBanner();
      return;
    }
    if (!this.isNative) {
      this.setBannerHeight(0);
      return;
    }

    await this.initialize();
    if (!this.initialized) return;

    // Preload interstitial for active free users right after init
    void this.prepareInterstitial(false);

    if (this.bannerVisible) {
      try {
        await AdMob.resumeBanner();
        if (this.bannerHeightPx === 0) {
          this.setBannerHeight(60);
        }
      } catch {
        // Fallback: re-request banner below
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
    this.clearInterstitialRetry();
    this.setBannerHeight(0);

    if (!this.isNative || !this.bannerVisible) return;
    try {
      await AdMob.hideBanner();
    } catch (err) {
      console.warn('[AdManager] hideBanner failed:', err);
    }
  }

  // ---------------------------------------------------------------------------
  // Interstitial Controls (High Show Rate + Respectful Pacing)
  // ---------------------------------------------------------------------------
  async prepareInterstitial(isPro = this.isProActive): Promise<void> {
    if (isPro || !this.isNative) return;
    if (this.interstitialLoaded || this.isPreparingInterstitial || this.isShowingInterstitial) {
      return;
    }

    await this.initialize();
    if (!this.initialized || this.isProActive) return;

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
    if (isPro || !this.isNative || this.isShowingInterstitial || this.isShowingRewarded) {
      return false;
    }

    const now = Date.now();
    const force = Boolean(opts.force);

    // Grace period from cold start so users never get hit immediately on launch
    const minLaunchGrace = force ? 10 * 1000 : MONETIZATION_CONFIG.INTERSTITIAL_FIRST_DELAY_MS;
    if (now - this.sessionStartedAt < minLaunchGrace) {
      void this.prepareInterstitial(false);
      return false;
    }

    // Cooldown between consecutive interstitials
    if (now - this.lastInterstitialShownAt < MONETIZATION_CONFIG.INTERSTITIAL_COOLDOWN_MS) {
      if (!force) {
        this.interstitialActionCount += 1;
      }
      void this.prepareInterstitial(false);
      return false;
    }

    // For minor transitions (mode switch / closing a lab drawer), require at least N actions
    if (!force) {
      this.interstitialActionCount += 1;
      if (this.interstitialActionCount < MONETIZATION_CONFIG.INTERSTITIAL_MIN_ACTIONS) {
        void this.prepareInterstitial(false);
        return false;
      }
    }

    await this.initialize();
    if (!this.initialized) return false;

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
      void this.prepareInterstitial(false);
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Rewarded Video Controls (Lazy Preload + Instant Playback)
  // ---------------------------------------------------------------------------
  async prepareRewarded(isPro = this.isProActive): Promise<void> {
    if (isPro || !this.isNative) return;
    if (this.rewardedLoaded || this.isPreparingRewarded || this.isShowingRewarded) return;

    await this.initialize();
    if (!this.initialized) return;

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
    if (!this.initialized) return false;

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
