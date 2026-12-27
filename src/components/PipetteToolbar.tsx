/**
 * PipetteToolbar.tsx
 * Interactive Left Workbench Pipette & Environmental Tool Drawer:
 * - Mobile-First Collapsible Architecture (Zero congestion on phones/tablets)
 * - Dual-Theme Support (Dark Cyber-Navy / Light Clinical Bio-Lab)
 * - 3D Bioluminescent Pipette Tools with Tactile Audio Feedback
 */

import React, { useState } from 'react';
import {
  Glucose3DIcon,
  Oxygen3DIcon,
  Toxin3DIcon,
  Antibiotic3DIcon,
  Virus3DIcon,
  Crispr3DIcon
} from './Bio3DIcons';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticFeedback } from '../services/HapticService';
import { ShieldPlus, Droplets, Flame, ChevronLeft, ChevronRight, FlaskConical, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { PipetteHints } from '../utils/hudHelpers';

interface PipetteToolbarProps {
  onInjectGlucose: () => void;
  onInjectOxygen: () => void;
  onInjectToxin: () => void;
  onInjectAntibiotic: () => void;
  onDropVirion: (type: 'bacteriophage' | 'coronavirus') => void;
  onActivateCrispr: () => void;
  onSetTonicity: (tonicity: 'hypotonic' | 'isotonic' | 'hypertonic') => void;
  onUpgradePumps: () => void;
  onSetHeatVent: () => void;
  activePumps: number;
  theme: 'dark' | 'light';
  hints?: PipetteHints;
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  isMobile?: boolean;
}

export const PipetteToolbar: React.FC<PipetteToolbarProps> = React.memo(({
  onInjectGlucose,
  onInjectOxygen,
  onInjectToxin,
  onInjectAntibiotic,
  onDropVirion,
  onActivateCrispr,
  onSetTonicity,
  onUpgradePumps,
  onSetHeatVent,
  activePumps,
  theme,
  hints,
  isCollapsed: controlledCollapsed,
  onToggleCollapse,
  isMobile = false
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(true);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  const handleToggle = (nextVal: boolean) => {
    hapticFeedback('light');
    if (onToggleCollapse) {
      onToggleCollapse(nextVal);
    } else {
      setInternalCollapsed(nextVal);
    }
  };

  const isDark = theme === 'dark';
  const { t, dir } = useLanguage();
  const hasAnyAlert = Boolean(hints?.hasAnyAlert);
  const glowGlucose = Boolean(hints?.lowGlucose);
  const glowOxygen = Boolean(hints?.lowOxygen || hints?.lowPh);
  const glowAntibiotic = Boolean(hints?.highToxin || hints?.viralAlert);

  const primaryHintLabel = hints?.primaryHintKey ? t.hints[hints.primaryHintKey] : null;

  const triggerAction = (toolName: string, action: () => void) => {
    setActiveTool(toolName);
    audioSynth.playNucleotideClick('A');
    hapticFeedback('medium');
    action();
    setTimeout(() => setActiveTool(null), 250);
  };

  return (
    <>
      {/* Mobile Backdrop when open (light dim only so WebGL cell stays sharp) */}
      {isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/25 z-25"
          onClick={() => handleToggle(true)}
        />
      )}

      <aside
        dir={dir}
        style={{ top: 'calc(var(--safe-top, 0px) + 116px)' }}
        className="fixed start-2.5 sm:start-3 z-30 transition-all duration-300 ease-in-out"
      >
        {/* Collapsed Pill Button */}
        {isCollapsed ? (
          <button
            onClick={() => {
              handleToggle(false);
              audioSynth.playNucleotideClick('C');
            }}
            aria-label={t.pipette.toolsButton}
            title={primaryHintLabel ? `${t.pipette.toolsButton} · ${primaryHintLabel}` : t.pipette.toolsButton}
            className={`relative flex items-center gap-1.5 px-3 h-10 rounded-2xl shadow-xl border backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
              hasAnyAlert
                ? isDark
                  ? 'bg-slate-950/92 border-amber-400/70 text-amber-200 eco-surface-dark'
                  : 'bg-white/97 border-amber-500 text-amber-900 shadow-amber-200 eco-surface-light'
                : isDark
                ? 'bg-slate-950/88 border-cyan-500/35 text-cyan-300 eco-surface-dark'
                : 'bg-white/95 border-cyan-600/35 text-cyan-800 shadow-slate-200 eco-surface-light'
            }`}
          >
            <FlaskConical size={16} className={hasAnyAlert ? 'text-amber-400 animate-status-soft' : ''} />
            <span className="text-xs font-mono font-bold uppercase">{t.pipette.toolsButton}</span>
            {hasAnyAlert && hints && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-400 text-[10px] font-mono font-black animate-status-soft">
                <AlertCircle size={10} />
                {hints.alertCount}
              </span>
            )}
            <ChevronRight size={13} className={dir === 'rtl' ? 'rotate-180' : ''} />
          </button>
        ) : (
          /* Expanded Drawer */
          <div
            style={{ maxHeight: 'calc(100dvh - 268px - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px))' }}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl border backdrop-blur-md shadow-2xl overflow-y-auto transition-all w-[62px] ${
              isDark
                ? 'bg-slate-950/92 border-cyan-500/40 text-slate-100 eco-surface-dark'
                : 'bg-white/96 border-slate-300 text-slate-900 shadow-slate-300 eco-surface-light'
            }`}
          >
            {/* Header with Collapse Button */}
            <div className="w-full flex items-center justify-center pb-1 border-b border-cyan-500/20">
              <button
                onClick={() => {
                  handleToggle(true);
                  audioSynth.playNucleotideClick('A');
                }}
                className={`w-full flex items-center justify-center py-1 rounded-lg transition-all ${
                  isDark ? 'hover:bg-slate-800 text-cyan-400' : 'hover:bg-slate-200 text-cyan-700'
                }`}
                title="Minimize Pipette Drawer"
                aria-label="Minimize Pipette Drawer"
              >
                <ChevronLeft size={15} className={dir === 'rtl' ? 'rotate-180' : ''} />
              </button>
            </div>

          {/* Tools Grid */}
          <div className="flex flex-col items-center gap-1.5">
            {/* Glucose */}
            <button
              onClick={() => triggerAction('glucose', onInjectGlucose)}
              title="Inject Glucose (C6H12O6)"
              aria-label="Inject Glucose"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'glucose'
                  ? 'bg-cyan-500/30 border-cyan-400 scale-95'
                  : glowGlucose
                  ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400/70 animate-hint-glow'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-cyan-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-cyan-500 hover:bg-slate-200'
              }`}
            >
              <Glucose3DIcon size={24} />
              {glowGlucose && (
                <span className="absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-slate-950 animate-status-soft" />
              )}
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-cyan-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.glucose}
              </span>
            </button>

            {/* Oxygen */}
            <button
              onClick={() => triggerAction('oxygen', onInjectOxygen)}
              title="Diffuse Oxygen (O2)"
              aria-label="Inject Oxygen"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'oxygen'
                  ? 'bg-sky-500/30 border-sky-400 scale-95'
                  : glowOxygen
                  ? 'bg-sky-500/20 border-sky-400 ring-2 ring-sky-400/70 animate-hint-glow'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-sky-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-sky-500 hover:bg-slate-200'
              }`}
            >
              <Oxygen3DIcon size={24} />
              {glowOxygen && (
                <span className="absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full bg-sky-400 border border-slate-950 animate-status-soft" />
              )}
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-sky-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.oxygen}
              </span>
            </button>

            {/* Toxin */}
            <button
              onClick={() => triggerAction('toxin', onInjectToxin)}
              title="Inject Respiratory Toxin / Acid"
              aria-label="Inject Toxin"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'toxin'
                  ? 'bg-rose-500/30 border-rose-400 scale-95'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-rose-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-rose-500 hover:bg-slate-200'
              }`}
            >
              <Toxin3DIcon size={24} />
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-rose-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.toxin}
              </span>
            </button>

            {/* Antibiotic / Detox */}
            <button
              onClick={() => triggerAction('antibiotic', onInjectAntibiotic)}
              title="Inject Antibiotics & Boost Antibodies"
              aria-label="Deploy Antibodies"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'antibiotic'
                  ? 'bg-purple-500/30 border-purple-400 scale-95'
                  : glowAntibiotic
                  ? 'bg-purple-500/25 border-purple-400 ring-2 ring-amber-400/80 animate-hint-glow'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-purple-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-purple-500 hover:bg-slate-200'
              }`}
            >
              <Antibiotic3DIcon size={24} />
              {glowAntibiotic && (
                <span className="absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 animate-status-soft" />
              )}
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-purple-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.antibodies}
              </span>
            </button>

            {/* Virus Dropper */}
            <button
              onClick={() => triggerAction('virus', () => onDropVirion('coronavirus'))}
              title="Drop Virions (+5 Virions)"
              aria-label="Drop Virions"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'virus'
                  ? 'bg-red-500/30 border-red-400 scale-95'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-red-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-red-500 hover:bg-slate-200'
              }`}
            >
              <Virus3DIcon size={24} />
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-red-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.virions}
              </span>
            </button>

            {/* CRISPR Scalpel */}
            <button
              onClick={() => triggerAction('crispr', onActivateCrispr)}
              title="CRISPR-Cas9 Gene Scalpel"
              aria-label="CRISPR Gene Surgery"
              className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all border ${
                activeTool === 'crispr'
                  ? 'bg-amber-500/30 border-amber-400 scale-95'
                  : isDark
                  ? 'bg-slate-900/70 border-slate-800 hover:border-amber-400 hover:bg-slate-800'
                  : 'bg-slate-100 border-slate-300 hover:border-amber-500 hover:bg-slate-200'
              }`}
            >
              <Crispr3DIcon size={24} />
              <span className="hidden sm:block absolute start-12 whitespace-nowrap px-2 py-1 text-[11px] font-medium rounded-lg bg-slate-900 text-white border border-amber-500/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-40">
                {t.feedback.crispr}
              </span>
            </button>
          </div>

          <div className="w-full my-0.5 border-t border-slate-700/40" />

          {/* Environmental Shocks */}
          <div className="flex flex-col gap-1">
            {/* Ion Pump */}
            <button
              onClick={() => triggerAction('pump', onUpgradePumps)}
              title="Upgrade Na+/K+ ATPase Pumps"
              className={`flex items-center justify-center w-10 h-7 rounded-lg border text-[10px] font-mono font-bold transition-all ${
                isDark
                  ? 'bg-slate-900/60 border-emerald-500/40 text-emerald-400 hover:bg-emerald-950/40'
                  : 'bg-slate-100 border-emerald-600/40 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <ShieldPlus size={13} />
              <span className="ml-1">{activePumps}</span>
            </button>

            {/* Hypotonic Shock */}
            <button
              onClick={() => triggerAction('hypo', () => onSetTonicity('hypotonic'))}
              title="Hypotonic Distilled Water Shock"
              className={`flex items-center justify-center w-10 h-7 rounded-lg border text-[10px] transition-all ${
                isDark
                  ? 'bg-slate-900/60 border-blue-500/40 text-blue-400 hover:bg-blue-950/40'
                  : 'bg-slate-100 border-blue-600/40 text-blue-700 hover:bg-blue-50'
              }`}
            >
              <Droplets size={14} />
            </button>

            {/* Hydrothermal Heat Vent */}
            <button
              onClick={() => triggerAction('heat', onSetHeatVent)}
              title="95°C Boiling Heat Vent Shock"
              className={`flex items-center justify-center w-10 h-7 rounded-lg border text-[10px] transition-all ${
                isDark
                  ? 'bg-slate-900/60 border-orange-500/40 text-orange-400 hover:bg-orange-950/40'
                  : 'bg-slate-100 border-orange-600/40 text-orange-700 hover:bg-orange-50'
              }`}
            >
              <Flame size={14} />
            </button>
          </div>
        </div>
      )}
      </aside>
    </>
  );
});

PipetteToolbar.displayName = 'PipetteToolbar';
