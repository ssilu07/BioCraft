/**
 * monetizationConfig.ts
 * Centralized AdMob & Google Play Subscription Configuration for BioCraft.
 *
 * NOTE FOR RELEASE:
 * 1. Replace the Test Ad Unit IDs below with your real AdMob Ad Unit IDs.
 * 2. Replace `admob_app_id` in `android/app/src/main/res/values/strings.xml` with your real AdMob App ID.
 * 3. Set `USE_TEST_ADS = false` before publishing to Google Play.
 */

export const MONETIZATION_CONFIG = {
  // Production mode with real AdMob IDs
  USE_TEST_ADS: false,

  // Real Android AdMob Ad Unit IDs
  ADMOB_IDS: {
    ANDROID_BANNER: 'ca-app-pub-1811294933992844/9739201630',
    ANDROID_INTERSTITIAL: 'ca-app-pub-1811294933992844/6868836579',
    ANDROID_REWARDED: 'ca-app-pub-1811294933992844/1233578543',
  },

  // Minimum seconds between Interstitial Ads so gameplay stays smooth
  INTERSTITIAL_COOLDOWN_MS: 90 * 1000,

  // Rewarded Ad temporary Pro Pass duration (15 minutes)
  REWARDED_TRIAL_DURATION_MS: 15 * 60 * 1000,

  // Google Play Console Product IDs (1 Monthly Subscription + 1 Lifetime One-Time Purchase)
  SUBSCRIPTIONS: {
    MONTHLY_ID: 'biocraft_pro_monthly',
  },
  INAPP_PRODUCTS: {
    LIFETIME_ID: 'biocraft_pro_lifetime',
  },

  // Fallback display prices when offline or testing in browser
  FALLBACK_PLANS: [
    {
      productId: 'biocraft_pro_lifetime',
      productType: 'inapp' as const,
      title: 'BioCraft Pro Lifetime',
      badge: 'ONE-TIME · LIFETIME ACCESS',
      formattedPrice: '₹699',
      periodLabel: 'one-time',
      subtext: 'Pay once · Unlock all Pro features forever',
    },
    {
      productId: 'biocraft_pro_monthly',
      productType: 'subs' as const,
      title: 'BioCraft Pro Monthly',
      badge: 'FLEXIBLE MONTHLY',
      formattedPrice: '₹99',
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
