/**
 * TopControlBar.tsx
 * Top Navigation & Simulation Orchestrator Bar:
 * - Dual-Theme Switcher (Dark Cyber-Navy vs Light Clinical Bio-Lab)
 * - Mobile-First Responsive Layout (Never Congested, Adaptive Buttons)
 * - Mode Switcher: [Cell Sandbox] | [DNA Codon Lab] | [Immune Defense]
 * - Multi-scale Virtual Zoom Slider (10x -> 100x -> 1000x)
 * - Simulation Speeds & Sound Mute Toggle
 */

import React, { useState } from 'react';
import {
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
  MoreHorizontal,
  Users,
  Scissors,
  Box,
  FlaskConical,
  ChevronDown,
  X,
  HelpCircle,
  Cpu,
  Globe
} from 'lucide-react';
import { Dna3DIcon } from './Bio3DIcons';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { useSubscription } from '../context/SubscriptionContext';
import { FREE_TIER_LIMITS } from '../config/monetizationConfig';
import { GraphicsQualityMode } from '../engine/Bio3DRenderer';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode } from '../i18n/translations';

export type SimulationMode = 'sandbox' | 'dna_lab' | 'immune_defense' | 'tissue_swarm';

interface TopControlBarProps {
  activeMode: SimulationMode;
  onSelectMode: (mode: SimulationMode) => void;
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
  activeMissionTitle?: string;
  missionProgress?: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenGuide?: () => void;
  qualityMode?: GraphicsQualityMode;
  onToggleQuality?: () => void;
}

export const TopControlBar: React.FC<TopControlBarProps> = ({
  activeMode,
  onSelectMode,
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
  activeMissionTitle,
  missionProgress = 0,
  theme,
  onToggleTheme,
  onOpenGuide,
  qualityMode = 'high',
  onToggleQuality
}) => {
  const isDark = theme === 'dark';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopLabSuiteOpen, setDesktopLabSuiteOpen] = useState(false);
  const { hasProAccess, isSubscribed, trialRemainingSeconds, openPaywall } = useSubscription();
  const { language, setLanguage, t, dir } = useLanguage();

  const cycleLanguage = () => {
    const order: LanguageCode[] = ['en', 'ar', 'hi'];
    const next = order[(order.indexOf(language) + 1) % order.length];
    setLanguage(next);
    audioSynth.playNucleotideClick('A');
  };

  const formatTrialTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <header
      className={`absolute top-2.5 left-2.5 right-2.5 z-40 flex items-center justify-between gap-1 sm:gap-2 px-2 sm:px-3 py-2 rounded-2xl border backdrop-blur-md shadow-2xl transition-all ${
        isDark
          ? 'bg-slate-950/85 border-cyan-500/30 text-slate-100'
          : 'bg-white/95 border-slate-300 text-slate-900 shadow-slate-200'
      }`}
    >
      {/* Brand & Logo */}
      <div className="flex items-center gap-2 shrink-0">
        <div className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border ${
          isDark
            ? 'bg-gradient-to-br from-cyan-950 to-slate-900 border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
            : 'bg-gradient-to-br from-cyan-100 to-white border-cyan-600/40 shadow-sm'
        }`}>
          <img src="/icon.png" alt="BioCraft Icon" className="w-full h-full object-cover" />
        </div>
        <div>
          <h1 className="text-xs sm:text-base font-extrabold tracking-tight flex items-center gap-1.5 font-sans">
            <span className={isDark ? 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-200 to-lime-300' : 'text-cyan-900'}>
              BioCraft
            </span>
            <span className="hidden 2xl:inline text-[9px] font-mono px-1 py-0.5 rounded bg-cyan-900/30 text-cyan-400 border border-cyan-500/30 font-bold uppercase">
              3D Bio
            </span>
          </h1>
        </div>
      </div>

      {/* Mode Switcher */}
      <nav className={`flex items-center gap-0.5 p-0.5 rounded-xl border ${
        isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-200'
      }`}>
        <button
          onClick={() => {
            onSelectMode('sandbox');
            audioSynth.playNucleotideClick('A');
          }}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeMode === 'sandbox'
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Activity size={13} />
          <span className="hidden md:inline">{t.nav.cell}</span>
        </button>

        <button
          onClick={() => {
            onSelectMode('dna_lab');
            audioSynth.playNucleotideClick('G');
          }}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeMode === 'dna_lab'
              ? 'bg-gradient-to-r from-amber-600 to-rose-600 text-white shadow-md'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Dna size={13} />
          <span className="hidden md:inline">{t.nav.dna}</span>
        </button>

        <button
          onClick={() => {
            onSelectMode('immune_defense');
            audioSynth.playNucleotideClick('U');
          }}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeMode === 'immune_defense'
              ? 'bg-gradient-to-r from-red-600 to-purple-600 text-white shadow-md'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield size={13} />
          <span className="hidden md:inline">{t.nav.immune}</span>
          {!hasProAccess && <Lock size={10} className="text-amber-400 shrink-0" />}
        </button>

        <button
          onClick={() => {
            onSelectMode('tissue_swarm');
            audioSynth.playNucleotideClick('C');
          }}
          title="Multi-Cell Tissue & Macrophage Swarm Mode"
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
            activeMode === 'tissue_swarm'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users size={13} />
          <span className="hidden lg:inline">{t.nav.tissue}</span>
        </button>
      </nav>

      {/* Scale Zoom Pills (Desktop/Tablet inline; Mobile inside Lab Menu) */}
      <div className={`hidden md:flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-0.5 sm:py-1 rounded-xl border text-[10px] sm:text-[11px] font-mono ${
        isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-200'
      }`}>
        <button
          onClick={() => {
            onSetZoom(10);
            audioSynth.playNucleotideClick('A');
          }}
          className={`px-1 sm:px-1.5 py-0.5 rounded font-bold transition-all ${
            zoomScale <= 25
              ? isDark
                ? 'bg-cyan-500/30 text-cyan-400 border border-cyan-400/50 shadow-sm'
                : 'bg-cyan-600 text-white shadow-sm'
              : isDark
              ? 'text-slate-400 hover:text-cyan-400'
              : 'text-slate-600 hover:text-cyan-700'
          }`}
          title="Macro Scale (10x): Petri dish & blood vessel overview"
        >
          10×
        </button>
        <button
          onClick={() => {
            onSetZoom(100);
            audioSynth.playNucleotideClick('T');
          }}
          className={`px-1 sm:px-1.5 py-0.5 rounded font-bold transition-all ${
            zoomScale > 25 && zoomScale < 300
              ? isDark
                ? 'bg-cyan-500/30 text-cyan-400 border border-cyan-400/50 shadow-sm'
                : 'bg-cyan-600 text-white shadow-sm'
              : isDark
              ? 'text-slate-400 hover:text-cyan-400'
              : 'text-slate-600 hover:text-cyan-700'
          }`}
          title="Cellular Scale (100x): Living cell, organelles & membrane"
        >
          100×
        </button>
        <button
          onClick={() => {
            onSetZoom(1000);
            audioSynth.playNucleotideClick('G');
          }}
          className={`px-1 sm:px-1.5 py-0.5 rounded font-bold transition-all ${
            zoomScale >= 300
              ? isDark
                ? 'bg-cyan-500/30 text-cyan-400 border border-cyan-400/50 shadow-sm'
                : 'bg-cyan-600 text-white shadow-sm'
              : isDark
              ? 'text-slate-400 hover:text-cyan-400'
              : 'text-slate-600 hover:text-cyan-700'
          }`}
          title="Nanoscale (1000x): DNA Double Helix & Ribosome Codon Translation"
        >
          1000×
        </button>
      </div>

      {/* Bio Atlas & Mission Buttons */}
      <div className="flex items-center gap-1.5">
        {/* Organelles Inspector Button (Desktop/Tablet) */}
        <button
          onClick={onOpenOrganelles}
          title="Open Organelle Deep-Dive Inspector & Biochemistry"
          className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
          }`}
        >
          <Layers size={13} className="text-amber-500" />
          <span className="hidden 2xl:inline">Organelles</span>
        </button>

        {/* Bio Atlas Button (Desktop/Tablet) */}
        <button
          onClick={onOpenAtlas}
          title="Open Biological Atlas & Chemical Diagrams"
          className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-cyan-500/30 text-cyan-300'
              : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-800'
          }`}
        >
          <Sparkles size={13} className="text-cyan-500" />
          <span className="hidden 2xl:inline">Atlas</span>
          {!hasProAccess && <Lock size={10} className="text-amber-400 shrink-0" />}
        </button>

        {/* Missions Button (Desktop/Tablet) */}
        <button
          onClick={onOpenMissions}
          title="Open Biological Missions"
          className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-xl bg-gradient-to-r from-indigo-900/60 to-purple-900/60 border border-indigo-500/40 text-xs font-semibold text-indigo-200 hover:scale-102 transition-all shadow-sm"
        >
          <Target size={13} className="text-indigo-400" />
          <span className="hidden 2xl:inline truncate max-w-[90px]">
            {activeMissionTitle || 'Missions'}
          </span>
          <div className="w-6 sm:w-8 h-1 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${missionProgress}%` }}
            />
          </div>
        </button>

        {/* Desktop Phase 2/3 Buttons: inline on 2xl+ screens, grouped in Lab Suite on md..xl */}
        <div className="hidden md:flex items-center gap-1.5">
          <button
            onClick={onOpenBioDex}
            title="Open Bio-Dex Strain Encyclopedia"
            className={`hidden 2xl:flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
              isDark
                ? 'bg-slate-900/80 hover:bg-slate-800 border-emerald-500/35 text-emerald-300'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
            }`}
          >
            <BookOpen size={13} className="text-emerald-400" />
            <span>Bio-Dex</span>
            <span className="text-[10px] font-mono font-bold px-1 rounded bg-emerald-500/20">
              {bioDexCount}/{bioDexTotal}
            </span>
          </button>

          <button
            onClick={onOpenDailyChallenge}
            title="Open Daily Bio-Crisis Challenge"
            className={`hidden 2xl:flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
              isDailyActive
                ? 'bg-amber-500/25 border-amber-400 text-amber-300 animate-pulse'
                : isDark
                ? 'bg-slate-900/80 hover:bg-slate-800 border-orange-500/35 text-orange-300'
                : 'bg-orange-50 hover:bg-orange-100 border-orange-300 text-orange-800'
            }`}
          >
            <Flame size={13} className="text-orange-400" />
            <span>Daily</span>
            {dailyStreak > 0 && (
              <span className="text-[10px] font-mono font-bold px-1 rounded bg-orange-500/20">
                {dailyStreak}d
              </span>
            )}
          </button>

          {/* Compact Lab Suite Dropdown for md..xl viewports so right controls never clip */}
          <div className="relative 2xl:hidden">
            <button
              onClick={() => setDesktopLabSuiteOpen((v) => !v)}
              title="Bio-Dex, Daily Crisis, Telemetry, CRISPR, Protein Fold & Studio"
              className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all ${
                desktopLabSuiteOpen
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300'
                  : isDark
                  ? 'bg-slate-900/80 hover:bg-slate-800 border-cyan-500/35 text-cyan-300'
                  : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-800'
              }`}
            >
              <FlaskConical size={13} className="text-cyan-400 shrink-0" />
              <span>Lab Suite</span>
              <ChevronDown size={11} className={`shrink-0 transition-transform ${desktopLabSuiteOpen ? 'rotate-180' : ''}`} />
            </button>

            {desktopLabSuiteOpen && (
              <div
                className={`absolute right-0 top-9 w-56 rounded-2xl border p-2 shadow-2xl z-50 flex flex-col gap-1 ${
                  isDark
                    ? 'bg-slate-950/95 border-cyan-500/40 text-slate-100'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <button
                  onClick={() => {
                    setDesktopLabSuiteOpen(false);
                    onOpenBioDex();
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                    isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen size={14} className="text-emerald-400" />
                    Bio-Dex
                  </span>
                  <span className="font-mono text-[10px] text-emerald-400">
                    {bioDexCount}/{bioDexTotal}
                  </span>
                </button>
                <button
                  onClick={() => {
                    setDesktopLabSuiteOpen(false);
                    onOpenDailyChallenge();
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                    isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame size={14} className="text-orange-400" />
                    Daily Crisis
                  </span>
                  {dailyStreak > 0 && (
                    <span className="font-mono text-[10px] text-orange-400">{dailyStreak}d</span>
                  )}
                </button>
                <div className="h-px bg-slate-500/20 my-0.5" />
                <button
                  onClick={() => {
                    setDesktopLabSuiteOpen(false);
                    onOpenTelemetry();
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold ${
                    isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <LineChart size={14} className="text-sky-400" />
                  <span>Telemetry Graph</span>
                </button>
                {onOpenCrispr && (
                  <button
                    onClick={() => {
                      setDesktopLabSuiteOpen(false);
                      onOpenCrispr();
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    <Scissors size={14} className="text-amber-400" />
                    <span>CRISPR Workbench</span>
                  </button>
                )}
                {onOpenProteinFold && (
                  <button
                    onClick={() => {
                      setDesktopLabSuiteOpen(false);
                      onOpenProteinFold();
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    <Box size={14} className="text-cyan-400" />
                    <span>3D Protein Fold</span>
                  </button>
                )}
                {onOpenScenarioStudio && (
                  <button
                    onClick={() => {
                      setDesktopLabSuiteOpen(false);
                      onOpenScenarioStudio();
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    <FlaskConical size={14} className="text-emerald-400" />
                    <span>Scenario Studio</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Full inline buttons on 2xl+ screens */}
          <div className="hidden 2xl:flex items-center gap-1.5">
            <button
              onClick={onOpenTelemetry}
              title="Open Experiment Telemetry & Replay Graph"
              className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
                isDark
                  ? 'bg-slate-900/80 hover:bg-slate-800 border-sky-500/35 text-sky-300'
                  : 'bg-sky-50 hover:bg-sky-100 border-sky-300 text-sky-800'
              }`}
            >
              <LineChart size={13} className="text-sky-400" />
              <span>Telemetry</span>
            </button>

            {onOpenCrispr && (
              <button
                onClick={onOpenCrispr}
                title="Open CRISPR-Cas9 gRNA Workbench"
                className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
                  isDark
                    ? 'bg-slate-900/80 hover:bg-slate-800 border-amber-500/35 text-amber-300'
                    : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
                }`}
              >
                <Scissors size={13} className="text-amber-400" />
                <span>CRISPR</span>
              </button>
            )}

            {onOpenProteinFold && (
              <button
                onClick={onOpenProteinFold}
                title="Open 3D Protein Folding Studio"
                className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
                  isDark
                    ? 'bg-slate-900/80 hover:bg-slate-800 border-cyan-500/35 text-cyan-300'
                    : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-800'
                }`}
              >
                <Box size={13} className="text-cyan-400" />
                <span>Protein</span>
              </button>
            )}

            {onOpenScenarioStudio && (
              <button
                onClick={onOpenScenarioStudio}
                title="Open Scenario Studio & Lab Report Export"
                className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-xs font-semibold transition-all ${
                  isDark
                    ? 'bg-slate-900/80 hover:bg-slate-800 border-emerald-500/35 text-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                }`}
              >
                <FlaskConical size={13} className="text-emerald-400" />
                <span>Studio</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Overflow Menu Button (< 768px) */}
        <div className="relative md:hidden">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            title="Lab Menu (Zoom, Speed, Modules & Settings)"
            className={`flex items-center justify-center w-7 h-7 rounded-xl border transition-all ${
              mobileMenuOpen
                ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                : isDark
                ? 'bg-slate-900/80 border-slate-700 text-cyan-300'
                : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
          >
            {mobileMenuOpen ? <X size={15} /> : <MoreHorizontal size={15} />}
          </button>

          {mobileMenuOpen && (
            <div
              dir={dir}
              className={`fixed right-2.5 top-14 w-64 max-h-[calc(100dvh-76px)] overflow-y-auto rounded-2xl border p-2.5 shadow-2xl z-50 flex flex-col gap-1.5 ${
                isDark
                  ? 'bg-slate-950/95 border-cyan-500/40 text-slate-100'
                  : 'bg-white/95 border-slate-300 text-slate-900'
              }`}
            >
              {/* Zoom Scale Row */}
              <div className="flex items-center justify-between px-2 py-1 rounded-xl bg-slate-500/10">
                <span className="text-[10px] font-mono font-bold uppercase opacity-75">Zoom</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  {[10, 100, 1000].map((z) => (
                    <button
                      key={z}
                      onClick={() => {
                        onSetZoom(z);
                        audioSynth.playNucleotideClick('A');
                      }}
                      className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                        (z === 10 && zoomScale <= 25) ||
                        (z === 100 && zoomScale > 25 && zoomScale < 300) ||
                        (z === 1000 && zoomScale >= 300)
                          ? 'bg-cyan-500 text-slate-950'
                          : isDark
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {z}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed Row */}
              <div className="flex items-center justify-between px-2 py-1 rounded-xl bg-slate-500/10">
                <span className="text-[10px] font-mono font-bold uppercase opacity-75">Speed</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  {[0.5, 1.0, 2.0].map((s) => {
                    const locked = !FREE_TIER_LIMITS.FREE_SPEEDS.includes(s) && !hasProAccess;
                    return (
                      <button
                        key={s}
                        onClick={() => onSetSpeed(s)}
                        className={`flex items-center gap-0.5 px-2 py-0.5 rounded-lg font-bold transition-all ${
                          speed === s
                            ? 'bg-cyan-500 text-slate-950'
                            : isDark
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {s}×
                        {locked && <Lock size={8} className="text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-slate-500/20 my-0.5" />

              {/* Core Modules */}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenOrganelles?.();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Layers size={14} className="text-amber-400" />
                  Organelles Inspector
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAtlas();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Sparkles size={14} className="text-cyan-400" />
                  Bio Atlas
                </span>
                {!hasProAccess && <Lock size={11} className="text-amber-400" />}
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenMissions();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Target size={14} className="text-indigo-400" />
                  Missions
                </span>
                <span className="font-mono text-[10px] text-indigo-400">{missionProgress}%</span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenBioDex();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <BookOpen size={14} className="text-emerald-400" />
                  Bio-Dex
                </span>
                <span className="font-mono text-[10px] text-emerald-400">
                  {bioDexCount}/{bioDexTotal}
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDailyChallenge();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame size={14} className="text-orange-400" />
                  Daily Crisis
                </span>
                <span className="font-mono text-[10px] text-orange-400">
                  {dailyStreak}d
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTelemetry();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <LineChart size={14} className="text-sky-400" />
                  Telemetry Graph
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCrispr?.();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Scissors size={14} className="text-amber-400" />
                  CRISPR Workbench
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenProteinFold?.();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Box size={14} className="text-cyan-400" />
                  3D Protein Fold
                </span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenScenarioStudio?.();
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <FlaskConical size={14} className="text-emerald-400" />
                  Scenario Studio
                </span>
              </button>

              <div className="h-px bg-slate-500/20 my-0.5" />

              {/* Quick Controls on Mobile */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={() => {
                    onToggleTheme();
                    audioSynth.playNucleotideClick('C');
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                    isDark ? 'border-slate-700 hover:bg-slate-800 text-amber-300' : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {isDark ? <Sun size={13} /> : <Moon size={13} />}
                  <span>{isDark ? 'Light' : 'Dark'}</span>
                </button>
                <button
                  onClick={onToggleMute}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {isMuted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-cyan-400" />}
                  <span>{isMuted ? 'Muted' : 'Audio'}</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onReset();
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                    isDark ? 'border-slate-700 hover:bg-slate-800 text-rose-300' : 'border-slate-200 hover:bg-slate-100 text-rose-600'
                  }`}
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </button>
              </div>

              {/* Mobile Language, 3D Quality & Guide Row */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={cycleLanguage}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                    isDark ? 'border-slate-700 hover:bg-slate-800 text-cyan-300' : 'border-slate-200 hover:bg-slate-100 text-cyan-800'
                  }`}
                >
                  <Globe size={12} />
                  <span>{t.nativeLabel}</span>
                </button>
                {onToggleQuality && (
                  <button
                    onClick={onToggleQuality}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                      qualityMode === 'eco'
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-emerald-400 bg-emerald-50 text-emerald-800'
                        : isDark
                        ? 'border-slate-700 hover:bg-slate-800 text-amber-300'
                        : 'border-slate-200 hover:bg-slate-100 text-amber-800'
                    }`}
                  >
                    <Cpu size={12} />
                    <span>{qualityMode === 'eco' ? t.nav.eco : t.nav.high}</span>
                  </button>
                )}
                {onOpenGuide && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenGuide();
                    }}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold border ${
                      isDark ? 'border-slate-700 hover:bg-slate-800 text-sky-300' : 'border-slate-200 hover:bg-slate-100 text-sky-800'
                    }`}
                  >
                    <HelpCircle size={12} />
                    <span>{t.nav.guide}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Language, Quality, Guide, Pro Badge, Theme Toggle (md+), Audio (md+), Speed (md+), Pause, Reset (md+) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Language Selector (EN / AR / HI) */}
        <button
          onClick={cycleLanguage}
          title={`Language: ${t.name} (Click to switch EN / AR / HI)`}
          className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-all shrink-0 ${
            isDark
              ? 'bg-slate-900/80 border-slate-700 text-cyan-300 hover:bg-slate-800'
              : 'bg-slate-100 border-slate-300 text-cyan-800 hover:bg-slate-200'
          }`}
        >
          <Globe size={12} />
          <span>{t.nativeLabel}</span>
        </button>

        {/* 3D Quality Toggle (Eco / High) */}
        {onToggleQuality && (
          <button
            onClick={onToggleQuality}
            title={`3D Graphics Quality: ${qualityMode === 'eco' ? 'Eco (Battery & Mobile)' : 'High (Full Transmission)'}`}
            className={`hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-all shrink-0 ${
              qualityMode === 'eco'
                ? isDark
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-400 text-emerald-800'
                : isDark
                ? 'bg-slate-900/80 border-slate-700 text-amber-300 hover:bg-slate-800'
                : 'bg-slate-100 border-slate-300 text-amber-800 hover:bg-slate-200'
            }`}
          >
            <Cpu size={12} />
            <span>{qualityMode === 'eco' ? t.nav.eco : t.nav.high}</span>
          </button>
        )}

        {/* Quick Guide (?) Button */}
        {onOpenGuide && (
          <button
            onClick={onOpenGuide}
            title={t.nav.guide}
            aria-label={t.nav.guide}
            className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-all shrink-0 ${
              isDark
                ? 'bg-slate-900/80 border-slate-700 text-sky-300 hover:bg-slate-800'
                : 'bg-slate-100 border-slate-300 text-sky-800 hover:bg-slate-200'
            }`}
          >
            <HelpCircle size={12} />
            <span className="hidden xl:inline">{t.nav.guide}</span>
          </button>
        )}

        {/* BioCraft Pro Upgrade / Status Button */}
        <button
          onClick={() => openPaywall()}
          title={isSubscribed ? 'BioCraft Pro Active' : 'Upgrade to BioCraft Pro'}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-extrabold transition-all shrink-0 ${
            isSubscribed
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400'
              : trialRemainingSeconds > 0
              ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
              : 'bg-gradient-to-r from-amber-400 to-orange-500 border-amber-300 text-slate-950 shadow-sm hover:brightness-110'
          }`}
        >
          <Crown size={12} />
          <span className="hidden sm:inline">
            {isSubscribed
              ? 'PRO'
              : trialRemainingSeconds > 0
              ? formatTrialTime(trialRemainingSeconds)
              : 'PRO'}
          </span>
        </button>

        {/* Theme Switcher Toggle (Sun / Moon) - md+ (inside mobile menu on <md) */}
        <button
          onClick={() => {
            onToggleTheme();
            audioSynth.playNucleotideClick('C');
          }}
          title={isDark ? 'Switch to Light Clinical Theme' : 'Switch to Dark Bioluminescent Theme'}
          className={`hidden md:flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 text-amber-300 hover:text-amber-200'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700 hover:text-slate-900'
          }`}
        >
          {isDark ? <Sun size={14} className="animate-spin-slow" /> : <Moon size={14} />}
        </button>

        {/* Sound Toggle - md+ */}
        <button
          onClick={onToggleMute}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          className={`hidden md:flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300'
          }`}
        >
          {isMuted ? <VolumeX size={14} className="text-rose-400" /> : <Volume2 size={14} className="text-cyan-500" />}
        </button>

        {/* Play/Pause */}
        <button
          onClick={onTogglePause}
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
          className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg border transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 text-slate-200'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
          }`}
        >
          {isPaused ? <Play size={13} className="text-emerald-400 fill-emerald-400" /> : <Pause size={13} />}
        </button>

        {/* Speed */}
        <div className={`hidden sm:flex items-center rounded-lg border p-0.5 text-[10px] font-mono ${
          isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-100 border-slate-300'
        }`}>
          {[0.5, 1.0, 2.0].map((s) => {
            const locked = !FREE_TIER_LIMITS.FREE_SPEEDS.includes(s) && !hasProAccess;
            return (
              <button
                key={s}
                onClick={() => onSetSpeed(s)}
                className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded font-bold transition-all ${
                  speed === s
                    ? 'bg-cyan-500 text-slate-950 font-black'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s}×
                {locked && <Lock size={8} className="text-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Reset - md+ (inside mobile menu on <md) */}
        <button
          onClick={onReset}
          title="Reset Simulation"
          className={`hidden md:flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
            isDark
              ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-rose-400'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700 hover:text-rose-600'
          }`}
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </header>
  );
};
