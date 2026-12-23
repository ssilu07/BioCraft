import { describe, expect, it } from 'vitest';
import {
  calculateChallengeScore,
  formatDailyShareText,
  getDailyScenario,
  getLocalDateKey,
} from '../DailyChallengeEngine';

describe('DailyChallengeEngine', () => {
  it('returns deterministic scenarios for the same date key', () => {
    const a = getDailyScenario('2026-12-23');
    const b = getDailyScenario('2026-12-23');
    expect(a).toEqual(b);
  });

  it('formats local date key as YYYY-MM-DD', () => {
    const key = getLocalDateKey(new Date(2026, 0, 5));
    expect(key).toBe('2026-01-05');
  });

  it('awards a higher score and rank for clean survival than failed runs', () => {
    const scenario = getDailyScenario('2026-12-23');
    const clean = calculateChallengeScore(
      scenario,
      {
        elapsedSec: scenario.targetDurationSec,
        atpSum: 100 * 35,
        atpSamples: 35,
        pipetteActionsUsed: scenario.pipettePar - 1,
        acidosisSeconds: 0,
        hypoxiaSeconds: 0,
      },
      true
    );
    const failed = calculateChallengeScore(
      scenario,
      {
        elapsedSec: 12,
        atpSum: 25 * 12,
        atpSamples: 12,
        pipetteActionsUsed: 12,
        acidosisSeconds: 8,
        hypoxiaSeconds: 10,
      },
      false
    );
    expect(clean.score).toBeGreaterThan(failed.score);
    expect(['S', 'A']).toContain(clean.rank);
    expect(failed.rank).toBe('C');
  });

  it('generates shareable daily summary containing date, rank, and score', () => {
    const text = formatDailyShareText('2026-12-23', 'S', 945, 7);
    expect(text).toContain('2026-12-23');
    expect(text).toContain('S');
    expect(text).toContain('945');
  });
});
