/**
 * hudHelpers.ts
 * Pure, deterministic helpers for BioCraft's game HUD:
 * - Smart contextual pipette hint computation (zero-reading UX)
 * - Throttled React state sync scheduler for the 60 FPS simulation loop
 * - Single-slot unified objective priority resolution
 * - Color-coded mini vital status tones
 */

import type { MetabolicState } from '../engine/MetabolicSimulator';
import type { ImmuneState } from '../engine/ImmuneSystemEngine';

export type VitalTone = 'optimal' | 'warning' | 'critical';

export type PrimaryObjectiveKind = 'daily' | 'custom' | 'tissue' | 'mission' | 'none';

export type HintKey = 'lowGlucose' | 'lowOxygen' | 'highToxin' | 'lowPh' | 'viralAlert';

export interface PipetteHints {
  lowGlucose: boolean;
  lowOxygen: boolean;
  highToxin: boolean;
  lowPh: boolean;
  viralAlert: boolean;
  hasAnyAlert: boolean;
  alertCount: number;
  primaryHintKey: HintKey | null;
}

export interface VitalTones {
  atpTone: VitalTone;
  healthTone: VitalTone;
  o2PhTone: VitalTone;
  healthStatusKey: 'optimal' | 'warning' | 'critical';
}

export interface ObjectiveContextInput {
  isDailyActive: boolean;
  hasCustomScenario: boolean;
  activeMode: string;
  hasActiveMission: boolean;
  isMissionModeActive?: boolean;
}

export const STATE_SYNC_INTERVAL_MS = 150; // ~6.6 Hz React HUD sync (3D stays 60 FPS)

/**
 * Evaluates live cell telemetry to determine which pipette tools should gently glow.
 */
export function computePipetteHints(
  metabolic: Pick<MetabolicState, 'glucose' | 'oxygen' | 'intracellularPh' | 'osmoticPressure' | 'temperature'>,
  immune: Pick<ImmuneState, 'viralLoadInternal' | 'lysisThreshold' | 'virionsExtracellular' | 'isHostHijacked'>
): PipetteHints {
  const lowGlucose = metabolic.glucose < 40;
  const lowOxygen = metabolic.oxygen < 45;
  const lowPh = metabolic.intracellularPh < 7.25;
  const viralAlert =
    immune.isHostHijacked ||
    immune.viralLoadInternal >= immune.lysisThreshold * 0.35 ||
    immune.virionsExtracellular.length >= 6;
  // High toxin manifests as rapid acidosis or hyperthermia stress in metabolic state
  const highToxin = metabolic.intracellularPh < 7.12 || metabolic.temperature > 42;

  const flags: Array<[HintKey, boolean]> = [
    ['viralAlert', viralAlert],
    ['highToxin', highToxin],
    ['lowOxygen', lowOxygen],
    ['lowPh', lowPh],
    ['lowGlucose', lowGlucose],
  ];

  const activeFlags = flags.filter(([, active]) => active);

  return {
    lowGlucose,
    lowOxygen,
    highToxin,
    lowPh,
    viralAlert,
    hasAnyAlert: activeFlags.length > 0,
    alertCount: activeFlags.length,
    primaryHintKey: activeFlags.length > 0 ? activeFlags[0][0] : null,
  };
}

/**
 * Determines whether the simulation loop should push a React state snapshot this frame.
 * Always returns true when forceImmediate is set (e.g. immediately after a user pipette click).
 */
export function shouldSyncState(
  lastSyncMs: number,
  nowMs: number,
  intervalMs: number = STATE_SYNC_INTERVAL_MS,
  forceImmediate: boolean = false
): boolean {
  if (forceImmediate) return true;
  if (nowMs < lastSyncMs) return true; // Clock reset / resume safety
  return nowMs - lastSyncMs >= intervalMs;
}

/**
 * Resolves the SINGLE primary active context for the unified objective slot beneath the top bar.
 * Priority: Daily Crisis > Custom Scenario > Tissue Swarm > Active Mission > None.
 */
export function getPrimaryObjectiveContext(input: ObjectiveContextInput): PrimaryObjectiveKind {
  if (input.isDailyActive) return 'daily';
  if (input.hasCustomScenario) return 'custom';
  if (input.activeMode === 'tissue_swarm') return 'tissue';
  if (input.hasActiveMission && input.isMissionModeActive !== false) return 'mission';
  return 'none';
}

/**
 * Formats a localized Cause -> Effect toast message for a DNA/mRNA codon edit.
 */
export function formatCodonFeedbackMessage(
  template: string,
  oldCodon: string,
  newCodon: string,
  oldAa: string,
  newAa: string,
  stability: number
): string {
  return template
    .replace('{old}', oldCodon)
    .replace('{new}', newCodon)
    .replace('{aa1}', oldAa)
    .replace('{aa2}', newAa)
    .replace('{stab}', String(Math.round(stability)));
}

/**
 * Returns whether mission evaluation/completion ticks should run.
 * Prevents Mission 1 from silently auto-completing while idling in Free Sandbox or Hub.
 */
export function shouldEvaluateMission(
  isMissionModeActive: boolean,
  isHubOpen: boolean,
  isMissionCompleted: boolean
): boolean {
  return isMissionModeActive && !isHubOpen && !isMissionCompleted;
}

/**
 * Computes color-coded tones for the 3 always-visible TopControlBar mini vitals pills.
 */
export function computeVitalTones(
  metabolic: Pick<MetabolicState, 'atp' | 'oxygen' | 'intracellularPh' | 'osmoticPressure' | 'temperature'>,
  immune: Pick<ImmuneState, 'viralLoadInternal' | 'lysisThreshold' | 'isHostHijacked'>,
  isBurst: boolean,
  isApoptotic: boolean
): VitalTones {
  let atpTone: VitalTone = 'optimal';
  if (metabolic.atp < 25) atpTone = 'critical';
  else if (metabolic.atp < 55) atpTone = 'warning';

  let o2PhTone: VitalTone = 'optimal';
  if (metabolic.oxygen < 25 || metabolic.intracellularPh < 7.12) {
    o2PhTone = 'critical';
  } else if (metabolic.oxygen < 50 || metabolic.intracellularPh < 7.25) {
    o2PhTone = 'warning';
  }

  let healthTone: VitalTone = 'optimal';
  if (
    isBurst ||
    isApoptotic ||
    metabolic.osmoticPressure < 210 ||
    metabolic.temperature > 44 ||
    metabolic.intracellularPh < 7.1 ||
    immune.isHostHijacked ||
    immune.viralLoadInternal >= immune.lysisThreshold * 0.75
  ) {
    healthTone = 'critical';
  } else if (
    metabolic.osmoticPressure > 380 ||
    metabolic.temperature > 40 ||
    metabolic.intracellularPh < 7.25 ||
    metabolic.atp < 55 ||
    metabolic.oxygen < 50 ||
    immune.viralLoadInternal >= immune.lysisThreshold * 0.35
  ) {
    healthTone = 'warning';
  }

  return {
    atpTone,
    healthTone,
    o2PhTone,
    healthStatusKey: healthTone,
  };
}

/**
 * Clamps frame delta time safely so tab switches / resume never produce physics spikes.
 */
export function clampFrameDt(rawSeconds: number, maxDt: number = 0.033): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds < 0) return 0;
  return Math.min(maxDt, rawSeconds);
}
