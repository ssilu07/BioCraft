/**
 * LabReportService.ts
 * Custom Scenario Serialization (BC1- Lab Codes), Difficulty Estimation,
 * Custom Mission Objective Evaluation, and Printable / JSON Lab Report Export.
 */

import { MetabolicState } from '../engine/MetabolicSimulator';
import { ImmuneState, TissueState } from '../engine/ImmuneSystemEngine';

export type CustomSimulationMode = 'sandbox' | 'dna_lab' | 'immune_defense' | 'tissue_swarm';
export type CustomObjectiveType = 'survive_atp' | 'clear_virions' | 'tissue_integrity';

export interface CustomScenarioConfig {
  title: string;
  glucose: number;
  oxygen: number;
  temperature: number;
  osmolarity: number;
  virionCount: number;
  simulationMode: CustomSimulationMode;
  objectiveType: CustomObjectiveType;
  targetDurationSec: number;
  targetAtp: number;
  geneId: string;
}

export const DEFAULT_CUSTOM_SCENARIO: CustomScenarioConfig = {
  title: 'Custom BioCraft Experiment',
  glucose: 75,
  oxygen: 85,
  temperature: 37,
  osmolarity: 300,
  virionCount: 8,
  simulationMode: 'sandbox',
  objectiveType: 'survive_atp',
  targetDurationSec: 45,
  targetAtp: 85,
  geneId: 'gfp'
};

export type ScenarioDifficulty = 'Routine' | 'Biohazard' | 'Extremophile';

export function estimateScenarioDifficulty(config: CustomScenarioConfig): ScenarioDifficulty {
  let stressScore = 0;
  if (config.temperature > 50 || config.temperature < 25) stressScore += 2;
  if (config.osmolarity < 220 || config.osmolarity > 380) stressScore += 2;
  if (config.glucose < 30 || config.oxygen < 35) stressScore += 1;
  if (config.virionCount >= 18) stressScore += 2;
  else if (config.virionCount >= 8) stressScore += 1;

  if (stressScore >= 4) return 'Extremophile';
  if (stressScore >= 2) return 'Biohazard';
  return 'Routine';
}

export function encodeLabCode(config: CustomScenarioConfig): string {
  const json = JSON.stringify(config);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64Url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `BC1-${base64Url}`;
}

export function decodeLabCode(rawCode: string): CustomScenarioConfig | null {
  try {
    const trimmed = rawCode.trim();
    if (!trimmed.startsWith('BC1-')) return null;
    const b64 = trimmed.slice(4).replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const binary = atob(b64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<CustomScenarioConfig>;
    if (!parsed || typeof parsed.title !== 'string') return null;

    return {
      ...DEFAULT_CUSTOM_SCENARIO,
      ...parsed,
      glucose: Number(parsed.glucose ?? DEFAULT_CUSTOM_SCENARIO.glucose),
      oxygen: Number(parsed.oxygen ?? DEFAULT_CUSTOM_SCENARIO.oxygen),
      temperature: Number(parsed.temperature ?? DEFAULT_CUSTOM_SCENARIO.temperature),
      osmolarity: Number(parsed.osmolarity ?? DEFAULT_CUSTOM_SCENARIO.osmolarity),
      virionCount: Number(parsed.virionCount ?? DEFAULT_CUSTOM_SCENARIO.virionCount),
      targetDurationSec: Number(parsed.targetDurationSec ?? DEFAULT_CUSTOM_SCENARIO.targetDurationSec),
      targetAtp: Number(parsed.targetAtp ?? DEFAULT_CUSTOM_SCENARIO.targetAtp)
    };
  } catch {
    return null;
  }
}

export function evaluateCustomObjective(
  config: CustomScenarioConfig,
  metabolic: MetabolicState,
  immune: ImmuneState,
  tissue: TissueState,
  elapsedSec: number
): { isCompleted: boolean; progressPercent: number; statusMessage: string } {
  const timeRatio = Math.min(1, elapsedSec / Math.max(5, config.targetDurationSec));

  if (config.objectiveType === 'clear_virions') {
    const remaining = immune.virionsExtracellular.length;
    const cleared = remaining === 0 && immune.viralLoadInternal < 2;
    const progress = cleared
      ? Math.round(timeRatio * 100)
      : Math.max(10, Math.round((1 - Math.min(1, remaining / Math.max(1, config.virionCount))) * 75));
    const isCompleted = cleared && elapsedSec >= 10;
    return {
      isCompleted,
      progressPercent: isCompleted ? 100 : Math.min(99, progress),
      statusMessage: isCompleted
        ? `Pathogens Cleared (${elapsedSec.toFixed(0)}s)`
        : `Clear all virions (${remaining} remaining)`
    };
  }

  if (config.objectiveType === 'tissue_integrity') {
    const healthyEnough = tissue.tissueIntegrity >= 70;
    const progress = healthyEnough ? Math.round(timeRatio * 100) : Math.round((tissue.tissueIntegrity / 70) * 50);
    const isCompleted = healthyEnough && elapsedSec >= config.targetDurationSec;
    return {
      isCompleted,
      progressPercent: isCompleted ? 100 : Math.min(99, progress),
      statusMessage: isCompleted
        ? `Tissue Integrity Maintained (${tissue.tissueIntegrity}%)`
        : `Keep Tissue Integrity ≥ 70% (${Math.max(0, config.targetDurationSec - elapsedSec).toFixed(0)}s left)`
    };
  }

  // Default: survive_atp
  const atpOk = metabolic.atp >= config.targetAtp;
  const viralOk = immune.viralLoadInternal === 0 && immune.virionsExtracellular.length === 0;
  const progress = Math.round(((atpOk ? 0.5 : (metabolic.atp / Math.max(1, config.targetAtp)) * 0.4) + timeRatio * 0.5) * 100);
  const isCompleted = atpOk && elapsedSec >= config.targetDurationSec;

  return {
    isCompleted,
    progressPercent: isCompleted ? 100 : Math.min(99, progress),
    statusMessage: isCompleted
      ? `Objective Complete! ATP ${Math.round(metabolic.atp)}/${config.targetAtp}`
      : `Survive ${Math.max(0, config.targetDurationSec - elapsedSec).toFixed(0)}s with ATP ≥ ${config.targetAtp}${viralOk ? '' : ' & clear viruses'}`
  };
}

export interface ExperimentReportData {
  experimentTitle: string;
  timestamp: string;
  labCode: string;
  initialVitals: {
    glucose: number;
    oxygen: number;
    temperature: number;
    osmolarity: number;
  };
  finalVitals: {
    atp: number;
    glucose: number;
    oxygen: number;
    temperature: number;
    osmolarity: number;
    ph: number;
    viralLoad: number;
  };
  genetics: {
    activeGeneId: string;
    mRnaSequence: string;
    polypeptideChain: string;
    foldingStability: number;
    foldingStatus: string;
  };
  traitsUnlocked: string[];
  bioPilotSummary: string;
}

export function buildExperimentReport(params: {
  title: string;
  scenario: CustomScenarioConfig;
  metabolic: MetabolicState;
  immune: ImmuneState;
  activeGeneId: string;
  mRnaSequence: string;
  polypeptideChain: string;
  foldingStability: number;
  foldingStatus: string;
  traitsUnlocked: string[];
  bioPilotSummary: string;
}): ExperimentReportData {
  return {
    experimentTitle: params.title,
    timestamp: new Date().toLocaleString(),
    labCode: encodeLabCode(params.scenario),
    initialVitals: {
      glucose: params.scenario.glucose,
      oxygen: params.scenario.oxygen,
      temperature: params.scenario.temperature,
      osmolarity: params.scenario.osmolarity
    },
    finalVitals: {
      atp: Math.round(params.metabolic.atp),
      glucose: Math.round(params.metabolic.glucose),
      oxygen: Math.round(params.metabolic.oxygen),
      temperature: Number(params.metabolic.temperature.toFixed(1)),
      osmolarity: Math.round(params.metabolic.osmoticPressure),
      ph: Number(params.metabolic.intracellularPh.toFixed(2)),
      viralLoad: Math.round(params.immune.viralLoadInternal)
    },
    genetics: {
      activeGeneId: params.activeGeneId.toUpperCase(),
      mRnaSequence: params.mRnaSequence,
      polypeptideChain: params.polypeptideChain || 'N/A',
      foldingStability: params.foldingStability,
      foldingStatus: params.foldingStatus
    },
    traitsUnlocked: params.traitsUnlocked,
    bioPilotSummary: params.bioPilotSummary
  };
}

export function downloadReportJson(report: ExperimentReportData): void {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `biocraft-report-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
