import { describe, expect, it } from 'vitest';
import { GeneticsEngine, PRESET_GENES } from '../GeneticsTranslator';

describe('GeneticsTranslator', () => {
  it('transcribes DNA template strand to complementary mRNA', () => {
    expect(GeneticsEngine.transcribeDnaToMRna('TAC AGC ATT')).toBe('AUGUCGUAA');
  });

  it('translates wild-type GFP gene starting with AUG and terminating at stop codon', () => {
    const gfp = PRESET_GENES.find((g) => g.id === 'gfp');
    expect(gfp).toBeDefined();
    const mRna = GeneticsEngine.transcribeDnaToMRna(gfp!.wildTypeDnaTemplate);
    const result = GeneticsEngine.translateMRna(mRna);
    expect(result.hasStartCodon).toBe(true);
    expect(result.hasTerminated).toBe(true);
    expect(result.polypeptide[0]?.code3).toBe('Met');
    expect(result.mutationEffects.gfpActive).toBe(true);
  });

  it('detects PAM sites on coding DNA strands', () => {
    const gfp = PRESET_GENES[0];
    const coding = GeneticsEngine.transcribeDnaToMRna(gfp.wildTypeDnaTemplate).replace(/U/g, 'T');
    const sites = GeneticsEngine.scanPamSites(coding);
    expect(sites.length).toBeGreaterThan(0);
    expect(sites[0].pam.length).toBe(3);
  });

  it('scores an exact gRNA match higher than a mismatched gRNA', () => {
    const target = 'ATCGATCGATCGATCGATCG';
    const exact = GeneticsEngine.analyzeGuideRna(target.replace(/T/g, 'U'), target, true);
    const mismatched = GeneticsEngine.analyzeGuideRna('GGGGGGGGGGGGGGGGGGGG', target, true);
    expect(exact.onTargetEfficiency).toBeGreaterThan(mismatched.onTargetEfficiency);
    expect(exact.offTargetRisk).toBeLessThanOrEqual(mismatched.offTargetRisk);
  });

  it('computes lower protein folding stability under extreme denaturation temperature', () => {
    const gfp = PRESET_GENES[0];
    const mRna = GeneticsEngine.transcribeDnaToMRna(gfp.wildTypeDnaTemplate);
    const { polypeptide } = GeneticsEngine.translateMRna(mRna);
    const normal = GeneticsEngine.computeProteinFolding(polypeptide, 37, 7.35, false, false);
    const denatured = GeneticsEngine.computeProteinFolding(polypeptide, 95, 5.8, false, false);
    expect(denatured.stability).toBeLessThan(normal.stability);
  });
});
