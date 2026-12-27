/**
 * MissionModal.tsx
 * Gamified Challenges & Interactive Mission Selector Modal:
 * - 5 Fully Playable Biological Missions
 * - Real-time Objective Evaluation & Feedback
 * - Mitotic Cell Division Victory Animation
 * - Confetti Celebration & Sound Fanfare
 */

import React, { useEffect } from 'react';
import { MISSIONS } from '../engine/GameMissions';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { Target, CheckCircle2, AlertCircle, X, ChevronRight, Award, Sparkles, Lock } from 'lucide-react';
import { useSubscription } from '../context/SubscriptionContext';
import { FREE_TIER_LIMITS } from '../config/monetizationConfig';
import { useLanguage } from '../context/LanguageContext';

interface MissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMissionId: number;
  onSelectMission: (missionId: number) => void;
  isMissionCompleted: boolean;
  missionProgressPercent: number;
  missionStatusMessage: string;
  theme: 'dark' | 'light';
}

export const MissionModal: React.FC<MissionModalProps> = ({
  isOpen,
  onClose,
  activeMissionId,
  onSelectMission,
  isMissionCompleted,
  missionProgressPercent,
  missionStatusMessage,
  theme
}) => {
  const isDark = theme === 'dark';
  const { hasProAccess } = useSubscription();
  const { t, dir } = useLanguage();
  // Play subtle completion chime only when modal is open and mission is completed
  useEffect(() => {
    if (isOpen && isMissionCompleted) {
      audioSynth.playMitosisCelebration();
    }
  }, [isOpen, isMissionCompleted]);

  if (!isOpen) return null;

  const currentMission = MISSIONS.find(m => m.id === activeMissionId) || MISSIONS[0];
  const localizedMission = t.missions.items[currentMission.id];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-2xl overflow-y-auto rounded-3xl border p-4 sm:p-6 flex flex-col gap-3.5 shadow-2xl transition-all ${
          isDark
            ? 'bg-slate-950/95 border-cyan-500/30 text-slate-100 shadow-[0_0_50px_rgba(6,182,212,0.25)]'
            : 'bg-white/95 border-slate-300 text-slate-900 shadow-xl'
        }`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close Missions Modal"
          className={`absolute top-4 end-4 p-1.5 rounded-xl border transition-all ${
            isDark
              ? 'bg-slate-900/60 hover:bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-600 hover:text-slate-900'
          }`}
        >
          <X size={16} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg">
            <Target size={24} />
          </div>
          <div>
            <h2 id="mission-modal-title" className="text-lg font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-100 to-lime-300 font-sans">
              {t.missions.modalTitle}
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              {t.missions.modalSubtitle}
            </p>
          </div>
        </div>

        {/* Victory Celebration Card (If Active Mission is Completed) */}
        {isMissionCompleted && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900/90 to-cyan-950/90 border border-emerald-400/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 shrink-0">
                <Award size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black text-emerald-300 flex items-center gap-1.5 leading-snug">
                  <Sparkles size={13} className="text-amber-400 shrink-0" />
                  <span>MISSION ACCOMPLISHED</span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono leading-snug">
                  Cell successfully duplicated into 2 healthy daughter cells.
                </div>
              </div>
            </div>

            {activeMissionId < 5 && (
              <button
                onClick={() => onSelectMission(activeMissionId + 1)}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-md shrink-0"
              >
                <span>Next Mission</span>
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        )}

        {/* Mission Level Selector Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:gap-2">
          {MISSIONS.map(mission => {
            const isSelected = mission.id === activeMissionId;
            const isLocked = !FREE_TIER_LIMITS.FREE_MISSION_IDS.includes(mission.id) && !hasProAccess;
            return (
              <button
                key={mission.id}
                onClick={() => onSelectMission(mission.id)}
                className={`relative flex flex-col items-center justify-center min-w-[74px] sm:min-w-0 px-2 py-2 rounded-xl border text-center transition-all shrink-0 ${
                  isSelected
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : isLocked
                    ? 'bg-slate-900/35 border-amber-500/25 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                {isLocked && (
                  <Lock size={10} className="absolute top-1.5 right-1.5 text-amber-400" />
                )}
                <span className="text-[10px] font-mono font-bold text-slate-400">LVL {mission.id}</span>
                <span className="text-[11px] font-bold truncate max-w-full">
                  {mission.title.replace(/^The\s+/i, '').split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Mission Details Body */}
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider font-bold">
                Level {currentMission.id} Mission
              </span>
              <h3 className="text-base font-bold text-white">
                {localizedMission?.title ?? currentMission.title}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                {currentMission.subtitle}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase bg-slate-800 border border-slate-700 text-slate-300">
              Mode: {currentMission.recommendedMode.replace('_', ' ')}
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {localizedMission?.description ?? currentMission.description}
          </p>

          {/* Objective Box */}
          <div className="p-3 rounded-xl bg-slate-900/80 border border-cyan-500/20">
            <div className="text-[10px] font-mono text-slate-400 uppercase font-semibold mb-1">
              Target Directive:
            </div>
            <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
              <ChevronRight size={14} className="text-cyan-400 shrink-0" />
              <span>{currentMission.targetObjective}</span>
            </div>
          </div>

          {/* Real-time Progress Bar & Status */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">Objective Progress:</span>
              <span className="font-bold text-cyan-400">{missionProgressPercent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${missionProgressPercent}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-slate-300 flex items-center gap-1.5 pt-1">
              {isMissionCompleted ? (
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle size={13} className="text-amber-400 shrink-0" />
              )}
              <span className="truncate">{missionStatusMessage}</span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-800/80">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs transition-all shadow-lg"
          >
            Start Scenario & Close
          </button>
        </div>
      </div>
    </div>
  );
};
