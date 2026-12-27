/**
 * monetizationConfig.ts
 * Centralized AdMob & Google Play Subscription Configuration for BioCraft.
 *
 * Automatically uses Google's official AdMob Test IDs in dev/debug Android builds
 * (detected via Vite `DEV` or `window.AndroidBuildInfo.isDebug()`), and real
 * production AdMob Ad Unit IDs in signed release builds.
 */

export const TEST_ANDROID_ADMOB_IDS = {
  ANDROID_BANNER: 'ca-app-pub-3940256099942544/6300978111',
  ANDROID_INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
  ANDROID_REWARDED: 'ca-app-pub-3940256099942544/5224354917',
} as const;

export const PROD_ANDROID_ADMOB_IDS = {
  ANDROID_BANNER: 'ca-app-pub-1811294933992844/9739201630',
  ANDROID_INTERSTITIAL: 'ca-app-pub-1811294933992844/6868836579',
  ANDROID_REWARDED: 'ca-app-pub-1811294933992844/1233578543',
} as const;

export function isDebugAdEnvironment(): boolean {
  const isViteDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  const isAndroidDebug = Boolean(
    typeof window !== 'undefined' &&
      (window as unknown as { AndroidBuildInfo?: { isDebug?: () => boolean } }).AndroidBuildInfo?.isDebug?.()
  );
  return isViteDev || isAndroidDebug;
}

export function getActiveAdMobIds() {
  return isDebugAdEnvironment() ? TEST_ANDROID_ADMOB_IDS : PROD_ANDROID_ADMOB_IDS;
}

export const MONETIZATION_CONFIG = {
  // Automatically true in dev/debug builds, false in signed Play Store release builds
  get USE_TEST_ADS(): boolean {
    return isDebugAdEnvironment();
  },

  // Dynamically resolves test IDs in debug builds and production IDs in release builds
  get ADMOB_IDS() {
    return getActiveAdMobIds();
  },

  // Interstitial pacing controls (respectful UX + policy-safe, never interrupts rapid navigation)
  INTERSTITIAL_COOLDOWN_MS: 180 * 1000,
  INTERSTITIAL_FIRST_DELAY_MS: 90 * 1000,
  INTERSTITIAL_MIN_ACTIONS: 4,

  // Rewarded Ad temporary Pro Pass duration (15 minutes)
  REWARDED_TRIAL_DURATION_MS: 15 * 60 * 1000,

  // Google Play Console Product IDs (1 Monthly Subscription + 1 Lifetime One-Time Purchase)
  SUBSCRIPTIONS: {
    MONTHLY_ID: 'biocraft_pro_monthly',
  },
  INAPP_PRODUCTS: {
    LIFETIME_ID: 'biocraft_pro_lifetime',
  },

  // Plan metadata (prices are always fetched live from Google Play in the user's local currency)
  FALLBACK_PLANS: [
    {
      productId: 'biocraft_pro_lifetime',
      productType: 'inapp' as const,
      title: 'BioCraft Pro Lifetime',
      badge: 'ONE-TIME · LIFETIME ACCESS',
      formattedPrice: '',
      periodLabel: 'one-time',
      subtext: 'Pay once · Unlock all Pro features forever',
    },
    {
      productId: 'biocraft_pro_monthly',
      productType: 'subs' as const,
      title: 'BioCraft Pro Monthly',
      badge: 'FLEXIBLE MONTHLY',
      formattedPrice: '',
      periodLabel: '/ month',
      subtext: 'Billed monthly · Cancel anytime on Google Play',
    },
  ],
} as const;

// Free vs Pro Feature Gates
export const FREE_TIER_LIMITS = {
  // Missions 1-2 are free; Missions 3-5 require Pro (or Rewarded Ad Pass)
  FREE_MISSION_IDS: [1, 2] as number[],
  // GFP & FLA genes are free; HBB & SOX require Pro
  FREE_GENE_IDS: ['gfp', 'fla'] as string[],
  // Mitochondria, Nucleus, Membrane & ER are free; Golgi, Lysosome, Virus & Macrophage require Pro
  FREE_ORGANELLE_IDS: ['mitochondria', 'nucleus', 'membrane', 'er'] as string[],
  // Free simulation speed is 1x (and 0.5x); 2x and 5x require Pro
  FREE_SPEEDS: [0.5, 1] as number[],
};
