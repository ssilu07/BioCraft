/**
 * DailyChallengeModal.tsx
 * Daily "Bio-Crisis" Challenge Briefing, Live Results & Streak Modal:
 * - Date-seeded deterministic daily scenario
 * - Streak, Best Streak & Today's Best Rank display
 * - Efficiency Score (0-1000) & Rank (S/A/B/C) breakdown
 * - 1-Click "Share Daily Result" Wordle-style bio-summary
 */

import React, { useState } from 'react';
import {
  DailyScenario,
  DailyProgressStore,
  ChallengeRank,
  formatDailyShareText
} from '../engine/DailyChallengeEngine';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  Flame,
  Trophy,
  Play,
  Share2,
  Check,
  Clock,
  Syringe,
  AlertTriangle,
  Calendar
} from 'lucide-react';

export interface DailyChallengeResultSummary {
  score: number;
  rank: ChallengeRank;
  avgAtp: number;
  elapsedSec: number;
  pipetteActionsUsed: number;
  didSurvive: boolean;
}

interface DailyChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  scenario: DailyScenario;
  progress: DailyProgressStore;
  lastResult: DailyChallengeResultSummary | null;
  isChallengeActive: boolean;
  onStartChallenge: () => void;
  theme: 'dark' | 'light';
}

const RANK_COLORS: Record<ChallengeRank, string> = {
  S: 'from-amber-400 via-yellow-300 to-orange-500 text-slate-950',
  A: 'from-emerald-400 to-cyan-500 text-slate-950',
  B: 'from-sky-400 to-indigo-500 text-white',
  C: 'from-slate-500 to-slate-600 text-white',
};

export const DailyChallengeModal: React.FC<DailyChallengeModalProps> = ({
  isOpen,
  onClose,
  scenario,
  progress,
  lastResult,
  isChallengeActive,
  onStartChallenge,
  theme
}) => {
  const [copied, setCopied] = useState(false);
  const { t, dir } = useLanguage();
  const isDark = theme === 'dark';

  if (!isOpen) return null;

  const handleShare = async () => {
    const rank = lastResult?.rank || progress.todayBestRank || 'B';
    const score = lastResult?.score ?? progress.todayBestScore ?? 0;
    const text = formatDailyShareText(scenario.dateKey, rank, score, progress.currentStreak);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard fallback
    }

    audioSynth.playAtpChime(1.2);
    setCopied(true);
    setTimeout(() => setCopied(false), 2600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-fade-in"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-2xl flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-950/95 border-amber-500/40 text-slate-100'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-amber-50/70'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
                isDark
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-400'
                  : 'bg-amber-100 border-amber-400 text-amber-700'
              }`}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="daily-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                  {t.daily.title}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-cyan-300'
                      : 'bg-white border-slate-300 text-cyan-800'
                  }`}
                >
                  <Calendar size={10} />
                  {scenario.dateKey}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {t.daily.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t.daily.closeLabel}
            className={`p-2 rounded-xl border transition-all ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white'
                : 'border-slate-300 hover:bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Streak & Best Stats */}
          <div className="grid grid-cols-3 gap-2 items-stretch">
            <div
              className={`p-2.5 sm:p-3 rounded-2xl border text-center flex flex-col items-center justify-between h-full ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-[10px] sm:text-xs font-semibold text-orange-400 min-h-[1.75rem] leading-tight">
                <Flame size={13} className="shrink-0" />
                <span>{t.daily.streak}</span>
              </div>
              <div className="text-lg sm:text-xl font-black font-mono mt-0.5">
                {progress.currentStreak}d
              </div>
            </div>

            <div
              className={`p-2.5 sm:p-3 rounded-2xl border text-center flex flex-col items-center justify-between h-full ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-[10px] sm:text-xs font-semibold text-amber-400 min-h-[1.75rem] leading-tight">
                <Trophy size={13} className="shrink-0" />
                <span>{t.daily.bestStreak}</span>
              </div>
              <div className="text-lg sm:text-xl font-black font-mono mt-0.5">
                {progress.bestStreak}d
              </div>
            </div>

            <div
              className={`p-2.5 sm:p-3 rounded-2xl border text-center flex flex-col items-center justify-between h-full ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-center text-[10px] sm:text-xs font-semibold text-cyan-400 min-h-[1.75rem] leading-tight">
                Today&apos;s Best
              </div>
              <div className="text-lg sm:text-xl font-black font-mono mt-0.5">
                {progress.todayBestRank ? (
                  <span>
                    {progress.todayBestRank}{' '}
                    <span className="text-[11px] sm:text-xs font-normal text-slate-400">
                      ({progress.todayBestScore})
                    </span>
                  </span>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>

          {/* Result Card if just completed */}
          {lastResult && (
            <div
              className={`p-4 rounded-2xl border ${
                lastResult.didSurvive
                  ? isDark
                    ? 'bg-emerald-950/35 border-emerald-500/40'
                    : 'bg-emerald-50 border-emerald-300'
                  : isDark
                  ? 'bg-rose-950/35 border-rose-500/40'
                  : 'bg-rose-50 border-rose-300'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    {lastResult.didSurvive ? 'Crisis Stabilized' : 'Cellular Collapse'}
                  </span>
                  <h3 className="text-lg font-extrabold">
                    Efficiency Score: {lastResult.score} / 1000
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Survived {lastResult.elapsedSec.toFixed(1)}s · Avg ATP{' '}
                    {lastResult.avgAtp.toFixed(0)} · Pipettes {lastResult.pipetteActionsUsed}/
                    {scenario.pipettePar} par
                  </p>
                </div>

                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${
                    RANK_COLORS[lastResult.rank]
                  } flex items-center justify-center text-2xl font-black shadow-lg shrink-0`}
                >
                  {lastResult.rank}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all"
                >
                  {copied ? <Check size={14} /> : <Share2 size={14} />}
                  {copied ? 'Copied Bio-Summary!' : 'Share Daily Result'}
                </button>
              </div>
            </div>
          )}

          {/* Today's Scenario Briefing */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-slate-900/60 border-cyan-500/30' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                Today&apos;s Scenario
              </span>
              <h3 className="text-lg font-extrabold mt-0.5">{scenario.title}</h3>
              <p className="text-xs font-semibold text-cyan-400">{scenario.subtitle}</p>
            </div>

            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {scenario.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
              <div
                className={`p-2 rounded-xl border ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <span className="text-slate-400 block text-[10px]">Target Time</span>
                <span className="font-bold inline-flex items-center gap-1">
                  <Clock size={11} className="text-cyan-400" />
                  {scenario.targetDurationSec}s
                </span>
              </div>
              <div
                className={`p-2 rounded-xl border ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <span className="text-slate-400 block text-[10px]">Pipette Par</span>
                <span className="font-bold inline-flex items-center gap-1">
                  <Syringe size={11} className="text-emerald-400" />
                  ≤ {scenario.pipettePar} actions
                </span>
              </div>
              <div
                className={`p-2 rounded-xl border ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <span className="text-slate-400 block text-[10px]">Initial ATP / O2</span>
                <span className="font-bold">
                  {scenario.initialState.atp} / {scenario.initialState.oxygen}%
                </span>
              </div>
              <div
                className={`p-2 rounded-xl border ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <span className="text-slate-400 block text-[10px]">Osm / Temp</span>
                <span className="font-bold">
                  {scenario.initialState.osmoticPressure}mOsm · {scenario.initialState.temperature}°C
                </span>
              </div>
            </div>
          </div>

          {/* Recent History */}
          {progress.history.length > 0 && (
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                Recent Daily Runs
              </h4>
              <div className="space-y-1.5">
                {progress.history.slice(0, 5).map((h) => (
                  <div
                    key={h.dateKey}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400">{h.dateKey}</span>
                      <span className="font-semibold">{h.scenarioTitle}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono font-bold">
                      <span>{h.score} pts</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] bg-gradient-to-r ${
                          RANK_COLORS[h.rank]
                        }`}
                      >
                        {h.rank}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div
          className={`px-5 py-3.5 border-t flex items-center justify-between gap-3 ${
            isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'
          }`}
        >
          {progress.todayBestRank && !lastResult && (
            <button
              onClick={handleShare}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                isDark
                  ? 'border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/15'
                  : 'border-cyan-600 text-cyan-700 hover:bg-cyan-50'
              }`}
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? 'Copied!' : 'Share Best'}
            </button>
          )}
          <div className="flex-1" />
          <button
            onClick={() => {
              onStartChallenge();
              onClose();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 text-xs sm:text-sm font-black shadow-lg hover:brightness-110 active:scale-95 transition-all"
          >
            <Play size={15} className="fill-slate-950" />
            {isChallengeActive
              ? 'Restart Daily Crisis'
              : progress.todayBestScore !== null
              ? 'Retry Daily Crisis'
              : 'Start Daily Crisis'}
          </button>
        </div>
      </div>
    </div>
  );
};
