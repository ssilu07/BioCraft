/**
 * LabHubOverlay.tsx
 * Clean "One Screen = One Focus" Game Home / Lab Hub Overlay.
 * Floats cleanly over the live, gently orbiting 3D cell with minimal scrim
 * (no heavy full-screen blur), 5 clear game-mode cards, and a compact
 * secondary action strip.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Target,
  Activity,
  Dna,
  Flame,
  BookOpen,
  FlaskConical,
  Sparkles,
  Crown,
  Settings,
  HelpCircle,
  Lock,
  Play,
  Sun,
  Moon,
  Cpu,
  Globe,
  Volume2,
  VolumeX,
  X,
  Shield,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSubscription } from '../context/SubscriptionContext';
import { GraphicsQualityMode } from '../engine/Bio3DRenderer';
import { LanguageCode } from '../i18n/translations';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticFeedback } from '../services/HapticService';
import type { SimulationMode } from './TopControlBar';

export type HubLastMode = 'missions' | SimulationMode;

interface LabHubOverlayProps {
  isOpen: boolean;
  theme: 'dark' | 'light';
  qualityMode: GraphicsQualityMode;
  isMuted: boolean;
  missionsCompletedCount: number;
  missionsTotalCount: number;
  nextMissionTitle: string;
  dailyScenarioTitle: string;
  dailyStreak: number;
  dailyBestScore: number | null;
  bioDexCount: number;
  bioDexTotal: number;
  rememberLastMode: boolean;
  lastMode: HubLastMode | null;
  onToggleRememberLastMode: () => void;
  onQuickResume: () => void;
  onPlayMissions: () => void;
  onPlaySandbox: () => void;
  onPlayDnaLab: () => void;
  onPlayDailyCrisis: () => void;
  onOpenBioDex: () => void;
  onOpenScenarioStudio: () => void;
  onOpenDiagrams: () => void;
  onPlayImmuneDefense: () => void;
  onPlayTissueSwarm: () => void;
  onOpenGuide: () => void;
  onToggleTheme: () => void;
  onToggleQuality: () => void;
  onToggleMute: () => void;
}

export const LabHubOverlay: React.FC<LabHubOverlayProps> = React.memo(({
  isOpen,
  theme,
  qualityMode,
  isMuted,
  missionsCompletedCount,
  missionsTotalCount,
  nextMissionTitle,
  dailyScenarioTitle,
  dailyStreak,
  dailyBestScore,
  bioDexCount,
  bioDexTotal,
  rememberLastMode,
  lastMode,
  onToggleRememberLastMode,
  onQuickResume,
  onPlayMissions,
  onPlaySandbox,
  onPlayDnaLab,
  onPlayDailyCrisis,
  onOpenBioDex,
  onOpenScenarioStudio,
  onOpenDiagrams,
  onPlayImmuneDefense,
  onPlayTissueSwarm,
  onOpenGuide,
  onToggleTheme,
  onToggleQuality,
  onToggleMute,
}) => {
  const { t, dir, language, setLanguage } = useLanguage();
  const { hasProAccess, openPaywall } = useSubscription();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setSettingsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [settingsOpen]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const cycleLanguage = () => {
    const order: LanguageCode[] = ['en', 'ar', 'hi'];
    const next = order[(order.indexOf(language) + 1) % order.length];
    setLanguage(next);
    audioSynth.playNucleotideClick('A');
    hapticFeedback('light');
  };

  const trigger = (fn: () => void) => {
    audioSynth.playNucleotideClick('G');
    hapticFeedback('light');
    fn();
  };

  const surfaceCard = isDark
    ? 'bg-slate-950/78 hover:bg-slate-900/90 border-white/12 text-slate-100 eco-surface-dark'
    : 'bg-white/88 hover:bg-white border-slate-300/80 text-slate-900 shadow-lg eco-surface-light';

  const lastModeLabel = lastMode
    ? {
        missions: t.hub.modes.missionsTitle,
        sandbox: t.hub.modes.sandboxTitle,
        dna_lab: t.hub.modes.dnaTitle,
        immune_defense: t.hub.secondary.immuneWarfare,
        tissue_swarm: t.hub.secondary.tissueSwarm,
      }[lastMode]
    : null;

  return (
    <div
      dir={dir}
      role="region"
      aria-label="BioCraft Lab Hub"
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between px-3 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(var(--ad-banner-height,0px)+var(--safe-bottom,0px)+14px)] overflow-y-auto"
    >
      {/* Subtle top & bottom gradient scrim so center 3D cell stays crystal-clear */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none -z-10 ${
          isDark
            ? 'bg-[radial-gradient(circle_at_center,rgba(3,7,18,0.06)_0%,rgba(3,7,18,0.48)_70%,rgba(3,7,18,0.72)_100%)]'
            : 'bg-[radial-gradient(circle_at_center,rgba(248,250,252,0.06)_0%,rgba(248,250,252,0.48)_72%,rgba(226,232,240,0.75)_100%)]'
        }`}
      />

      {/* TOP HEADER: Clean Title, Tagline, Quick Resume & How to Play */}
      <div className="w-full max-w-5xl mx-auto flex items-start sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 pointer-events-auto">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden border shadow-xl shrink-0 ${
              isDark
                ? 'border-cyan-400/50 bg-slate-950/90 shadow-cyan-500/20'
                : 'border-cyan-500/50 bg-white shadow-cyan-500/15'
            }`}
          >
            <img src="/icon.png" alt="BioCraft" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1
              className={`text-2xl sm:text-4xl font-black tracking-tight leading-none ${
                isDark
                  ? 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-100 to-lime-300 drop-shadow-[0_2px_12px_rgba(6,182,212,0.35)]'
                  : 'text-slate-900'
              }`}
            >
              BioCraft
            </h1>
            <p
              className={`text-xs sm:text-sm font-medium mt-1 ${
                isDark ? 'text-slate-300/90' : 'text-slate-700'
              }`}
            >
              {t.hub.tagline}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          {rememberLastMode && lastModeLabel && (
            <button
              onClick={() => trigger(onQuickResume)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-extrabold shadow-lg hover:brightness-110 active:scale-95 transition-all"
            >
              <Play size={13} className="fill-white" />
              <span>
                {t.hub.quickResume}: {lastModeLabel}
              </span>
            </button>
          )}

          <button
            onClick={() => trigger(onOpenGuide)}
            aria-label={t.hub.howToPlay}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
              isDark
                ? 'bg-slate-950/75 border-cyan-500/35 text-cyan-200 hover:bg-slate-900/90 eco-surface-dark'
                : 'bg-white/90 border-slate-300 text-cyan-800 hover:bg-white shadow-sm eco-surface-light'
            }`}
          >
            <HelpCircle size={15} />
            <span className="hidden xs:inline">{t.hub.howToPlay}</span>
          </button>
        </div>
      </div>

      {/* CENTER SPACER: Keeps the live 3D cell unobstructed and prominent */}
      <div className="flex-1 min-h-[110px] sm:min-h-[170px]" />

      {/* BOTTOM ACTION DECK: 5 Game-Mode Cards + Secondary Strip */}
      <div className="w-full max-w-5xl mx-auto flex flex-col gap-3 pointer-events-auto">
        {/* Mobile Quick Resume Button */}
        {rememberLastMode && lastModeLabel && (
          <button
            onClick={() => trigger(onQuickResume)}
            className="sm:hidden w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-extrabold shadow-lg active:scale-98 transition-all"
          >
            <Play size={14} className="fill-white" />
            <span>
              {t.hub.quickResume}: {lastModeLabel}
            </span>
          </button>
        )}

        {/* 5 Primary Game-Mode Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3">
          {/* 1. Play Missions */}
          <button
            onClick={() => trigger(onPlayMissions)}
            className={`group col-span-2 lg:col-span-1 relative text-start p-3 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xl ${surfaceCard} hover:border-indigo-400/60`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Target size={18} />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-indigo-500/20 text-indigo-400 border border-indigo-400/30">
                {missionsCompletedCount}/{missionsTotalCount} {t.hub.completeLabel}
              </span>
            </div>
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              {t.hub.modes.missionsTitle}
            </div>
            <div
              className={`text-[11px] mt-1 line-clamp-1 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {t.hub.nextLabel}: {nextMissionTitle}
            </div>
          </button>

          {/* 2. Free Sandbox */}
          <button
            onClick={() => trigger(onPlaySandbox)}
            className={`group relative text-start p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xl ${surfaceCard} hover:border-cyan-400/60`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Activity size={18} />
              </div>
            </div>
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              {t.hub.modes.sandboxTitle}
            </div>
            <div
              className={`text-[11px] mt-1 line-clamp-2 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {t.hub.modes.sandboxDesc}
            </div>
          </button>

          {/* 3. DNA / CRISPR Lab */}
          <button
            onClick={() => trigger(onPlayDnaLab)}
            className={`group relative text-start p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xl ${surfaceCard} hover:border-amber-400/60`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Dna size={18} />
              </div>
            </div>
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              {t.hub.modes.dnaTitle}
            </div>
            <div
              className={`text-[11px] mt-1 line-clamp-2 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {t.hub.modes.dnaDesc}
            </div>
          </button>

          {/* 4. Daily Crisis */}
          <button
            onClick={() => trigger(onPlayDailyCrisis)}
            className={`group relative text-start p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xl ${surfaceCard} hover:border-orange-400/60`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Flame size={18} />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-orange-500/20 text-orange-400 border border-orange-400/30">
                {dailyBestScore !== null
                  ? `${t.hub.bestLabel} ${dailyBestScore}`
                  : `${dailyStreak}d ${t.hub.streakLabel}`}
              </span>
            </div>
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              {t.hub.modes.dailyTitle}
            </div>
            <div
              className={`text-[11px] mt-1 line-clamp-1 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {dailyScenarioTitle}
            </div>
          </button>

          {/* 5. Bio-Dex */}
          <button
            onClick={() => trigger(onOpenBioDex)}
            className={`group relative text-start p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xl ${surfaceCard} hover:border-emerald-400/60`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <BookOpen size={18} />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                {bioDexCount}/{bioDexTotal}
              </span>
            </div>
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              {t.hub.modes.biodexTitle}
            </div>
            <div
              className={`text-[11px] mt-1 line-clamp-1 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {t.hub.modes.biodexDesc}
            </div>
          </button>
        </div>

        {/* Secondary Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Extra specialized game modes accessible cleanly without crowding the 5 main cards */}
            <button
              onClick={() => trigger(onPlayImmuneDefense)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
                isDark
                  ? 'bg-slate-950/70 border-red-500/30 text-red-200 hover:bg-slate-900/90 eco-surface-dark'
                  : 'bg-white/85 border-red-300 text-red-800 hover:bg-white shadow-sm eco-surface-light'
              }`}
            >
              <Shield size={13} className="text-red-400" />
              <span>{t.hub.secondary.immuneWarfare}</span>
              {!hasProAccess && <Lock size={10} className="text-amber-400" />}
            </button>

            <button
              onClick={() => trigger(onPlayTissueSwarm)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
                isDark
                  ? 'bg-slate-950/70 border-emerald-500/30 text-emerald-200 hover:bg-slate-900/90 eco-surface-dark'
                  : 'bg-white/85 border-emerald-300 text-emerald-800 hover:bg-white shadow-sm eco-surface-light'
              }`}
            >
              <Users size={13} className="text-emerald-400" />
              <span>{t.hub.secondary.tissueSwarm}</span>
            </button>

            <button
              onClick={() => trigger(onOpenScenarioStudio)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
                isDark
                  ? 'bg-slate-950/70 border-white/12 text-slate-200 hover:bg-slate-900/90 eco-surface-dark'
                  : 'bg-white/85 border-slate-300 text-slate-800 hover:bg-white shadow-sm eco-surface-light'
              }`}
            >
              <FlaskConical size={13} className="text-cyan-400" />
              <span>{t.hub.secondary.studio}</span>
            </button>

            <button
              onClick={() => trigger(onOpenDiagrams)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
                isDark
                  ? 'bg-slate-950/70 border-white/12 text-slate-200 hover:bg-slate-900/90 eco-surface-dark'
                  : 'bg-white/85 border-slate-300 text-slate-800 hover:bg-white shadow-sm eco-surface-light'
              }`}
            >
              <Sparkles size={13} className="text-sky-400" />
              <span>{t.hub.secondary.diagrams}</span>
              {!hasProAccess && <Lock size={10} className="text-amber-400" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ms-auto">
            {!hasProAccess && (
              <button
                onClick={() => trigger(() => openPaywall())}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[11px] sm:text-xs font-black shadow-md hover:brightness-110 active:scale-95 transition-all"
              >
                <Crown size={13} />
                <span>{t.hub.secondary.pro}</span>
              </button>
            )}

            <div className="relative" ref={settingsRef}>
              <button
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                aria-label={t.hub.secondary.settings}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold backdrop-blur-md transition-all active:scale-95 ${
                  settingsOpen
                    ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                    : isDark
                    ? 'bg-slate-950/75 border-white/12 text-slate-200 hover:bg-slate-900/90 eco-surface-dark'
                    : 'bg-white/90 border-slate-300 text-slate-800 hover:bg-white shadow-sm eco-surface-light'
                }`}
              >
                <Settings size={14} />
                <span>{t.hub.secondary.settings}</span>
              </button>

              {settingsOpen && (
                <div
                  role="dialog"
                  aria-label={t.hub.settingsTitle}
                  className={`absolute bottom-12 end-0 w-64 rounded-2xl border p-3 shadow-2xl z-50 backdrop-blur-xl flex flex-col gap-2.5 ${
                    isDark
                      ? 'bg-slate-950/95 border-cyan-500/40 text-slate-100 eco-surface-dark'
                      : 'bg-white/98 border-slate-300 text-slate-900 eco-surface-light'
                  }`}
                >
                  <div className="flex items-center justify-between pb-1 border-b border-slate-500/20">
                    <span className="text-xs font-extrabold">{t.hub.settingsTitle}</span>
                    <button
                      onClick={() => setSettingsOpen(false)}
                      aria-label={t.hud.close}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-500/20"
                    >
                      <X size={13} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => trigger(onToggleTheme)}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                        isDark ? 'border-slate-700 bg-slate-900/70 text-amber-300' : 'border-slate-300 bg-slate-100 text-slate-800'
                      }`}
                    >
                      {isDark ? <Sun size={13} /> : <Moon size={13} />}
                      <span>{isDark ? t.hud.light : t.hud.dark}</span>
                    </button>

                    <button
                      onClick={() => trigger(onToggleQuality)}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                        qualityMode === 'eco'
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                          : isDark
                          ? 'border-slate-700 bg-slate-900/70 text-amber-300'
                          : 'border-slate-300 bg-slate-100 text-amber-800'
                      }`}
                    >
                      <Cpu size={13} />
                      <span>{qualityMode === 'eco' ? t.nav.eco : t.nav.high}</span>
                    </button>

                    <button
                      onClick={cycleLanguage}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                        isDark ? 'border-slate-700 bg-slate-900/70 text-cyan-300' : 'border-slate-300 bg-slate-100 text-cyan-800'
                      }`}
                    >
                      <Globe size={13} />
                      <span>{t.nativeLabel}</span>
                    </button>

                    <button
                      onClick={() => trigger(onToggleMute)}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold ${
                        isDark ? 'border-slate-700 bg-slate-900/70 text-slate-200' : 'border-slate-300 bg-slate-100 text-slate-800'
                      }`}
                    >
                      {isMuted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-cyan-400" />}
                      <span>{isMuted ? t.hud.muted : t.hud.audio}</span>
                    </button>
                  </div>

                  {/* Remember Last Mode Toggle */}
                  <button
                    onClick={() => trigger(onToggleRememberLastMode)}
                    aria-pressed={rememberLastMode}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                      rememberLastMode
                        ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-400'
                        : isDark
                        ? 'border-slate-700 bg-slate-900/70 text-slate-300'
                        : 'border-slate-300 bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span>{t.hub.rememberMode}</span>
                    <span
                      className={`w-8 h-4.5 rounded-full relative transition-colors ${
                        rememberLastMode ? 'bg-cyan-500' : 'bg-slate-600/60'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-all ${
                          rememberLastMode ? 'start-4' : 'start-0.5'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

LabHubOverlay.displayName = 'LabHubOverlay';
