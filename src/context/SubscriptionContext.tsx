/**
 * SubscriptionContext.tsx
 * Global Subscription & Ad-Pass Entitlement State for BioCraft.
 * Manages Google Play Pro Subscription + 15-Minute Rewarded Ad Trial Pass.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { MONETIZATION_CONFIG } from '../config/monetizationConfig';
import { billingService, SubscriptionProduct } from '../services/BillingService';
import { adManager } from '../services/AdManager';

const STORAGE_PRO_KEY = 'biocraft_pro_subscribed';
const STORAGE_TRIAL_UNTIL_KEY = 'biocraft_rewarded_trial_until';

interface SubscriptionContextValue {
  /** True if user has an active Play Store subscription OR an active Rewarded Ad trial pass */
  hasProAccess: boolean;
  /** True only if user has an active paid Play Store subscription */
  isSubscribed: boolean;
  /** Remaining seconds of Rewarded Ad 15-min trial pass (0 if none) */
  trialRemainingSeconds: number;
  /** Available subscription plans */
  products: SubscriptionProduct[];
  /** Live height in CSS px of the active AdMob adaptive banner (0 when hidden/Pro/web) */
  bannerHeight: number;
  /** Paywall modal state */
  isPaywallOpen: boolean;
  paywallReason: string | null;
  openPaywall: (reason?: string) => void;
  closePaywall: () => void;
  /** Purchase & Restore */
  isProcessingPurchase: boolean;
  purchaseMessage: string | null;
  purchasePlan: (productId: string) => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
  /** Rewarded Ad 15-min trial */
  isWatchingAd: boolean;
  watchAdForTrial: () => Promise<boolean>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSubscribed, setIsSubscribed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(STORAGE_PRO_KEY) === 'true';
    }
    return false;
  });

  const [trialUntil, setTrialUntil] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = Number(localStorage.getItem(STORAGE_TRIAL_UNTIL_KEY) || '0');
      return Number.isFinite(saved) ? saved : 0;
    }
    return 0;
  });

  const [trialRemainingSeconds, setTrialRemainingSeconds] = useState<number>(() => {
    const diff = Math.max(0, Math.floor((trialUntil - Date.now()) / 1000));
    return diff;
  });

  const [products, setProducts] = useState<SubscriptionProduct[]>([]);

  const [bannerHeight, setBannerHeight] = useState<number>(() => adManager.getBannerHeight());
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [paywallReason, setPaywallReason] = useState<string | null>(null);
  const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [purchaseMessage, setPurchaseMessage] = useState<string | null>(null);

  const hasProAccess = isSubscribed || trialRemainingSeconds > 0;

  // Tick down rewarded trial timer every second when active
  useEffect(() => {
    if (trialUntil <= Date.now()) {
      setTrialRemainingSeconds(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.floor((trialUntil - Date.now()) / 1000));
      setTrialRemainingSeconds(rem);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [trialUntil]);

  // Verify Play Store subscription & load products on startup
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const active = await billingService.checkActiveSubscriptions();
      if (mounted) {
        setIsSubscribed(active);
        localStorage.setItem(STORAGE_PRO_KEY, active ? 'true' : 'false');
      }
      const loadedProducts = await billingService.querySubscriptions();
      if (mounted && loadedProducts.length > 0) {
        setProducts(loadedProducts);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Subscribe to live adaptive banner height changes so HUD never overlaps
  useEffect(() => {
    return adManager.onBannerHeightChange(setBannerHeight);
  }, []);

  // Manage AdMob Banner visibility automatically based on Pro status
  useEffect(() => {
    if (hasProAccess) {
      adManager.hideBanner();
    } else {
      adManager.showBanner(false);
    }
  }, [hasProAccess]);

  const openPaywall = useCallback((reason?: string) => {
    setPaywallReason(reason || null);
    setPurchaseMessage(null);
    setIsPaywallOpen(true);
    if (!hasProAccess) {
      void adManager.prepareRewarded(false);
    }
    if (products.length === 0) {
      void billingService.querySubscriptions().then((loadedProducts) => {
        if (loadedProducts.length > 0) {
          setProducts(loadedProducts);
        }
      });
    }
  }, [hasProAccess, products.length]);

  const closePaywall = useCallback(() => {
    setIsPaywallOpen(false);
    setPurchaseMessage(null);
  }, []);

  const purchasePlan = useCallback(
    async (productId: string): Promise<boolean> => {
      setIsProcessingPurchase(true);
      setPurchaseMessage(null);
      const target = products.find(p => p.productId === productId);
      const result = await billingService.purchaseSubscription(productId, target?.offerToken);
      setIsProcessingPurchase(false);

      if (result.success) {
        setIsSubscribed(true);
        localStorage.setItem(STORAGE_PRO_KEY, 'true');
        setPurchaseMessage('Welcome to BioCraft Pro! All features unlocked.');
        setTimeout(() => {
          setIsPaywallOpen(false);
        }, 900);
        return true;
      } else {
        setPurchaseMessage(result.error || 'Could not complete subscription.');
        return false;
      }
    },
    [products]
  );

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    setIsProcessingPurchase(true);
    setPurchaseMessage(null);
    const active = await billingService.checkActiveSubscriptions();
    setIsProcessingPurchase(false);

    if (active) {
      setIsSubscribed(true);
      localStorage.setItem(STORAGE_PRO_KEY, 'true');
      setPurchaseMessage('Subscription restored! Welcome back to BioCraft Pro.');
      setTimeout(() => {
        setIsPaywallOpen(false);
      }, 900);
      return true;
    } else {
      setPurchaseMessage('No active BioCraft Pro subscription found on this Google account.');
      return false;
    }
  }, []);

  const watchAdForTrial = useCallback(async (): Promise<boolean> => {
    setIsWatchingAd(true);
    setPurchaseMessage(null);
    const rewarded = await adManager.showRewardedAd();
    setIsWatchingAd(false);

    if (rewarded) {
      const expiresAt = Date.now() + MONETIZATION_CONFIG.REWARDED_TRIAL_DURATION_MS;
      setTrialUntil(expiresAt);
      localStorage.setItem(STORAGE_TRIAL_UNTIL_KEY, String(expiresAt));
      setPurchaseMessage('15-Minute Pro Pass unlocked! Enjoy all features.');
      setTimeout(() => {
        setIsPaywallOpen(false);
      }, 800);
      return true;
    } else {
      setPurchaseMessage('Ad not available or closed early. Please try again.');
      return false;
    }
  }, []);

  return (
    <SubscriptionContext.Provider
      value={{
        hasProAccess,
        isSubscribed,
        trialRemainingSeconds,
        products,
        bannerHeight,
        isPaywallOpen,
        paywallReason,
        openPaywall,
        closePaywall,
        isProcessingPurchase,
        purchaseMessage,
        purchasePlan,
        restorePurchases,
        isWatchingAd,
        watchAdForTrial,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = (): SubscriptionContextValue => {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return ctx;
};
