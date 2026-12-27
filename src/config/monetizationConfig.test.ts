import { describe, it, expect, afterEach } from 'vitest';
import {
  getActiveAdMobIds,
  isDebugAdEnvironment,
  PROD_ANDROID_ADMOB_IDS,
  TEST_ANDROID_ADMOB_IDS,
} from './monetizationConfig';

describe('monetizationConfig AdMob ID resolution', () => {
  afterEach(() => {
    if (typeof window !== 'undefined') {
      delete (window as unknown as { AndroidBuildInfo?: unknown }).AndroidBuildInfo;
    }
  });

  it('uses Google test IDs whenever running in dev/test environment', () => {
    // Vitest runs with import.meta.env.DEV === true
    expect(isDebugAdEnvironment()).toBe(true);
    expect(getActiveAdMobIds()).toEqual(TEST_ANDROID_ADMOB_IDS);
  });

  it('keeps distinct real production AdMob unit IDs configured for release builds', () => {
    expect(PROD_ANDROID_ADMOB_IDS.ANDROID_BANNER).toMatch(/^ca-app-pub-1811294933992844\//);
    expect(PROD_ANDROID_ADMOB_IDS.ANDROID_INTERSTITIAL).toMatch(/^ca-app-pub-1811294933992844\//);
    expect(PROD_ANDROID_ADMOB_IDS.ANDROID_REWARDED).toMatch(/^ca-app-pub-1811294933992844\//);
    expect(PROD_ANDROID_ADMOB_IDS.ANDROID_BANNER).not.toBe(TEST_ANDROID_ADMOB_IDS.ANDROID_BANNER);
  });
});
