import { describe, expect, it } from 'vitest';
import {
  BIODEX_ENTRIES,
  BioDexEvalContext,
  evaluateBioDex,
  formatBioCardSummary,
} from '../BioDexRegistry';
import { MetabolicSimulator } from '../MetabolicSimulator';
import { ImmuneSystemEngine } from '../ImmuneSystemEngine';

function createBaseContext(overrides?: Partial<BioDexEvalContext>): BioDexEvalContext {
  const metabolic = new MetabolicSimulator().getState();
  const immune = new ImmuneSystemEngine().state;
  return {
    metabolic,
    immune,
    genetics: {
      gfpActive: false,
      flagellinActive: false,
      isSickleCell: false,
      isThermostable: false,
    },
    isBurst: false,
    isApoptotic: false,
    optimalHomeostasisSeconds: 0,
    lowO2Seconds: 0,
    crisprEditsCount: 0,
    ...overrides,
  };
}

describe('BioDexRegistry', () => {
  it('defines unique IDs for all Bio-Dex entries', () => {
    const ids = new Set(BIODEX_ENTRIES.map((e) => e.id));
    expect(ids.size).toBe(BIODEX_ENTRIES.length);
    expect(BIODEX_ENTRIES.length).toBeGreaterThanOrEqual(8);
  });

  it('unlocks Homeostatic Wildtype after 10s of optimal homeostasis', () => {
    const ctx = createBaseContext({ optimalHomeostasisSeconds: 12 });
    const unlocked = evaluateBioDex(ctx, {});
    expect(unlocked.some((e) => e.id === 'homeostatic_wildtype')).toBe(true);
  });

  it('does not re-unlock already unlocked strains', () => {
    const ctx = createBaseContext({ optimalHomeostasisSeconds: 12 });
    const unlocked = evaluateBioDex(ctx, { homeostatic_wildtype: '2026-01-01T00:00:00.000Z' });
    expect(unlocked.some((e) => e.id === 'homeostatic_wildtype')).toBe(false);
  });

  it('unlocks Sickle-Trait Variant and CRISPR-Edited Chimera from genetics flags', () => {
    const ctx = createBaseContext({
      genetics: {
        gfpActive: false,
        flagellinActive: false,
        isSickleCell: true,
        isThermostable: false,
      },
      crisprEditsCount: 1,
    });
    const ids = evaluateBioDex(ctx, {}).map((e) => e.id);
    expect(ids).toContain('sickle_trait_variant');
    expect(ids).toContain('crispr_edited_chimera');
  });

  it('formats a readable shareable Bio-Card summary', () => {
    const entry = BIODEX_ENTRIES[0];
    const summary = formatBioCardSummary(entry);
    expect(summary).toContain(entry.name);
    expect(summary).toContain(entry.scientificName);
  });
});
