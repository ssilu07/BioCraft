/**
 * PaywallModal.tsx
 * BioCraft Pro Subscription Paywall & Rewarded Ad Trial Pass Modal
 */

import React, { useState } from 'react';
import {
  X,
  Crown,
  Dna,
  Shield,
  Target,
  Microscope,
  Layers,
  Zap,
  Ban,
  PlayCircle,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useSubscription } from '../context/SubscriptionContext';
import { MONETIZATION_CONFIG } from '../config/monetizationConfig';
import { useLanguage } from '../context/LanguageContext';

interface PaywallModalProps {
  theme: 'dark' | 'light';
}

const PRO_FEATURES = [
  { icon: Dna, label: 'All Pro Genes (HBB Sickle-Cell & SOX Extremophile) in DNA Lab' },
  { icon: Shield, label: 'Immune Defense Warfare Mode (Virions & Macrophages)' },
  { icon: Target, label: 'Missions 3–5 Bio-Engineering Challenges (Missions 1–2 Free)' },
  { icon: Microscope, label: 'All 8 Organelles in Deep-Dive Inspector (4 Free Included)' },
  { icon: Layers, label: 'Complete Anatomical & Cellular Diagrams Atlas' },
  { icon: Zap, label: 'High-Speed 2x & 5x Simulation + Extremophile 95°C Vent' },
  { icon: Ban, label: '100% Ad-Free Experience (No Banners or Interstitials)' },
];

export const PaywallModal: React.FC<PaywallModalProps> = ({ theme }) => {
  const {
    isPaywallOpen,
    paywallReason,
    closePaywall,
    products,
    purchasePlan,
    restorePurchases,
    watchAdForTrial,
    isProcessingPurchase,
    isWatchingAd,
    purchaseMessage,
  } = useSubscription();

  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    MONETIZATION_CONFIG.INAPP_PRODUCTS.LIFETIME_ID
  );
  const { t, dir } = useLanguage();

  if (!isPaywallOpen) return null;

  const isDark = theme === 'dark';

  const plans = MONETIZATION_CONFIG.FALLBACK_PLANS.map(fallback => {
    const live = products.find(p => p.productId === fallback.productId);
    return {
      ...fallback,
      formattedPrice: live?.formattedPrice?.trim() || '',
      title: live?.title || fallback.title,
    };
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-lg overflow-y-auto rounded-3xl border p-5 sm:p-6 flex flex-col gap-4 shadow-2xl ${
          isDark
            ? 'bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 border-amber-400/40 text-slate-100 shadow-[0_0_60px_rgba(245,158,11,0.2)]'
            : 'bg-white border-amber-500/40 text-slate-900 shadow-2xl'
        }`}
      >
        {/* Close Button */}
        <button
          onClick={closePaywall}
          aria-label="Close Pro Upgrade Modal"
          className={`absolute top-4 end-4 p-1.5 rounded-xl border transition-all ${
            isDark
              ? 'bg-slate-900/70 hover:bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-600'
          }`}
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pe-8">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-slate-950 shadow-lg shrink-0">
            <Crown size={24} strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 id="paywall-modal-title" className="text-lg sm:text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400">
                BioCraft Pro
              </h2>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-400/40">
                {t.paywall.allAccess}
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {paywallReason || t.paywall.defaultReason}
            </p>
          </div>
        </div>

        {/* Pro Features List */}
        <div
          className={`rounded-2xl border p-3.5 space-y-2 ${
            isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          {PRO_FEATURES.map(({ icon: Icon }, idx) => (
            <div key={idx} className="flex items-center gap-2.5 text-xs">
              <div className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                <Check size={12} strokeWidth={3} />
              </div>
              <Icon size={14} className="text-cyan-400 shrink-0" />
              <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                {t.paywall.features[idx] ?? PRO_FEATURES[idx].label}
              </span>
            </div>
          ))}
        </div>

        {/* Subscription Plan Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {plans.map(plan => {
            const isSelected = selectedPlanId === plan.productId;
            return (
              <button
                key={plan.productId}
                onClick={() => setSelectedPlanId(plan.productId)}
                className={`relative text-left p-3.5 rounded-2xl border transition-all ${
                  isSelected
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                      : 'bg-amber-50 border-amber-500 shadow-md'
                    : isDark
                    ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className={`text-[9px] font-extrabold tracking-wider px-1.5 py-0.5 rounded ${
                      plan.productId.includes('lifetime')
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950'
                        : isDark
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-lg font-black">
                    {plan.productId.includes('lifetime') ? 'Lifetime Access' : 'Monthly Plan'}
                  </span>
                </div>
                <p className={`text-[10px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {plan.subtext}
                </p>
              </button>
            );
          })}
        </div>

        {/* Status / Error Message */}
        {purchaseMessage && (
          <div
            className={`text-xs px-3 py-2 rounded-xl border text-center font-medium ${
              purchaseMessage.toLowerCase().includes('welcome') ||
              purchaseMessage.toLowerCase().includes('unlocked') ||
              purchaseMessage.toLowerCase().includes('restored')
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
            }`}
          >
            {purchaseMessage}
          </div>
        )}

        {/* Primary Subscribe CTA */}
        <button
          disabled={isProcessingPurchase || isWatchingAd}
          onClick={() => purchasePlan(selectedPlanId)}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
        >
          <Sparkles size={16} />
          <span>
            {isProcessingPurchase
              ? t.paywall.connectingPlay
              : selectedPlanId === MONETIZATION_CONFIG.INAPP_PRODUCTS.LIFETIME_ID
              ? t.paywall.buyLifetime
              : t.paywall.subscribeMonthly}
          </span>
        </button>

        {/* Secondary Rewarded Ad Pass CTA */}
        <button
          disabled={isProcessingPurchase || isWatchingAd}
          onClick={watchAdForTrial}
          className={`w-full py-2.5 px-4 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-60 ${
            isDark
              ? 'bg-cyan-950/50 hover:bg-cyan-900/60 border-cyan-500/40 text-cyan-300'
              : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-400 text-cyan-800'
          }`}
        >
          <PlayCircle size={16} />
          <span>
            {isWatchingAd ? t.paywall.watchingAd : t.paywall.watchAdPass}
          </span>
        </button>

        {/* Footer: Restore Purchases & Terms */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[11px]">
          <button
            disabled={isProcessingPurchase}
            onClick={restorePurchases}
            className={`flex items-center gap-1 font-semibold hover:underline ${
              isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <RotateCcw size={12} />
            <span>{t.paywall.restorePurchases}</span>
          </button>
          <span className={isDark ? 'text-slate-500' : 'text-slate-500'}>
            Managed via Google Play
          </span>
        </div>
      </div>
    </div>
  );
};
