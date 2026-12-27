/**
 * TopControlBar.tsx
 * Minimal, Progressive-Disclosure Game HUD Top Bar:
 * 1. Home / Active Mode Badge
 * 2. 3 Compact Color-Coded Live Mini Vitals Pills (ATP, Health, O₂/pH)
 * 3. Play/Pause + Speed Toggle (Pro-gated)
 * 4. Single More (⋮) Popover for secondary controls, zoom, modes, settings & modals
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Target,
  Sparkles,
  Dna,
  Shield,
  Activity,
  Layers,
  Sun,
  Moon,
  Crown,
  Lock,
  BookOpen,
  Flame,
  LineChart,
  MoreVertical,
  Users,
  Scissors,
  Box,
  FlaskConical,
  X,
  HelpCircle,
  Cpu,
  Globe,
  Zap,
  HeartPulse,
  Wind,
} from 'lucide-react';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticFeedback } from '../services/HapticService';
import { useSubscription } from '../context/SubscriptionContext';
import { FREE_TIER_LIMITS } from '../config/monetizationConfig';
import { GraphicsQualityMode } from '../engine/Bio3DRenderer';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode } from '../i18n/translations';
import { VitalTone, VitalTones } from '../utils/hudHelpers';

export type SimulationMode = 'sandbox' | 'dna_lab' | 'immune_defense' | 'tissue_swarm';

interface TopControlBarProps {
  activeMode: SimulationMode;
  onSelectMode: (mode: SimulationMode) => void;
  onOpenHub: () => void;
  atpValue: number;
  oxygenValue: number;
  phValue: number;
  vitalTones: VitalTones;
  speed: number;
  onSetSpeed: (speed: number) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  zoomScale: number;
  onSetZoom: (zoom: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onReset: () => void;
  onOpenMissions: () => void;
  onOpenAtlas: () => void;
  onOpenOrganelles?: () => void;
  onOpenBioDex: () => void;
  onOpenDailyChallenge: () => void;
  onOpenTelemetry: () => void;
  onOpenProteinFold?: () => void;
  onOpenCrispr?: () => void;
  onOpenScenarioStudio?: () => void;
  bioDexCount: number;
  bioDexTotal: number;
  dailyStreak: number;
  isDailyActive?: boolean;
  missionProgress?: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenGuide?: () => void;
  qualityMode?: GraphicsQualityMode;
  onToggleQuality?: () => void;
}

const getToneClasses = (tone: VitalTone, isDark: boolean): string => {
  if (tone === 'critical') {
    return isDark
      ? 'bg-rose-950/85 border-rose-500/60 text-rose-300'
      : 'bg-rose-50 border-rose-400 text-rose-800';
  }
  if (tone === 'warning') {
    return isDark
      ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
      : 'bg-amber-50 border-amber-400 text-amber-800';
  }
  return isDark
    ? 'bg-emerald-950/65 border-emerald-500/35 text-emerald-300'
    : 'bg-emerald-50 border-emerald-300 text-emerald-800';
};

export const TopControlBar: React.FC<TopControlBarProps> = React.memo(({
  activeMode,
  onSelectMode,
  onOpenHub,
  atpValue,
  oxygenValue,
  phValue,
  vitalTones,
  speed,
  onSetSpeed,
  isPaused,
  onTogglePause,
  zoomScale,
  onSetZoom,
  isMuted,
  onToggleMute,
  onReset,
  onOpenMissions,
  onOpenAtlas,
  onOpenOrganelles,
  onOpenBioDex,
  onOpenDailyChallenge,
  onOpenTelemetry,
  onOpenProteinFold,
  onOpenCrispr,
  onOpenScenarioStudio,
  bioDexCount,
  bioDexTotal,
  dailyStreak,
  isDailyActive = false,
  missionProgress = 0,
  theme,
  onToggleTheme,
  onOpenGuide,
  qualityMode = 'high',
  onToggleQuality,
}) => {
  const isDark = theme === 'dark';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { hasProAccess, isSubscribed, trialRemainingSeconds, openPaywall } = useSubscription();
  const { language, setLanguage, t, dir } = useLanguage();

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [menuOpen]);

  const cycleLanguage = () => {
    const order: LanguageCode[] = ['en', 'ar', 'hi'];
    const next = order[(order.indexOf(language) + 1) % order.length];
    setLanguage(next);
    audioSynth.playNucleotideClick('A');
    hapticFeedback('light');
  };

  const cycleSpeed = () => {
    const speeds = [0.5, 1.0, 2.0];
    const currentIdx = speeds.indexOf(speed);
    const next = speeds[(currentIdx + 1) % speeds.length];
    audioSynth.playNucleotideClick('T');
    hapticFeedback('light');
    onSetSpeed(next);
  };

  const formatTrialTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const modeMeta: Record<SimulationMode, { label: string; Icon: React.ComponentType<{ size?: number; className?: string }>; accent: string }> = {
    sandbox: { label: t.nav.cell, Icon: Activity, accent: 'text-cyan-400' },
    dna_lab: { label: t.nav.dna, Icon: Dna, accent: 'text-amber-400' },
    immune_defense: { label: t.nav.immune, Icon: Shield, accent: 'text-rose-400' },
    tissue_swarm: { label: t.nav.tissue, Icon: Users, accent: 'text-emerald-400' },
  };
  const activeModeMeta = modeMeta[activeMode];
  const ModeIcon = activeModeMeta.Icon;

  const healthLabel =
    vitalTones.healthStatusKey === 'critical'
      ? t.hud.critical
      : vitalTones.healthStatusKey === 'warning'
      ? t.hud.warning
      : t.hud.optimal;

  const closeAndRun = (action: () => void) => {
    setMenuOpen(false);
    audioSynth.playNucleotideClick('C');
    hapticFeedback('light');
    action();
  };

  return (
    <header
      dir={dir}
      style={{ top: 'calc(var(--safe-top, 0px) + 8px)' }}
      className={`fixed left-2 right-2 sm:left-3 sm:right-3 z-40 h-12 sm:h-[52px] flex items-center justify-between gap-1 sm:gap-2 px-1.5 sm:px-2.5 rounded-2xl border backdrop-blur-md shadow-xl transition-colors ${
        isDark
          ? 'bg-slate-950/88 border-cyan-500/25 text-slate-100 eco-surface-dark'
          : 'bg-white/95 border-slate-300 text-slate-900 shadow-slate-200/80 eco-surface-light'
      }`}
    >
      {/* GROUP 1: Home Button + Active Mode Badge */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          onClick={() => {
            audioSynth.playNucleotideClick('A');
            hapticFeedback('light');
            onOpenHub();
          }}
          aria-label={t.hud.home}
          title={t.hud.home}
          className={`flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl border transition-all active:scale-95 ${
            isDark
              ? 'bg-slate-900/90 hover:bg-slate-800 border-cyan-500/30 text-cyan-300'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-cyan-800'
          }`}
        >
          <Home size={16} />
        </button>

        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 h-9 rounded-xl border text-xs font-extrabold whitespace-nowrap ${
            isDark
              ? 'bg-slate-900/75 border-slate-700/80 text-slate-100'
              : 'bg-slate-100/90 border-slate-300 text-slate-900'
          }`}
        >
          <ModeIcon size={14} className={activeModeMeta.accent} />
          <span>{activeModeMeta.label}</span>
        </div>
      </div>

      {/* GROUP 2: 3 Compact Live Mini Vitals Pills (ATP, Health, O₂/pH) */}
      <div
        aria-label="Live Cell Vitals"
        className="flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 flex-1 overflow-hidden px-0.5"
      >
        {/* Vital 1: ATP */}
        <div
          title={`ATP (${t.hud.metricSublabels.atp}): ${atpValue.toFixed(0)}%`}
          className={`flex items-center gap-1 px-1.5 sm:px-2.5 h-8 sm:h-8 rounded-xl border text-[10px] sm:text-xs font-mono font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors ${getToneClasses(
            vitalTones.atpTone,
            isDark
          )}`}
        >
          <Zap size={11} className="shrink-0" />
          <span>{Math.round(atpValue)}</span>
          <span className="text-[8.5px] sm:text-[9.5px] opacity-80 font-sans">{t.hud.metricSublabels.atp}</span>
        </div>

        {/* Vital 2: Health / Status */}
        <div
          title={`Status: ${healthLabel}`}
          className={`flex items-center gap-1 px-1.5 sm:px-2.5 h-8 sm:h-8 rounded-xl border text-[10px] sm:text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors ${
            vitalTones.healthTone === 'critical' ? 'animate-status-soft' : ''
          } ${getToneClasses(vitalTones.healthTone, isDark)}`}
        >
          <HeartPulse size={11} className="shrink-0" />
          <span className="hidden sm:inline">{healthLabel}</span>
          <span
            className={`sm:hidden w-2 h-2 rounded-full ${
              vitalTones.healthTone === 'critical'
                ? 'bg-rose-400'
                : vitalTones.healthTone === 'warning'
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
        </div>

        {/* Vital 3: O₂ / pH */}
        <div
          title={`${t.hud.metricSublabels.oxygen} (O₂): ${oxygenValue.toFixed(0)}% · ${t.hud.metricSublabels.ph} (pH): ${phValue.toFixed(2)}`}
          className={`flex items-center gap-1 px-1.5 sm:px-2.5 h-8 sm:h-8 rounded-xl border text-[10px] sm:text-xs font-mono font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors ${getToneClasses(
            vitalTones.o2PhTone,
            isDark
          )}`}
        >
          <Wind size={11} className="shrink-0" />
          <span>{Math.round(oxygenValue)}%</span>
          <span className="text-[8.5px] sm:text-[9.5px] opacity-75 font-sans">O₂</span>
          <span className="hidden sm:inline opacity-60">·</span>
          <span className="hidden sm:inline">pH {phValue.toFixed(1)}</span>
        </div>
      </div>

      {/* GROUP 3 & 4: Play/Pause + Speed + More (⋮) Popover */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Play / Pause */}
        <button
          onClick={() => {
            hapticFeedback('light');
            onTogglePause();
          }}
          aria-label={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
          className={`flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl border transition-all active:scale-95 ${
            isPaused
              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-400'
              : isDark
              ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-200'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
          }`}
        >
          {isPaused ? <Play size={15} className="fill-emerald-400" /> : <Pause size={15} />}
        </button>

        {/* Speed Cycle Pill (Mobile <640px) */}
        <button
          onClick={cycleSpeed}
          aria-label={`${t.hud.speed}: ${speed}×`}
          title={`${t.hud.speed}: ${speed}×`}
          className={`sm:hidden flex items-center justify-center gap-0.5 min-w-[40px] h-10 px-1.5 rounded-xl border text-[11px] font-mono font-black transition-all active:scale-95 ${
            isDark
              ? 'bg-slate-900/90 border-slate-700 text-cyan-300'
              : 'bg-slate-100 border-slate-300 text-cyan-800'
          }`}
        >
          <span>{speed}×</span>
        </button>

        {/* Speed Segmented Toggle (sm+) */}
        <div
          className={`hidden sm:flex items-center h-9 rounded-xl border p-0.5 text-[11px] font-mono ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100 border-slate-300'
          }`}
        >
          {[0.5, 1.0, 2.0].map((s) => {
            const locked = !FREE_TIER_LIMITS.FREE_SPEEDS.includes(s) && !hasProAccess;
            return (
              <button
                key={s}
                onClick={() => {
                  hapticFeedback('light');
                  onSetSpeed(s);
                }}
                aria-label={`${t.hud.speed} ${s}×`}
                className={`flex items-center gap-0.5 px-2 h-full rounded-lg font-bold transition-all ${
                  speed === s
                    ? 'bg-cyan-500 text-slate-950 font-black shadow-sm'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s}×
                {locked && <Lock size={9} className="text-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Single Overflow Menu / More (⋮) Popover */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => {
              setMenuOpen((v) => !v);
              audioSynth.playNucleotideClick('C');
              hapticFeedback('light');
            }}
            aria-label={t.hud.more}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title={t.hud.more}
            className={`flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl border transition-all active:scale-95 ${
              menuOpen
                ? 'bg-cyan-500 border-cyan-400 text-slate-950 shadow-md'
                : isDark
                ? 'bg-slate-900/90 hover:bg-slate-800 border-cyan-500/30 text-cyan-300'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            {menuOpen ? <X size={16} /> : <MoreVertical size={16} />}
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label={t.hud.more}
              className={`fixed sm:absolute top-[calc(var(--safe-top,0px)+64px)] sm:top-12 end-2 sm:end-0 w-[min(19rem,calc(100vw-16px))] max-h-[calc(100dvh-84px-var(--safe-top,0px)-var(--ad-banner-height,0px)-var(--safe-bottom,0px))] overflow-y-auto rounded-2xl border p-3 shadow-2xl z-50 backdrop-blur-xl flex flex-col gap-2.5 ${
                isDark
                  ? 'bg-slate-950/96 border-cyan-500/40 text-slate-100 eco-surface-dark'
                  : 'bg-white/98 border-slate-300 text-slate-900 eco-surface-light'
              }`}
            >
              {/* Pro Status / Upgrade Banner */}
              <button
                role="menuitem"
                onClick={() => closeAndRun(() => openPaywall())}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-extrabold transition-all ${
                  isSubscribed
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                    : trialRemainingSeconds > 0
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                    : 'bg-gradient-to-r from-amber-400 to-orange-500 border-amber-300 text-slate-950 shadow-sm hover:brightness-110'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Crown size={14} />
                  <span>{isSubscribed ? t.hud.proActive : t.hud.upgradePro}</span>
                </span>
                {trialRemainingSeconds > 0 && !isSubscribed && (
                  <span className="font-mono text-[10px]">{formatTrialTime(trialRemainingSeconds)}</span>
                )}
              </button>

              {/* Mode Switcher */}
              <div>
                <div className="text-[10px] font-mono font-bold uppercase opacity-60 px-1 mb-1">
                  {t.hud.modeSwitchLabel}
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(['sandbox', 'dna_lab', 'immune_defense', 'tissue_swarm'] as SimulationMode[]).map((mode) => {
                    const meta = modeMeta[mode];
                    const Icon = meta.Icon;
                    const locked = mode === 'immune_defense' && !hasProAccess;
                    const isActive = activeMode === mode;
                    return (
                      <button
                        key={mode}
                        role="menuitem"
                        onClick={() => closeAndRun(() => onSelectMode(mode))}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                            : isDark
                            ? 'bg-slate-900/70 border-slate-800 hover:bg-slate-800 text-slate-200'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Icon size={13} className={meta.accent} />
                          <span className="truncate">{meta.label}</span>
                        </span>
                        {locked && <Lock size={10} className="text-amber-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Zoom Presets */}
              <div className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border ${
                isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <span className="text-[10px] font-mono font-bold uppercase opacity-75">
                  {t.hud.zoom}
                </span>
                <div className="flex items-center gap-1 font-mono text-xs">
                  {[10, 100, 1000].map((z) => {
                    const active =
                      (z === 10 && zoomScale <= 25) ||
                      (z === 100 && zoomScale > 25 && zoomScale < 300) ||
                      (z === 1000 && zoomScale >= 300);
                    return (
                      <button
                        key={z}
                        role="menuitem"
                        onClick={() => {
                          onSetZoom(z);
                          audioSynth.playNucleotideClick('A');
                        }}
                        className={`px-2 py-1 rounded-lg font-bold transition-all ${
                          active
                            ? 'bg-cyan-500 text-slate-950'
                            : isDark
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {z}×
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Settings Grid: Theme, Quality, Language, Audio, Guide, Reset */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  role="menuitem"
                  onClick={() => {
                    onToggleTheme();
                    audioSynth.playNucleotideClick('C');
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                    isDark ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-amber-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  {isDark ? <Sun size={14} /> : <Moon size={14} />}
                  <span>{isDark ? t.hud.light : t.hud.dark}</span>
                </button>

                {onToggleQuality && (
                  <button
                    role="menuitem"
                    onClick={onToggleQuality}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                      qualityMode === 'eco'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        : isDark
                        ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-amber-300'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-amber-800'
                    }`}
                  >
                    <Cpu size={14} />
                    <span>{qualityMode === 'eco' ? t.nav.eco : t.nav.high}</span>
                  </button>
                )}

                <button
                  role="menuitem"
                  onClick={cycleLanguage}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                    isDark ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-cyan-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-cyan-800'
                  }`}
                >
                  <Globe size={14} />
                  <span>{t.nativeLabel}</span>
                </button>

                <button
                  role="menuitem"
                  onClick={onToggleMute}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                    isDark ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  {isMuted ? <VolumeX size={14} className="text-rose-400" /> : <Volume2 size={14} className="text-cyan-400" />}
                  <span>{isMuted ? t.hud.muted : t.hud.audio}</span>
                </button>

                {onOpenGuide && (
                  <button
                    role="menuitem"
                    onClick={() => closeAndRun(onOpenGuide)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                      isDark ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-sky-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-sky-800'
                    }`}
                  >
                    <HelpCircle size={14} />
                    <span>{t.nav.guide}</span>
                  </button>
                )}

                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onReset)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-bold ${
                    isDark ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-rose-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-rose-700'
                  }`}
                >
                  <RotateCcw size={14} />
                  <span>{t.hud.reset}</span>
                </button>
              </div>

              <div className="h-px bg-slate-500/20" />

              {/* Lab Modals List (compact 2-column grid so all items fit cleanly without scrolling on 800px height) */}
              <div className="grid grid-cols-2 gap-1">
                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onOpenMissions)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                    isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Target size={12} className="text-indigo-400 shrink-0" />
                    <span className="truncate">{t.nav.missions}</span>
                  </span>
                  <span className="font-mono text-[9px] text-indigo-400 shrink-0">{missionProgress}%</span>
                </button>

                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onOpenBioDex)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                    isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <BookOpen size={12} className="text-emerald-400 shrink-0" />
                    <span className="truncate">{t.nav.biodex}</span>
                  </span>
                  <span className="font-mono text-[9px] text-emerald-400 shrink-0">
                    {bioDexCount}/{bioDexTotal}
                  </span>
                </button>

                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onOpenDailyChallenge)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                    isDailyActive
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                      : isDark
                      ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Flame size={12} className="text-orange-400 shrink-0" />
                    <span className="truncate">{t.hub.modes.dailyTitle}</span>
                  </span>
                  <span className="font-mono text-[9px] text-orange-400 shrink-0">{dailyStreak}d</span>
                </button>

                {onOpenOrganelles && (
                  <button
                    role="menuitem"
                    onClick={() => closeAndRun(onOpenOrganelles)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                      isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <Layers size={12} className="text-amber-400 shrink-0" />
                    <span className="truncate">{t.nav.organelles}</span>
                  </button>
                )}

                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onOpenAtlas)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                    isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Sparkles size={12} className="text-cyan-400 shrink-0" />
                    <span className="truncate">{t.hub.secondary.diagrams}</span>
                  </span>
                  {!hasProAccess && <Lock size={10} className="text-amber-400 shrink-0" />}
                </button>

                <button
                  role="menuitem"
                  onClick={() => closeAndRun(onOpenTelemetry)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                    isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <LineChart size={12} className="text-sky-400 shrink-0" />
                  <span className="truncate">{t.hud.telemetryReplay}</span>
                </button>

                {onOpenCrispr && (
                  <button
                    role="menuitem"
                    onClick={() => closeAndRun(onOpenCrispr)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                      isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <Scissors size={12} className="text-amber-400 shrink-0" />
                    <span className="truncate">{t.hud.crisprWorkbench}</span>
                  </button>
                )}

                {onOpenProteinFold && (
                  <button
                    role="menuitem"
                    onClick={() => closeAndRun(onOpenProteinFold)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                      isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <Box size={12} className="text-cyan-400 shrink-0" />
                    <span className="truncate">{t.hud.proteinFold}</span>
                  </button>
                )}

                {onOpenScenarioStudio && (
                  <button
                    role="menuitem"
                    onClick={() => closeAndRun(onOpenScenarioStudio)}
                    className={`col-span-2 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold ${
                      isDark ? 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-800/80' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <FlaskConical size={12} className="text-emerald-400 shrink-0" />
                    <span className="truncate">{t.hud.scenarioStudio}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});

TopControlBar.displayName = 'TopControlBar';
