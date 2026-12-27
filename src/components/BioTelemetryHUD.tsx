/**
 * BioTelemetryHUD.tsx
 * Right Bio-Telemetry Panel:
 * - Mobile-First Collapsible Architecture (Toggleable Pill / Full Telemetry Drawer)
 * - Dual-Theme Support (High Contrast Light Mode vs Glowing Dark Mode)
 * - Live Meters: ATP Battery, Osmotic Tonicity, Intracellular pH, Waste & Lysis Integrity
 */

import React, { useState } from 'react';
import { MetabolicState } from '../engine/MetabolicSimulator';
import { ImmuneState } from '../engine/ImmuneSystemEngine';
import { Atp3DIcon } from './Bio3DIcons';
import { audioSynth } from '../engine/OrganicAudioSynth';
import {
  Zap,
  AlertTriangle,
  Droplet,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Activity,
  Play,
  Pause,
  Sparkles as MitosisIcon
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BioTelemetryHUDProps {
  metabolicState: MetabolicState;
  immuneState: ImmuneState;
  geneticsInfo: {
    gfpActive: boolean;
    flagellinActive: boolean;
    isSickleCell: boolean;
    isThermostable: boolean;
    polypeptideLength: number;
    foldingStabilityScore: number;
  };
  isBurst: boolean;
  isApoptotic?: boolean;
  onInduceMitosis?: () => void;
  onToggleCyclePause?: () => void;
  theme: 'dark' | 'light';
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  isMobile?: boolean;
}

export const BioTelemetryHUD: React.FC<BioTelemetryHUDProps> = React.memo(({
  metabolicState,
  immuneState,
  geneticsInfo,
  isBurst,
  isApoptotic = false,
  onInduceMitosis,
  onToggleCyclePause,
  theme,
  isCollapsed: controlledCollapsed,
  onToggleCollapse,
  isMobile = false
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(true);
  const isDark = theme === 'dark';
  const { t, dir } = useLanguage();

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  const handleToggle = (nextVal: boolean) => {
    if (onToggleCollapse) {
      onToggleCollapse(nextVal);
    } else {
      setInternalCollapsed(nextVal);
    }
  };

  const atpPercent = Math.min(100, (metabolicState.atp / 150) * 100);
  const glucosePercent = Math.min(100, (metabolicState.glucose / 160) * 100);
  const oxygenPercent = Math.min(100, metabolicState.oxygen);

  const ph = metabolicState.intracellularPh;
  let phColor = isDark ? 'text-emerald-400' : 'text-emerald-700';
  let phLabel = 'Normal (7.4)';
  if (ph < 7.15) {
    phColor = isDark ? 'text-rose-400 font-bold' : 'text-rose-700 font-bold';
    phLabel = 'Acidosis';
  } else if (ph < 7.3) {
    phColor = isDark ? 'text-amber-400' : 'text-amber-700';
    phLabel = 'Mild Acid';
  }

  const osm = metabolicState.osmoticPressure;
  let osmStatus = 'Isotonic';
  let osmColor = isDark ? 'text-cyan-400' : 'text-cyan-700';
  if (osm > 380) {
    osmStatus = 'Hypertonic';
    osmColor = isDark ? 'text-amber-400' : 'text-amber-700';
  } else if (osm < 210) {
    osmStatus = 'Hypotonic (Risk)';
    osmColor = isDark ? 'text-rose-400' : 'text-rose-700';
  }

  return (
    <>
      {/* Mobile Backdrop when open */}
      {isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-25 animate-fade-in"
          onClick={() => handleToggle(true)}
        />
      )}

      <aside
        dir={dir}
        style={{ top: 'calc(var(--safe-top, 0px) + 116px)' }}
        className="fixed end-2.5 sm:end-3 z-30 transition-all duration-300 ease-in-out"
      >
        {/* Collapsed Compact Pill */}
        {isCollapsed ? (
          <button
            onClick={() => {
              handleToggle(false);
              audioSynth.playNucleotideClick('A');
            }}
            aria-label={t.hud.stats}
            title="Open Bio-Telemetry HUD"
            className={`flex items-center gap-1.5 px-3 h-10 rounded-2xl border shadow-xl backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
              isBurst || isApoptotic
                ? 'bg-rose-950/90 border-rose-500/70 text-rose-200 animate-status-soft eco-surface-dark'
                : isDark
                ? 'bg-slate-950/88 border-cyan-500/35 text-slate-100 eco-surface-dark'
                : 'bg-white/95 border-cyan-600/35 text-slate-900 shadow-slate-200 eco-surface-light'
            }`}
          >
            <ChevronLeft size={13} className={`text-cyan-400 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            <Activity size={15} className={isBurst || isApoptotic ? 'text-rose-400' : 'text-cyan-400'} />
            <span className="text-xs font-mono font-bold uppercase">{t.hud.stats}</span>
          </button>
        ) : (
          /* Full Telemetry Drawer */
          <div
            style={{ maxHeight: 'calc(100dvh - 196px - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px))' }}
            className={`max-w-[calc(100vw-24px)] w-72 sm:w-80 overflow-y-auto rounded-2xl border p-3.5 shadow-2xl backdrop-blur-md flex flex-col gap-3 text-xs transition-all ${
              isDark
                ? 'bg-slate-950/92 border-cyan-500/40 text-slate-100 eco-surface-dark'
                : 'bg-white/96 border-slate-300 text-slate-900 shadow-slate-300 eco-surface-light'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-1.5 border-b border-cyan-500/20">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-status-soft" />
                <span className={isDark ? 'text-cyan-400' : 'text-cyan-700'}>{t.telemetry.title}</span>
              </div>
              <button
                onClick={() => {
                  handleToggle(true);
                  audioSynth.playNucleotideClick('T');
                }}
                className={`p-1 rounded-lg transition-all ${
                  isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-600'
                }`}
                title="Collapse Telemetry Drawer"
                aria-label="Collapse Telemetry Drawer"
              >
                <ChevronRight size={14} className={dir === 'rtl' ? 'rotate-180' : ''} />
              </button>
            </div>

          {/* Lysis / Apoptosis Alert */}
          {isBurst && (
            <div className="p-2 rounded-xl bg-red-950/80 border border-red-500/60 flex items-center gap-2 text-red-200">
              <AlertTriangle size={16} className="text-red-400 shrink-0 animate-bounce" />
              <div className="text-[10px] font-bold">
                MEMBRANE RUPTURED (NECROSIS)
              </div>
            </div>
          )}

          {isApoptotic && !isBurst && (
            <div className="p-2 rounded-xl bg-purple-950/80 border border-amber-400/60 flex items-center gap-2 text-amber-200">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 animate-status-soft" />
              <div className="text-[10px] font-bold">
                PROGRAMMED APOPTOSIS (CASPASE CASCADE)
              </div>
            </div>
          )}

          {/* 0. Cell Cycle Ring Indicator & Mitosis Controls */}
          <div
            className={`p-2.5 rounded-xl border flex items-center gap-3 ${
              isDark
                ? 'bg-slate-900/65 border-cyan-500/30'
                : 'bg-cyan-50/60 border-cyan-300'
            }`}
          >
            {/* Circular Progress Ring */}
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke={isDark ? 'rgba(30,41,59,0.9)' : 'rgba(203,213,225,0.8)'}
                  strokeWidth="4.5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke={
                    metabolicState.cellCyclePhase === 'M' || metabolicState.cellCyclePhase === 'Cytokinesis'
                      ? '#84cc16'
                      : '#06b6d4'
                  }
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 19}
                  strokeDashoffset={
                    2 * Math.PI * 19 * (1 - Math.min(100, Math.max(0, metabolicState.cycleProgress)) / 100)
                  }
                  className="transition-all duration-200"
                />
              </svg>
              <span className="absolute text-[10px] font-mono font-black">
                {metabolicState.cellCyclePhase === 'Cytokinesis' ? 'CYTO' : metabolicState.cellCyclePhase}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  Cell Cycle
                </span>
                <span className="text-[10px] font-mono font-bold text-lime-400">
                  {metabolicState.divisionsCount} Div{metabolicState.divisionsCount === 1 ? '' : 's'}
                </span>
              </div>
              <div className="text-[9.5px] font-mono text-slate-400 mt-0.5">
                {metabolicState.cycleProgress.toFixed(0)}% ·{' '}
                {metabolicState.isCyclePaused ? 'Paused' : 'Active'}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                {onInduceMitosis && (
                  <button
                    onClick={() => {
                      onInduceMitosis();
                      audioSynth.playNucleotideClick('G');
                    }}
                    disabled={isBurst || isApoptotic}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-lime-500/20 hover:bg-lime-500/30 border border-lime-400/40 text-lime-300 text-[9.5px] font-bold disabled:opacity-40 transition-all"
                    title="Apply Growth Factor to induce Mitosis"
                  >
                    <MitosisIcon size={10} />
                    Mitosis
                  </button>
                )}
                {onToggleCyclePause && (
                  <button
                    onClick={onToggleCyclePause}
                    className={`p-1 rounded-lg border text-[9.5px] transition-all ${
                      isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                    title={metabolicState.isCyclePaused ? 'Resume Cell Cycle' : 'Pause Cell Cycle'}
                  >
                    {metabolicState.isCyclePaused ? <Play size={10} /> : <Pause size={10} />}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 1. ATP Reserves & F0/F1 Turbine */}
          <div
            className={`p-2.5 rounded-xl border ${
              isDark
                ? 'bg-slate-900/60 border-amber-500/30'
                : 'bg-amber-50/70 border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className={`flex items-center gap-1 font-semibold ${
                isDark ? 'text-amber-300' : 'text-amber-900'
              }`}>
                <Atp3DIcon size={16} />
                <span>ATP ({t.hud.metricSublabels.atp})</span>
              </div>
              <span className={`font-mono text-xs font-black ${
                isDark ? 'text-amber-400' : 'text-amber-800'
              }`}>
                {metabolicState.atp.toFixed(0)} <span className="text-[9px] font-normal text-slate-400">/ 100</span>
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-800/80 overflow-hidden mb-1.5">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 transition-all duration-200"
                style={{ width: `${atpPercent}%` }}
              />
            </div>

            <div className="flex justify-between text-[9.5px] font-mono text-slate-400">
              <span>F0/F1: <strong className={isDark ? 'text-yellow-400' : 'text-yellow-700'}>{metabolicState.atpSynthaseRpm} RPM</strong></span>
              <span>ΔΨ ({t.hud.metricSublabels.deltaPsi}): <strong className={isDark ? 'text-cyan-400' : 'text-cyan-700'}>{metabolicState.protonGradient.toFixed(0)}%</strong></span>
            </div>
          </div>

          {/* 2. Osmotic Tonicity & pH in 2 Columns */}
          <div className="grid grid-cols-2 gap-2">
            {/* Osmosis */}
            <div className={`p-2 rounded-xl border ${
              isDark ? 'bg-slate-900/60 border-cyan-500/30' : 'bg-cyan-50/70 border-cyan-300'
            }`}>
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                <Droplet size={12} className="text-cyan-500" />
                <span>{t.hud.metricSublabels.osmotic}</span>
              </div>
              <div className={`font-mono text-xs font-bold mt-0.5 ${
                isDark ? 'text-cyan-300' : 'text-cyan-900'
              }`}>
                {metabolicState.osmoticPressure.toFixed(0)} <span className="text-[8px] font-normal text-slate-400">mOsm</span>
              </div>
              <div className={`text-[9px] font-mono font-semibold truncate ${osmColor}`}>
                {osmStatus}
              </div>
            </div>

            {/* pH */}
            <div className={`p-2 rounded-xl border ${
              isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-300'
            }`}>
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                <Zap size={12} className="text-emerald-500" />
                <span>pH ({t.hud.metricSublabels.ph})</span>
              </div>
              <div className={`font-mono text-xs font-bold mt-0.5 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}>
                pH {ph.toFixed(2)}
              </div>
              <div className={`text-[9px] font-mono font-semibold truncate ${phColor}`}>
                {phLabel}
              </div>
            </div>
          </div>

          {/* 3. Substrates (Glucose & Oxygen) */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className={`p-2 rounded-xl border ${
              isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <span className="text-slate-400 block">Glucose</span>
              <span className={`font-mono font-bold ${isDark ? 'text-cyan-300' : 'text-cyan-800'}`}>
                {metabolicState.glucose.toFixed(0)} mg/dL
              </span>
              <div className="w-full h-1 bg-slate-800/80 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-cyan-400" style={{ width: `${glucosePercent}%` }} />
              </div>
            </div>

            <div className={`p-2 rounded-xl border ${
              isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <span className="text-slate-400 block">O₂ ({t.hud.metricSublabels.oxygen})</span>
              <span className={`font-mono font-bold ${isDark ? 'text-sky-300' : 'text-sky-800'}`}>
                {metabolicState.oxygen.toFixed(0)}%
              </span>
              <div className="w-full h-1 bg-slate-800/80 rounded-full mt-1 overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${oxygenPercent}%` }} />
              </div>
            </div>
          </div>

          {/* 4. Pathogen & Immune Status */}
          <div className={`p-2.5 rounded-xl border ${
            isDark ? 'bg-slate-900/60 border-red-500/25' : 'bg-rose-50/70 border-rose-300'
          }`}>
            <div className="flex items-center justify-between mb-1 font-semibold text-[10px]">
              <span className={isDark ? 'text-red-300' : 'text-red-900'}>
                Viral Load & Immunity
              </span>
              <span className="font-mono text-slate-400">
                {immuneState.virionsExtracellular.length} Extracellular
              </span>
            </div>

            <div className="space-y-0.5 text-[9.5px] font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Internal Load:</span>
                <span className={immuneState.viralLoadInternal > 20 ? 'text-red-400 font-bold' : 'text-slate-300'}>
                  {immuneState.viralLoadInternal.toFixed(0)} / {immuneState.lysisThreshold} Lysis
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Phagocytoses:</span>
                <span className="text-emerald-500 font-bold">{immuneState.totalVirusesEngulfed} Virions</span>
              </div>
            </div>
          </div>

          {/* 5. Active Phenotypes */}
          <div className={`p-2 rounded-xl border text-[10px] ${
            isDark ? 'bg-slate-900/60 border-lime-500/30' : 'bg-lime-50/70 border-lime-300'
          }`}>
            <div className="font-semibold mb-1 flex items-center gap-1 text-lime-400">
              <Sparkles size={12} />
              <span>Active Phenotype Readout</span>
            </div>
            <div className="flex justify-between text-[9px] font-mono">
              <span>GFP: <strong className={geneticsInfo.gfpActive ? 'text-lime-400' : 'text-slate-400'}>{geneticsInfo.gfpActive ? 'ON' : 'OFF'}</strong></span>
              <span>Flagellin: <strong className={geneticsInfo.flagellinActive ? 'text-cyan-400' : 'text-slate-400'}>{geneticsInfo.flagellinActive ? 'ON' : 'OFF'}</strong></span>
              <span>HBB: <strong className={geneticsInfo.isSickleCell ? 'text-rose-400' : 'text-emerald-400'}>{geneticsInfo.isSickleCell ? 'Sickle' : 'Wild'}</strong></span>
            </div>
          </div>
        </div>
      )}
      </aside>
    </>
  );
});

BioTelemetryHUD.displayName = 'BioTelemetryHUD';
