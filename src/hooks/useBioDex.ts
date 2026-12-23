/**
 * useBioDex.ts
 * Manages Bio-Dex strain discovery state, persistence, toast notifications, and live timers.
 */

import { useCallback, useRef, useState } from 'react';
import { fireCelebrationConfetti } from '../utils/celebration';
import {
  BioDexEntry,
  evaluateBioDex,
  loadUnlockedBioDex,
  saveUnlockedBioDex,
} from '../engine/BioDexRegistry';
import { MetabolicState } from '../engine/MetabolicSimulator';
import { ImmuneState } from '../engine/ImmuneSystemEngine';
import { audioSynth } from '../engine/OrganicAudioSynth';

export interface BioDexEvaluationSnapshot {
  metabolic: MetabolicState;
  immune: ImmuneState;
  genetics: {
    gfpActive: boolean;
    flagellinActive: boolean;
    isSickleCell: boolean;
    isThermostable: boolean;
  };
  isBurst: boolean;
  isApoptotic: boolean;
  stepSec: number;
}

export function useBioDex() {
  const [isBioDexOpen, setIsBioDexOpen] = useState<boolean>(false);
  const [unlockedBioDex, setUnlockedBioDex] = useState<Record<string, string>>(() =>
    loadUnlockedBioDex()
  );
  const unlockedBioDexRef = useRef<Record<string, string>>(unlockedBioDex);
  const [discoveryToast, setDiscoveryToast] = useState<BioDexEntry | null>(null);
  const optimalHomeostasisSecRef = useRef<number>(0);
  const lowO2SecRef = useRef<number>(0);
  const crisprEditsCountRef = useRef<number>(0);

  const recordCrisprEdit = useCallback(() => {
    crisprEditsCountRef.current += 1;
  }, []);

  const resetTimers = useCallback(() => {
    optimalHomeostasisSecRef.current = 0;
    lowO2SecRef.current = 0;
  }, []);

  const evaluateSnapshot = useCallback((snapshot: BioDexEvaluationSnapshot) => {
    const { metabolic, immune, genetics, isBurst, isApoptotic, stepSec } = snapshot;

    if (
      !isBurst &&
      !isApoptotic &&
      metabolic.atp >= 85 &&
      metabolic.intracellularPh >= 7.25 &&
      metabolic.intracellularPh <= 7.5
    ) {
      optimalHomeostasisSecRef.current += stepSec;
    } else {
      optimalHomeostasisSecRef.current = 0;
    }

    if (!isBurst && !isApoptotic && metabolic.oxygen < 15) {
      lowO2SecRef.current += stepSec;
    } else {
      lowO2SecRef.current = 0;
    }

    const newlyUnlocked = evaluateBioDex(
      {
        metabolic,
        immune,
        genetics,
        isBurst,
        isApoptotic,
        optimalHomeostasisSeconds: optimalHomeostasisSecRef.current,
        lowO2Seconds: lowO2SecRef.current,
        crisprEditsCount: crisprEditsCountRef.current,
      },
      unlockedBioDexRef.current
    );

    if (newlyUnlocked.length > 0) {
      const nowIso = new Date().toISOString();
      const nextMap = { ...unlockedBioDexRef.current };
      for (const entry of newlyUnlocked) {
        nextMap[entry.id] = nowIso;
      }
      unlockedBioDexRef.current = nextMap;
      setUnlockedBioDex(nextMap);
      saveUnlockedBioDex(nextMap);
      setDiscoveryToast(newlyUnlocked[0]);
      audioSynth.playMitosisCelebration();
      fireCelebrationConfetti({ particleCount: 85, spread: 75, origin: { y: 0.7 } });
    }
  }, []);

  return {
    isBioDexOpen,
    setIsBioDexOpen,
    unlockedBioDex,
    discoveryToast,
    setDiscoveryToast,
    recordCrisprEdit,
    resetTimers,
    evaluateSnapshot,
  };
}
