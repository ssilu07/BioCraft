import { describe, expect, it } from 'vitest';
import { CellPhysicsEngine } from '../CellPhysicsEngine';

describe('CellPhysicsEngine', () => {
  it('initializes a 32-node circular membrane with springs and cytosol particles', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    expect(engine.nodes).toHaveLength(32);
    expect(engine.springs.length).toBeGreaterThanOrEqual(32);
    expect(engine.cytosolParticles.length).toBe(65);
    expect(engine.isBurst).toBe(false);
    expect(engine.isApoptotic).toBe(false);
  });

  it('expands cell radius under moderate hypotonic osmotic pressure', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    const initialRadius = engine.currentRadius;
    for (let i = 0; i < 60; i++) {
      engine.update(0.016, 215, 1.0);
    }
    expect(engine.currentRadius).toBeGreaterThan(initialRadius);
  });

  it('triggers catastrophic cytolysis under extreme hypotonic shock', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    const res = engine.update(0.016, 150, 1.0);
    expect(res.cytolysisOccurred).toBe(true);
    expect(engine.isBurst).toBe(true);
  });

  it('shrinks cell radius under hypertonic osmotic pressure', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    const initialRadius = engine.currentRadius;
    for (let i = 0; i < 60; i++) {
      engine.update(0.016, 420, 1.0);
    }
    expect(engine.currentRadius).toBeLessThan(initialRadius);
  });

  it('triggers cytolysis debris and resets cleanly via initMembrane', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    engine.triggerCytolysis();
    expect(engine.isBurst).toBe(true);
    expect(engine.burstDebris.length).toBeGreaterThan(0);

    engine.initMembrane();
    expect(engine.isBurst).toBe(false);
    expect(engine.burstDebris).toHaveLength(0);
    expect(engine.nodes).toHaveLength(32);
  });

  it('triggers apoptosis and progresses caspase cascade', () => {
    const engine = new CellPhysicsEngine(0, 0, 180);
    engine.triggerApoptosis();
    expect(engine.isApoptotic).toBe(true);
    expect(engine.caspaseParticles.length).toBeGreaterThan(0);
    engine.update(0.03, 290, 1.0);
    expect(engine.apoptosisProgress).toBeGreaterThan(0);
  });
});
