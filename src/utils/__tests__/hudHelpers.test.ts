import { describe, it, expect } from 'vitest';
import {
  computePipetteHints,
  shouldSyncState,
  getPrimaryObjectiveContext,
  computeVitalTones,
  clampFrameDt,
  formatCodonFeedbackMessage,
  shouldEvaluateMission,
  STATE_SYNC_INTERVAL_MS,
} from '../hudHelpers';

describe('hudHelpers', () => {
  const healthyMetabolic = {
    glucose: 90,
    oxygen: 85,
    atp: 95,
    intracellularPh: 7.4,
    osmoticPressure: 290,
    temperature: 37,
  };

  const healthyImmune = {
    viralLoadInternal: 0,
    lysisThreshold: 60,
    virionsExtracellular: [],
    isHostHijacked: false,
  };

  it('returns no pipette hints when the cell is healthy', () => {
    const hints = computePipetteHints(healthyMetabolic, healthyImmune);
    expect(hints.hasAnyAlert).toBe(false);
    expect(hints.alertCount).toBe(0);
    expect(hints.primaryHintKey).toBeNull();
  });

  it('flags low glucose, low oxygen, low pH, high toxin, and viral alerts accurately', () => {
    const hints = computePipetteHints(
      {
        ...healthyMetabolic,
        glucose: 20,
        oxygen: 30,
        intracellularPh: 7.05,
        temperature: 43,
      },
      {
        ...healthyImmune,
        viralLoadInternal: 25,
      }
    );
    expect(hints.lowGlucose).toBe(true);
    expect(hints.lowOxygen).toBe(true);
    expect(hints.lowPh).toBe(true);
    expect(hints.highToxin).toBe(true);
    expect(hints.viralAlert).toBe(true);
    expect(hints.hasAnyAlert).toBe(true);
    expect(hints.alertCount).toBe(5);
    expect(hints.primaryHintKey).toBe('viralAlert');
  });

  it('throttles React state sync to configured interval and bypasses on forceImmediate', () => {
    expect(shouldSyncState(1000, 1050, STATE_SYNC_INTERVAL_MS, false)).toBe(false);
    expect(shouldSyncState(1000, 1150, STATE_SYNC_INTERVAL_MS, false)).toBe(true);
    expect(shouldSyncState(1000, 1010, STATE_SYNC_INTERVAL_MS, true)).toBe(true);
    // Clock reset safety
    expect(shouldSyncState(2000, 500, STATE_SYNC_INTERVAL_MS, false)).toBe(true);
  });

  it('enforces single-slot objective priority: daily > custom > tissue > mission > none', () => {
    expect(
      getPrimaryObjectiveContext({
        isDailyActive: true,
        hasCustomScenario: true,
        activeMode: 'tissue_swarm',
        hasActiveMission: true,
      })
    ).toBe('daily');

    expect(
      getPrimaryObjectiveContext({
        isDailyActive: false,
        hasCustomScenario: true,
        activeMode: 'tissue_swarm',
        hasActiveMission: true,
      })
    ).toBe('custom');

    expect(
      getPrimaryObjectiveContext({
        isDailyActive: false,
        hasCustomScenario: false,
        activeMode: 'tissue_swarm',
        hasActiveMission: true,
      })
    ).toBe('tissue');

    expect(
      getPrimaryObjectiveContext({
        isDailyActive: false,
        hasCustomScenario: false,
        activeMode: 'sandbox',
        hasActiveMission: true,
      })
    ).toBe('mission');

    expect(
      getPrimaryObjectiveContext({
        isDailyActive: false,
        hasCustomScenario: false,
        activeMode: 'sandbox',
        hasActiveMission: false,
      })
    ).toBe('none');
  });

  it('computes vital tones across optimal, warning, and critical states', () => {
    expect(computeVitalTones(healthyMetabolic, healthyImmune, false, false)).toEqual({
      atpTone: 'optimal',
      healthTone: 'optimal',
      o2PhTone: 'optimal',
      healthStatusKey: 'optimal',
    });

    const warn = computeVitalTones(
      { ...healthyMetabolic, atp: 45, oxygen: 42 },
      healthyImmune,
      false,
      false
    );
    expect(warn.atpTone).toBe('warning');
    expect(warn.o2PhTone).toBe('warning');
    expect(warn.healthTone).toBe('warning');

    const crit = computeVitalTones(healthyMetabolic, healthyImmune, true, false);
    expect(crit.healthTone).toBe('critical');
  });

  it('clamps delta time safely to prevent spikes after tab resume', () => {
    expect(clampFrameDt(2.5)).toBe(0.033);
    expect(clampFrameDt(0.016)).toBe(0.016);
    expect(clampFrameDt(-1)).toBe(0);
    expect(clampFrameDt(Number.NaN)).toBe(0);
  });

  it('hides mission strip and blocks mission ticking outside Missions mode', () => {
    expect(
      getPrimaryObjectiveContext({
        isDailyActive: false,
        hasCustomScenario: false,
        activeMode: 'sandbox',
        hasActiveMission: true,
        isMissionModeActive: false,
      })
    ).toBe('none');

    expect(shouldEvaluateMission(false, false, false)).toBe(false);
    expect(shouldEvaluateMission(true, true, false)).toBe(false);
    expect(shouldEvaluateMission(true, false, true)).toBe(false);
    expect(shouldEvaluateMission(true, false, false)).toBe(true);
  });

  it('formats codon mutation Cause -> Effect feedback message accurately', () => {
    const msg = formatCodonFeedbackMessage(
      'Codon {old} → {new}: Amino acid {aa1} → {aa2} (Stability: {stab}%)',
      'GAG',
      'GUG',
      'Glu',
      'Val',
      74.6
    );
    expect(msg).toBe('Codon GAG → GUG: Amino acid Glu → Val (Stability: 75%)');
  });
});
