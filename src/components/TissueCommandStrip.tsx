/**
 * TissueCommandStrip.tsx
 * Compact HUD for Multi-Cell Tissue & Autonomous Macrophage Swarm Mode:
 * - Live Tissue Counts (Healthy, Infected, Cleared, Active Macrophages)
 * - Mini Tissue Integrity Progress Bar
 * - Quick-Action Immune Controls (Deploy Macrophages, Interferon Wave, Outbreak, Reset Tissue)
 * - Dual-Theme Support (Dark Cyber-Navy & Light Clinical Bio-Lab)
 */

import React from 'react';
import { ShieldPlus, Sparkles, Biohazard, RotateCcw, Users } from 'lucide-react';
import { TissueState } from '../engine/ImmuneSystemEngine';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticService } from '../services/HapticService';

interface TissueCommandStripProps {
  tissueState: TissueState;
  onDeployMacrophages: () => void;
  onTriggerInterferon: () => void;
  onDropOutbreak: () => void;
  onResetTissue: () => void;
  theme: 'dark' | 'light';
}

export const TissueCommandStrip: React.FC<TissueCommandStripProps> = ({
  tissueState,
  onDeployMacrophages,
  onTriggerInterferon,
  onDropOutbreak,
  onResetTissue,
  theme
}) => {
  const isDark = theme === 'dark';
  const integrityColor =
    tissueState.tissueIntegrity >= 75
      ? 'bg-emerald-500'
      : tissueState.tissueIntegrity >= 45
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <div
      className={`absolute top-36 sm:top-28 left-1/2 -translate-x-1/2 z-30 w-[92vw] md:max-w-lg rounded-2xl border px-3 py-2 backdrop-blur-md shadow-2xl transition-all ${
        isDark
          ? 'bg-slate-950/88 border-emerald-500/35 text-slate-100'
          : 'bg-white/95 border-emerald-500/40 text-slate-900 shadow-slate-200/80'
      }`}
    >
      {/* Top Row: Live Counts + Integrity Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-500/20">
        <div className="flex items-center gap-1.5 text-[11px] font-bold">
          <Users size={14} className="text-emerald-400" />
          <span className="uppercase tracking-wider text-emerald-400">Tissue Swarm</span>
          {tissueState.interferonTimer > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-mono animate-pulse">
              IFN-γ {tissueState.interferonTimer.toFixed(1)}s
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-[11px] font-mono">
          <span className="text-emerald-400 font-bold">
            Healthy: {tissueState.healthyCount}
          </span>
          <span className="text-amber-400 font-bold">
            Infected: {tissueState.infectedCount}
          </span>
          <span className="text-rose-400 font-bold">
            Cleared: {tissueState.clearedCount}
          </span>
          <span className="text-indigo-400 font-bold">
            Macro: {tissueState.activeMacrophages}
          </span>
        </div>

        {/* Tissue Integrity Bar */}
        <div className="flex items-center gap-2 min-w-[120px]">
          <span className={`text-[10px] font-mono uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Integrity
          </span>
          <div className={`w-20 h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
            <div
              className={`h-full transition-all duration-300 ${integrityColor}`}
              style={{ width: `${tissueState.tissueIntegrity}%` }}
            />
          </div>
          <span className="text-[11px] font-mono font-bold">{tissueState.tissueIntegrity}%</span>
        </div>
      </div>

      {/* Bottom Row: Quick-Action Immune Buttons */}
      <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              onDeployMacrophages();
              audioSynth.playPhagocytosisPop();
              hapticService.trigger('medium');
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
          >
            <ShieldPlus size={13} />
            <span>Deploy Macrophages</span>
          </button>

          <button
            onClick={() => {
              onTriggerInterferon();
              audioSynth.playInterferonWave();
              hapticService.trigger('light');
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 hover:brightness-110 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
          >
            <Sparkles size={13} />
            <span>Interferon Wave</span>
          </button>

          <button
            onClick={() => {
              onDropOutbreak();
              audioSynth.playLysisExplosion();
              hapticService.trigger('heavy');
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
          >
            <Biohazard size={13} />
            <span>Outbreak</span>
          </button>
        </div>

        <button
          onClick={() => {
            onResetTissue();
            audioSynth.playOpticalClick(1);
            hapticService.trigger('light');
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-semibold transition-all active:scale-95 ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 text-slate-300'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
          }`}
        >
          <RotateCcw size={12} />
          <span>Reset Tissue</span>
        </button>
      </div>
    </div>
  );
};
