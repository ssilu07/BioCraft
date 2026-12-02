/**
 * AdManager.ts
 * Unified Google AdMob Controller for BioCraft (Banner, Interstitial, Rewarded).
 * Automatically respects Pro Subscription status and enforces anti-spam cooldowns.
 */

import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
  AdOptions,
  RewardAdOptions,
  AdMobRewardItem,
  RewardAdPluginEvents,
  InterstitialAdPluginEvents,
} from '@capacitor-community/admob';
import { MONETIZATION_CONFIG } from '../config/monetizationConfig';

class AdManagerService {
  private initialized = false;
  private isNative = false;
  private bannerVisible = false;
  private interstitialLoaded = false;
  private lastInterstitialShownAt = 0;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
  }

  async initialize(): Promise<void> {
    if (this.initialized || !this.isNative) return;
    try {
      await AdMob.initialize({
        initializeForTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
      });
      this.initialized = true;
      this.prepareInterstitial();
    } catch (err) {
      console.warn('[AdManager] Init skipped or failed:', err);
    }
  }

  async showBanner(isPro: boolean): Promise<void> {
    if (isPro) {
      await this.hideBanner();
      return;
    }
    if (!this.isNative) return;
    await this.initialize();
    if (this.bannerVisible) return;

    const options: BannerAdOptions = {
      adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_BANNER,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
    };

    try {
      await AdMob.showBanner(options);
      this.bannerVisible = true;
    } catch (err) {
      console.warn('[AdManager] showBanner failed:', err);
    }
  }

  async hideBanner(): Promise<void> {
    if (!this.isNative || !this.bannerVisible) return;
    try {
      await AdMob.hideBanner();
      this.bannerVisible = false;
    } catch (err) {
      console.warn('[AdManager] hideBanner failed:', err);
    }
  }

  async prepareInterstitial(): Promise<void> {
    if (!this.isNative) return;
    await this.initialize();
    const options: AdOptions = {
      adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_INTERSTITIAL,
      isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
    };
    try {
      await AdMob.prepareInterstitial(options);
      this.interstitialLoaded = true;
    } catch (err) {
      this.interstitialLoaded = false;
      console.warn('[AdManager] prepareInterstitial failed:', err);
    }
  }

  async showInterstitialIfReady(isPro: boolean): Promise<boolean> {
    if (isPro || !this.isNative) return false;

    const now = Date.now();
    if (now - this.lastInterstitialShownAt < MONETIZATION_CONFIG.INTERSTITIAL_COOLDOWN_MS) {
      return false;
    }

    await this.initialize();
    try {
      if (!this.interstitialLoaded) {
        await this.prepareInterstitial();
      }
      const listener = await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
        listener.remove();
        this.interstitialLoaded = false;
        this.prepareInterstitial();
      });
      await AdMob.showInterstitial();
      this.lastInterstitialShownAt = Date.now();
      this.interstitialLoaded = false;
      return true;
    } catch (err) {
      console.warn('[AdManager] showInterstitial failed:', err);
      this.interstitialLoaded = false;
      this.prepareInterstitial();
      return false;
    }
  }

  async showRewardedAd(): Promise<boolean> {
    // In browser preview, simulate a successful rewarded ad so developer can test the unlock flow
    if (!this.isNative) {
      return true;
    }

    await this.initialize();
    return new Promise<boolean>(async (resolve) => {
      let rewarded = false;
      const handles: Array<{ remove: () => Promise<void> }> = [];

      const cleanup = async () => {
        for (const h of handles) {
          try {
            await h.remove();
          } catch {
            // ignore
          }
        }
      };

      try {
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Rewarded, (_reward: AdMobRewardItem) => {
            rewarded = true;
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Dismissed, async () => {
            await cleanup();
            resolve(rewarded);
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, async () => {
            await cleanup();
            resolve(false);
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.FailedToShow, async () => {
            await cleanup();
            resolve(false);
          })
        );

        const options: RewardAdOptions = {
          adId: MONETIZATION_CONFIG.ADMOB_IDS.ANDROID_REWARDED,
          isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        };
        await AdMob.prepareRewardVideoAd(options);
        await AdMob.showRewardVideoAd();
      } catch (err) {
        console.warn('[AdManager] showRewardedAd failed:', err);
        await cleanup();
        resolve(false);
      }
    });
  }
}

export const adManager = new AdManagerService();
