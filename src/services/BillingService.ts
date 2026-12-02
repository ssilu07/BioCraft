/**
 * BillingService.ts
 * TypeScript bridge to the native Android Google Play BillingPlugin.
 * Supports both Subscriptions (SUBS) and One-Time Lifetime Purchases (INAPP).
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { MONETIZATION_CONFIG } from '../config/monetizationConfig';

export interface SubscriptionProduct {
  productId: string;
  productType?: 'subs' | 'inapp';
  title: string;
  description?: string;
  formattedPrice: string;
  billingPeriod?: string;
  offerToken?: string;
}

interface BillingPluginInterface {
  querySubscriptions(options: { productIds: string[] }): Promise<{
    products: SubscriptionProduct[];
  }>;
  queryInAppProducts(options: { productIds: string[] }): Promise<{
    products: SubscriptionProduct[];
  }>;
  purchaseSubscription(options: {
    productId: string;
    offerToken?: string;
  }): Promise<{
    purchased: boolean;
    pending?: boolean;
    productId?: string;
    purchaseToken?: string;
  }>;
  purchaseInApp(options: {
    productId: string;
  }): Promise<{
    purchased: boolean;
    pending?: boolean;
    productId?: string;
    purchaseToken?: string;
  }>;
  checkSubscriptions(): Promise<{
    isPro: boolean;
    activeSubscriptions: string[];
  }>;
}

const BillingPlugin = registerPlugin<BillingPluginInterface>('BillingPlugin');

class BillingServiceImpl {
  private isNative = Capacitor.isNativePlatform();

  async querySubscriptions(): Promise<SubscriptionProduct[]> {
    if (!this.isNative) {
      return MONETIZATION_CONFIG.FALLBACK_PLANS.map(p => ({
        productId: p.productId,
        productType: p.productType,
        title: p.title,
        formattedPrice: p.formattedPrice,
        billingPeriod: p.productType === 'subs' ? 'P1M' : undefined,
      }));
    }

    const combined: SubscriptionProduct[] = [];

    try {
      const subsRes = await BillingPlugin.querySubscriptions({
        productIds: [MONETIZATION_CONFIG.SUBSCRIPTIONS.MONTHLY_ID],
      });
      if (subsRes.products) {
        combined.push(
          ...subsRes.products.map(p => ({ ...p, productType: 'subs' as const }))
        );
      }
    } catch (err) {
      console.warn('[BillingService] querySubscriptions error:', err);
    }

    try {
      const inAppRes = await BillingPlugin.queryInAppProducts({
        productIds: [MONETIZATION_CONFIG.INAPP_PRODUCTS.LIFETIME_ID],
      });
      if (inAppRes.products) {
        combined.push(
          ...inAppRes.products.map(p => ({ ...p, productType: 'inapp' as const }))
        );
      }
    } catch (err) {
      console.warn('[BillingService] queryInAppProducts error:', err);
    }

    if (combined.length > 0) {
      return combined;
    }

    return MONETIZATION_CONFIG.FALLBACK_PLANS.map(p => ({
      productId: p.productId,
      productType: p.productType,
      title: p.title,
      formattedPrice: p.formattedPrice,
    }));
  }

  async purchaseSubscription(
    productId: string,
    offerToken?: string
  ): Promise<{ success: boolean; pending?: boolean; error?: string }> {
    if (!this.isNative) {
      return {
        success: false,
        error: 'Google Play Billing is only available on Android devices.',
      };
    }

    const isLifetime = productId === MONETIZATION_CONFIG.INAPP_PRODUCTS.LIFETIME_ID;

    try {
      const res = isLifetime
        ? await BillingPlugin.purchaseInApp({ productId })
        : await BillingPlugin.purchaseSubscription({ productId, offerToken });

      if (res.purchased) {
        return { success: true };
      }
      if (res.pending) {
        return { success: false, pending: true, error: 'Payment is pending confirmation.' };
      }
      return { success: false, error: 'Purchase was not completed.' };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('USER_CANCELED')) {
        return { success: false, error: 'Purchase cancelled.' };
      }
      return { success: false, error: message };
    }
  }

  async checkActiveSubscriptions(): Promise<boolean> {
    if (!this.isNative) return false;
    try {
      const res = await BillingPlugin.checkSubscriptions();
      return Boolean(res.isPro);
    } catch (err) {
      console.warn('[BillingService] checkActiveSubscriptions failed:', err);
      return false;
    }
  }
}

export const billingService = new BillingServiceImpl();
