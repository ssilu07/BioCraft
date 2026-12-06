/**
 * DailyChallengeEngine.ts
 * Date-Seeded Daily "Bio-Crisis" Challenge & Efficiency Scoring:
 * - Deterministic YYYY-MM-DD local date seeding
 * - Rotating crisis scenarios: Cytokine Storm, Mitochondrial Blackout, Hypertonic Desert, CRISPR Emergency
 * - Live Efficiency Score (0-1000) & Rank (S, A, B, C)
 * - Streak, Today's Best & History persistence in localStorage
 */

export type ChallengeRank = 'S' | 'A' | 'B' | 'C';

export interface DailyScenario {
  dateKey: string;
  scenarioId: string;
  title: string;
  subtitle: string;
  description: string;
  recommendedMode: 'sandbox' | 'dna_lab' | 'immune_defense';
  targetDurationSec: number;
  pipettePar: number;
  initialState: {
    glucose: number;
    oxygen: number;
    atp: number;
    temperature: number;
    osmoticPressure: number;
    virionCount: number;
    geneId?: string;
    mutatedDna?: string;
  };
}

export interface DailyHistoryEntry {
  dateKey: string;
  scenarioTitle: string;
  score: number;
  rank: ChallengeRank;
}

export interface DailyProgressStore {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  todayDateKey: string;
  todayBestScore: number | null;
  todayBestRank: ChallengeRank | null;
  history: DailyHistoryEntry[];
}

export interface ActiveChallengeMetrics {
  elapsedSec: number;
  atpSum: number;
  atpSamples: number;
  pipetteActionsUsed: number;
  acidosisSeconds: number;
  hypoxiaSeconds: number;
}

const DAILY_STORAGE_KEY = 'biocraft_daily_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDateKey(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getDailyScenario(dateKey: string = getLocalDateKey()): DailyScenario {
  const seed = hashDateKey(dateKey);
  const index = seed % 4;
  const jitter = (seed % 7) - 3; // deterministic -3..+3

  switch (index) {
    case 0:
      return {
        dateKey,
        scenarioId: 'cytokine_storm',
        title: 'Cytokine Storm',
        subtitle: 'Acute Viral Swarm & Immune Overload',
        description:
          'A dense wave of coronaviruses and bacteriophages is breaching the lipid bilayer. Deploy antibodies and keep ATP above critical threshold without rupturing.',
        recommendedMode: 'immune_defense',
        targetDurationSec: 35,
        pipettePar: 5,
        initialState: {
          glucose: 75,
          oxygen: 70,
          atp: 82 + jitter,
          temperature: 38.5,
          osmoticPressure: 295,
          virionCount: 14,
        },
      };
    case 1:
      return {
        dateKey,
        scenarioId: 'mitochondrial_blackout',
        title: 'Mitochondrial Blackout',
        subtitle: 'Severe Hypoxia & ATP Depletion',
        description:
          'Capillary perfusion has collapsed. Restore glucose and oxygen before lactic acidosis crashes intracellular pH below 7.0.',
        recommendedMode: 'sandbox',
        targetDurationSec: 35,
        pipettePar: 4,
        initialState: {
          glucose: 28 + Math.max(0, jitter),
          oxygen: 22,
          atp: 42,
          temperature: 37.0,
          osmoticPressure: 300,
          virionCount: 0,
        },
      };
    case 2:
      return {
        dateKey,
        scenarioId: 'hypertonic_desert',
        title: 'Hypertonic Desert',
        subtitle: 'Osmotic Crenation & Thermal Stress',
        description:
          'Extracellular salinity has spiked past 395 mOsm/kg while ambient temperature rises. Rebalance tonicity and upgrade Na+/K+ ATPase pumps.',
        recommendedMode: 'sandbox',
        targetDurationSec: 35,
        pipettePar: 5,
        initialState: {
          glucose: 85,
          oxygen: 78,
          atp: 75,
          temperature: 43.0,
          osmoticPressure: 398 + jitter,
          virionCount: 2,
        },
      };
    default:
      return {
        dateKey,
        scenarioId: 'crispr_emergency',
        title: 'CRISPR Emergency',
        subtitle: 'HBB Sickle Mutation Under Hypoxia',
        description:
          'A pathogenic GAG → GUG transversion in HBB Hemoglobin threatens oxygen transport. Stabilize vitals and repair or endure the hypoxic crisis.',
        recommendedMode: 'dna_lab',
        targetDurationSec: 40,
        pipettePar: 5,
        initialState: {
          glucose: 70,
          oxygen: 35,
          atp: 72,
          temperature: 37.5,
          osmoticPressure: 290,
          virionCount: 3,
          geneId: 'hbb',
          mutatedDna: 'TAC CAC GTG GAC TGA GGA CAC CTC TTC AGA CGG ATT',
        },
      };
  }
}

export function calculateChallengeScore(
  scenario: DailyScenario,
  metrics: ActiveChallengeMetrics,
  didSurvive: boolean
): { score: number; rank: ChallengeRank; avgAtp: number } {
  const survivalRatio = Math.min(1, metrics.elapsedSec / Math.max(1, scenario.targetDurationSec));
  const survivalPts = Math.round(survivalRatio * 400);

  const avgAtp = metrics.atpSamples > 0 ? metrics.atpSum / metrics.atpSamples : 0;
  const atpPts = Math.round(Math.min(1, avgAtp / 95) * 300);

  const overPar = Math.max(0, metrics.pipetteActionsUsed - scenario.pipettePar);
  const pipettePts = Math.max(0, 200 - overPar * 35);

  const penaltySecs = metrics.acidosisSeconds + metrics.hypoxiaSeconds;
  const stabilityPts = Math.max(0, Math.round(100 - penaltySecs * 12));

  let total = survivalPts + atpPts + pipettePts + stabilityPts;
  if (!didSurvive) {
    total = Math.min(total, 520);
  }
  total = Math.max(0, Math.min(1000, total));

  let rank: ChallengeRank = 'C';
  if (didSurvive && total >= 880) rank = 'S';
  else if (didSurvive && total >= 740) rank = 'A';
  else if (total >= 580) rank = 'B';

  return { score: total, rank, avgAtp };
}

export function loadDailyProgress(todayKey: string = getLocalDateKey()): DailyProgressStore {
  const fallback: DailyProgressStore = {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    todayDateKey: todayKey,
    todayBestScore: null,
    todayBestRank: null,
    history: [],
  };

  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as DailyProgressStore;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const isSameDay = parsed.todayDateKey === todayKey;
    return {
      currentStreak: parsed.currentStreak || 0,
      bestStreak: parsed.bestStreak || 0,
      lastCompletedDate: parsed.lastCompletedDate || null,
      todayDateKey: todayKey,
      todayBestScore: isSameDay ? parsed.todayBestScore ?? null : null,
      todayBestRank: isSameDay ? parsed.todayBestRank ?? null : null,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 14) : [],
    };
  } catch {
    return fallback;
  }
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function recordDailyCompletion(
  scenario: DailyScenario,
  score: number,
  rank: ChallengeRank
): DailyProgressStore {
  const store = loadDailyProgress(scenario.dateKey);
  const yesterdayKey = getYesterdayKey(scenario.dateKey);

  let nextStreak = store.currentStreak;
  if (store.lastCompletedDate !== scenario.dateKey) {
    nextStreak = store.lastCompletedDate === yesterdayKey ? store.currentStreak + 1 : 1;
  }

  const nextBestStreak = Math.max(store.bestStreak, nextStreak);
  const nextTodayBest =
    store.todayBestScore === null ? score : Math.max(store.todayBestScore, score);
  const rankOrder: Record<ChallengeRank, number> = { S: 4, A: 3, B: 2, C: 1 };
  const nextTodayRank =
    store.todayBestRank === null || rankOrder[rank] > rankOrder[store.todayBestRank]
      ? rank
      : store.todayBestRank;

  const filteredHistory = store.history.filter((h) => h.dateKey !== scenario.dateKey);
  const updated: DailyProgressStore = {
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    lastCompletedDate: scenario.dateKey,
    todayDateKey: scenario.dateKey,
    todayBestScore: nextTodayBest,
    todayBestRank: nextTodayRank,
    history: [
      {
        dateKey: scenario.dateKey,
        scenarioTitle: scenario.title,
        score: nextTodayBest,
        rank: nextTodayRank,
      },
      ...filteredHistory,
    ].slice(0, 14),
  };

  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }

  return updated;
}

export function formatDailyShareText(
  dateKey: string,
  rank: ChallengeRank,
  score: number,
  streak: number
): string {
  return `🧬 BioCraft Daily #${dateKey} | Rank: ${rank} (${score} pts) | 🔥 ${streak}-Day Streak`;
}
