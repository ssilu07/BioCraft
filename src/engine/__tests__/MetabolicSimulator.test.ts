import { describe, expect, it } from 'vitest';
import { MetabolicSimulator } from '../MetabolicSimulator';

describe('MetabolicSimulator', () => {
  it('initializes with healthy physiological baseline values', () => {
    const sim = new MetabolicSimulator();
    const state = sim.getState();
    expect(state.glucose).toBeCloseTo(95, 1);
    expect(state.oxygen).toBeCloseTo(85, 1);
    expect(state.atp).toBeCloseTo(100, 1);
    expect(state.intracellularPh).toBeCloseTo(7.4, 2);
    expect(state.osmoticPressure).toBeCloseTo(290, 1);
    expect(state.deathMode).toBe('none');
  });

  it('injects glucose, oxygen, and toxins within sane bounds', () => {
    const sim = new MetabolicSimulator();
    sim.injectGlucose(40);
    sim.injectOxygen(30);
    sim.injectToxin(25);
    const state = sim.getState();
    expect(state.glucose).toBeLessThanOrEqual(200);
    expect(state.oxygen).toBeLessThanOrEqual(100);
    expect(state.toxinLevel).toBeCloseTo(25, 1);
  });

  it('produces ATP during aerobic respiration steps', () => {
    const sim = new MetabolicSimulator();
    sim.reset({ glucose: 120, oxygen: 95, atp: 80 });
    const res = sim.update(0.016, 1.0, false, false, 0);
    expect(res.atpProduced).toBeGreaterThan(0);
    expect(sim.getState().atpSynthaseRpm).toBeGreaterThan(0);
  });

  it('accumulates lactic acid and lowers pH under severe hypoxia', () => {
    const sim = new MetabolicSimulator();
    sim.reset({ glucose: 120, oxygen: 5, atp: 60, lacticAcid: 0.5, intracellularPh: 7.4 });
    for (let i = 0; i < 120; i++) {
      sim.update(0.03, 1.0, false, false, 0);
    }
    const state = sim.getState();
    expect(state.lacticAcid).toBeGreaterThan(0.5);
    expect(state.intracellularPh).toBeLessThan(7.4);
  });

  it('respects reset overrides cleanly', () => {
    const sim = new MetabolicSimulator();
    sim.injectToxin(80);
    sim.reset({ temperature: 95, osmoticPressure: 180 });
    const state = sim.getState();
    expect(state.toxinLevel).toBe(0);
    expect(state.temperature).toBe(95);
    expect(state.osmoticPressure).toBe(180);
  });
});
