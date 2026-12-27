/**
 * AutopsyModal.tsx
 * High-tech Forensic Bio-Lab Post-Mortem Autopsy Report Modal.
 * Triggered automatically after cell burst/cytolysis with live failure telemetry.
 */

import React, { useState } from 'react';
import {
  Skull,
  RotateCcw,
  Share2,
  Check,
  Activity,
  Droplets,
  Flame,
  Wind,
  Zap,
  ShieldAlert,
  FileWarning,
  X,
  PlayCircle
} from 'lucide-react';
import { AutopsyReport } from '../engine/BioPilotDiagnostics';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticFeedback } from '../services/HapticService';
import { useSubscription } from '../context/SubscriptionContext';
import { useLanguage } from '../context/LanguageContext';

interface AutopsyModalProps {
  isOpen: boolean;
  report: AutopsyReport | null;
  onRevive: () => void;
  onClose: () => void;
  theme: 'dark' | 'light';
}

export const AutopsyModal: React.FC<AutopsyModalProps> = ({
  isOpen,
  report,
  onRevive,
  onClose,
  theme
}) => {
  const [copied, setCopied] = useState(false);
  const { hasProAccess, isWatchingAd, watchAdForTrial } = useSubscription();
  const { t, dir } = useLanguage();

  if (!isOpen || !report) return null;

  const isDark = theme === 'dark';
  const v = report.vitalsSnapshot;

  const handleCopyShare = async () => {
    hapticFeedback('light');
    audioSynth.playOpticalClick(1);

    const formatted = [
      `🔬 BIOCRAFT FORENSIC AUTOPSY REPORT [${report.forensicCode}]`,
      `Primary Cause of Death: ${report.primaryCause}`,
      `Summary: ${report.summary}`,
      ``,
      `Final Vitals Snapshot:`,
      `• ATP: ${v.atp.toFixed(0)} units | pH: ${v.ph.toFixed(2)}`,
      `• O2: ${v.oxygen.toFixed(0)}% | Glucose: ${v.glucose.toFixed(0)} mM`,
      `• Osmolarity: ${v.osmolarity.toFixed(0)} mOsm/kg | Temp: ${v.temperature.toFixed(1)}°C`,
      `• Viral Load: ${v.viralLoad.toFixed(0)}`,
      ``,
      `Forensic Breakdown:`,
      ...report.chainReaction.map((line) => `- ${line}`)
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleReviveClick = () => {
    hapticFeedback('medium');
    audioSynth.playAtpChime(1.1);
    onRevive();
  };

  const vitals = [
    { label: 'ATP', value: `${v.atp.toFixed(0)} u`, icon: Zap, alert: v.atp < 20 },
    { label: 'pH', value: v.ph.toFixed(2), icon: Activity, alert: v.ph < 7.15 || v.ph > 7.6 },
    { label: 'O2', value: `${v.oxygen.toFixed(0)}%`, icon: Wind, alert: v.oxygen < 30 },
    { label: 'Glucose', value: `${v.glucose.toFixed(0)} mM`, icon: Droplets, alert: v.glucose < 25 },
    { label: 'Osmolarity', value: `${v.osmolarity.toFixed(0)} mOsm`, icon: Droplets, alert: v.osmolarity < 220 || v.osmolarity > 380 },
    { label: 'Temp', value: `${v.temperature.toFixed(1)}°C`, icon: Flame, alert: v.temperature > 42 },
    { label: 'Viral Load', value: `${v.viralLoad.toFixed(0)}`, icon: ShieldAlert, alert: v.viralLoad > 20 }
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="autopsy-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-md animate-fade-in"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-xl overflow-y-auto rounded-2xl border shadow-2xl transition-all ${
          isDark
            ? 'bg-slate-950/95 border-rose-500/40 text-slate-100 shadow-[0_0_50px_rgba(244,63,94,0.2)]'
            : 'bg-white border-rose-300 text-slate-900 shadow-2xl'
        }`}
      >
        {/* Toast notification for copy */}
        {copied && (
          <div className="absolute top-3 end-12 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-bold shadow-lg">
            <Check size={13} />
            <span>{t.autopsy.copied}</span>
          </div>
        )}

        {/* Forensic Header */}
        <div
          className={`flex items-start justify-between gap-3 px-5 py-4 border-b ${
            isDark
              ? 'bg-gradient-to-r from-rose-950/80 via-slate-900 to-amber-950/40 border-rose-500/30'
              : 'bg-gradient-to-r from-rose-50 via-white to-amber-50 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center w-11 h-11 rounded-xl border ${
                isDark
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-400'
                  : 'bg-rose-100 border-rose-300 text-rose-700'
              }`}
            >
              <Skull size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold uppercase tracking-wider bg-rose-500 text-white">
                  {t.autopsy.badge}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                    isDark
                      ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                      : 'bg-amber-100 border-amber-300 text-amber-800'
                  }`}
                >
                  {report.forensicCode}
                </span>
              </div>
              <h2 id="autopsy-modal-title" className="text-base sm:text-lg font-extrabold mt-1 tracking-tight">
                {report.primaryCause}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t.autopsy.closeLabel}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            {report.summary}
          </p>

          {/* Final Vitals Snapshot Grid */}
          <div>
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
              {t.autopsy.vitalsHeading}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {vitals.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex flex-col gap-0.5 p-2.5 rounded-xl border ${
                      item.alert
                        ? isDark
                          ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                          : 'bg-rose-50 border-rose-300 text-rose-800'
                        : isDark
                        ? 'bg-slate-900/70 border-slate-800 text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase opacity-80">
                      <span>{item.label}</span>
                      <Icon size={12} />
                    </div>
                    <span className="text-sm font-mono font-bold">{item.value}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* BioPilot Forensic Breakdown */}
          <div
            className={`p-3.5 rounded-xl border ${
              isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
              <FileWarning size={14} />
              <span>BioPilot Forensic Breakdown</span>
            </div>
            <ul className="space-y-1.5">
              {report.chainReaction.map((step, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-2 text-xs leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                onClick={handleReviveClick}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                <RotateCcw size={16} />
                <span>Revive & Retry</span>
              </button>
              <button
                onClick={handleCopyShare}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all active:scale-95 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-slate-100 border-slate-300 hover:border-cyan-600 text-slate-800'
                }`}
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Share2 size={16} />}
                <span>{copied ? 'Copied!' : 'Copy / Share Autopsy Card'}</span>
              </button>
            </div>
            {!hasProAccess && (
              <button
                disabled={isWatchingAd}
                onClick={async () => {
                  const ok = await watchAdForTrial();
                  if (ok) {
                    onRevive();
                  }
                }}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 disabled:opacity-60 ${
                  isDark
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 hover:bg-amber-500/25'
                    : 'bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <PlayCircle size={15} />
                <span>
                  {isWatchingAd
                    ? 'Loading Rewarded Video...'
                    : 'Watch Short Video: Revive + 15-Min Ad-Free Pro Pass'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
