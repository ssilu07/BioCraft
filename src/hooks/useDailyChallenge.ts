/**
 * useDailyChallenge.ts
 * Manages Daily Bio-Crisis scenario state, live grading metrics, and completion persistence.
 */

import { useCallback, useRef, useState } from 'react';
import { fireCelebrationConfetti } from '../utils/celebration';
import {
  ActiveChallengeMetrics,
  DailyProgressStore,
  calculateChallengeScore,
  getDailyScenario,
  loadDailyProgress,
  recordDailyCompletion,
} from '../engine/DailyChallengeEngine';
import { MetabolicState } from '../engine/MetabolicSimulator';
import type { DailyChallengeResultSummary } from '../components/DailyChallengeModal';
import { audioSynth } from '../engine/OrganicAudioSynth';

export interface DailyHudState {
  elapsedSec: number;
  pipettesUsed: number;
  liveScore: number;
}

export function useDailyChallenge() {
  const [isDailyModalOpen, setIsDailyModalOpen] = useState<boolean>(false);
  const [dailyScenario] = useState(() => getDailyScenario());
  const [dailyProgress, setDailyProgress] = useState<DailyProgressStore>(() =>
    loadDailyProgress()
  );
  const [isDailyActive, setIsDailyActive] = useState<boolean>(false);
  const [dailyResult, setDailyResult] = useState<DailyChallengeResultSummary | null>(null);
  const dailyMetricsRef = useRef<ActiveChallengeMetrics>({
    elapsedSec: 0,
    atpSum: 0,
    atpSamples: 0,
    pipetteActionsUsed: 0,
    acidosisSeconds: 0,
    hypoxiaSeconds: 0,
  });
  const [dailyHud, setDailyHud] = useState<DailyHudState>({
    elapsedSec: 0,
    pipettesUsed: 0,
    liveScore: 0,
  });

  const resetChallengeMetrics = useCallback(() => {
    dailyMetricsRef.current = {
      elapsedSec: 0,
      atpSum: 0,
      atpSamples: 0,
      pipetteActionsUsed: 0,
      acidosisSeconds: 0,
      hypoxiaSeconds: 0,
    };
    setDailyHud({ elapsedSec: 0, pipettesUsed: 0, liveScore: 0 });
    setDailyResult(null);
    setIsDailyActive(true);
  }, []);

  const trackPipetteAction = useCallback(() => {
    if (isDailyActive) {
      dailyMetricsRef.current.pipetteActionsUsed += 1;
    }
  }, [isDailyActive]);

  const evaluateDailyStep = useCallback(
    (curMetabolic: MetabolicState, stepSec: number, cellDead: boolean) => {
      if (!isDailyActive) return;

      const m = dailyMetricsRef.current;
      m.elapsedSec += stepSec;
      m.atpSum += curMetabolic.atp;
      m.atpSamples += 1;
      if (curMetabolic.intracellularPh < 7.12) m.acidosisSeconds += stepSec;
      if (curMetabolic.oxygen < 20) m.hypoxiaSeconds += stepSec;

      const liveEval = calculateChallengeScore(dailyScenario, m, !cellDead);
      setDailyHud({
        elapsedSec: m.elapsedSec,
        pipettesUsed: m.pipetteActionsUsed,
        liveScore: liveEval.score,
      });

      if (cellDead || m.elapsedSec >= dailyScenario.targetDurationSec) {
        const didSurvive = !cellDead;
        const finalEval = calculateChallengeScore(dailyScenario, m, didSurvive);
        setIsDailyActive(false);
        setDailyResult({
          score: finalEval.score,
          rank: finalEval.rank,
          avgAtp: finalEval.avgAtp,
          elapsedSec: m.elapsedSec,
          pipetteActionsUsed: m.pipetteActionsUsed,
          didSurvive,
        });
        if (didSurvive) {
          const updatedStore = recordDailyCompletion(
            dailyScenario,
            finalEval.score,
            finalEval.rank
          );
          setDailyProgress(updatedStore);
          audioSynth.playMitosisCelebration();
          fireCelebrationConfetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
        }
        setIsDailyModalOpen(true);
      }
    },
    [isDailyActive, dailyScenario]
  );

  return {
    isDailyModalOpen,
    setIsDailyModalOpen,
    dailyScenario,
    dailyProgress,
    isDailyActive,
    setIsDailyActive,
    dailyResult,
    dailyHud,
    resetChallengeMetrics,
    trackPipetteAction,
    evaluateDailyStep,
  };
}
