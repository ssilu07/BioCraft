/**
 * BioDexRegistry.ts
 * Collectible Microbiology & Strain Encyclopedia ("Bio-Dex"):
 * - 11 Distinct Strains & Phenotypes across Metabolic, Genetic, Immune & Extremophile categories
 * - Live condition evaluation against simulation state
 * - localStorage persistence with discovery timestamps
 * - 1-Click Shareable Bio-Card PNG generator (HTML5 Canvas)
 */

import { MetabolicState } from './MetabolicSimulator';
import { ImmuneState } from './ImmuneSystemEngine';

export type BioDexRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type BioDexCategory = 'Metabolic' | 'Genetic' | 'Immune' | 'Extremophile';

export interface BioDexEvalContext {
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
  optimalHomeostasisSeconds: number;
  lowO2Seconds: number;
  crisprEditsCount: number;
}

export interface BioDexEntry {
  id: string;
  name: string;
  scientificName: string;
  rarity: BioDexRarity;
  category: BioDexCategory;
  hint: string;
  description: string;
  statBonuses: string[];
  accentHex: string;
  evaluate: (ctx: BioDexEvalContext) => boolean;
}

const BIODEX_STORAGE_KEY = 'biocraft_biodex_v1';

export const BIODEX_ENTRIES: BioDexEntry[] = [
  {
    id: 'homeostatic_wildtype',
    name: 'Homeostatic Wildtype',
    scientificName: 'Eucaryota sapiens (WT)',
    rarity: 'Common',
    category: 'Metabolic',
    hint: 'Maintain optimal ATP (≥ 85) and physiological pH (7.25–7.50) for 10 seconds.',
    description:
      'A textbook eukaryotic specimen operating at peak chemiosmotic coupling. Its F0/F1 ATP synthase turbines and bicarbonate buffers maintain effortless equilibrium.',
    statBonuses: ['+10% Basal Coupling', 'Optimal Mitosis Readiness'],
    accentHex: '#10b981',
    evaluate: (ctx) => !ctx.isBurst && !ctx.isApoptotic && ctx.optimalHomeostasisSeconds >= 10,
  },
  {
    id: 'thermus_extremophile',
    name: 'Thermus Extremophile',
    scientificName: 'Thermus aquaticus var. SOX',
    rarity: 'Epic',
    category: 'Extremophile',
    hint: 'Survive temperatures above 45°C while expressing the thermostable SOX chaperone gene.',
    description:
      'Adapted to deep-sea hydrothermal vents, this strain expresses heat-shock sulfur chaperones that prevent protein denaturation and lipid bilayer melting past 45°C.',
    statBonuses: ['Thermal Shield (>45°C)', 'Denaturation Immunity'],
    accentHex: '#f97316',
    evaluate: (ctx) =>
      !ctx.isBurst &&
      !ctx.isApoptotic &&
      ctx.metabolic.temperature > 45 &&
      ctx.genetics.isThermostable,
  },
  {
    id: 'sickle_trait_variant',
    name: 'Sickle-Trait Variant',
    scientificName: 'Homo HBB-E6V Heterozygote',
    rarity: 'Rare',
    category: 'Genetic',
    hint: 'Introduce the classic E6V (GAG → GUG) transversion in the HBB Hemoglobin gene.',
    description:
      'A single nucleotide substitution replaces hydrophilic Glutamic Acid with hydrophobic Valine at position 6 of beta-globin, polymerizing hemoglobin under low oxygen.',
    statBonuses: ['Malaria Resistance Trait', 'Modified O2 Affinity'],
    accentHex: '#f43f5e',
    evaluate: (ctx) => ctx.genetics.isSickleCell,
  },
  {
    id: 'crispr_edited_chimera',
    name: 'CRISPR-Edited Chimera',
    scientificName: 'Cas9-HDR Recombinant',
    rarity: 'Rare',
    category: 'Genetic',
    hint: 'Perform a targeted nucleotide edit in the DNA Codon Lab.',
    description:
      'Precision-engineered via RNA-guided Cas9 endonuclease cleavage and homology-directed repair, rewriting the central dogma in real time.',
    statBonuses: ['+15% Translation Fidelity', 'Programmable Phenotype'],
    accentHex: '#a855f7',
    evaluate: (ctx) => ctx.crisprEditsCount >= 1,
  },
  {
    id: 'hyper_mitotic_clone',
    name: 'Hyper-Mitotic Clone',
    scientificName: 'Cyclin-B1 Hyperplast',
    rarity: 'Epic',
    category: 'Metabolic',
    hint: 'Complete 3 full Mitosis & Cytokinesis divisions in a single session.',
    description:
      'Driven by elevated Cyclin-B/CDK1 complexes, this lineage rapidly clears the G2/M checkpoint, assembling contractile actomyosin rings with clockwork precision.',
    statBonuses: ['3+ Clonal Generations', 'Rapid Cleavage Furrow'],
    accentHex: '#06b6d4',
    evaluate: (ctx) => ctx.metabolic.divisionsCount >= 3,
  },
  {
    id: 'osmotic_halophile',
    name: 'Osmotic Halophile',
    scientificName: 'Halobacterium salinarum',
    rarity: 'Rare',
    category: 'Extremophile',
    hint: 'Endure extreme hypertonic salinity (> 380 mOsm) without membrane collapse.',
    description:
      'Accumulates compatible intracellular osmolytes and upregulates Na+/K+ ATPase antiporters to resist plasmolysis in hypersaline brines.',
    statBonuses: ['Hypertonic Tolerance', 'Osmolyte Retention'],
    accentHex: '#eab308',
    evaluate: (ctx) =>
      !ctx.isBurst && !ctx.isApoptotic && ctx.metabolic.osmoticPressure > 380,
  },
  {
    id: 'cytokine_sentinel',
    name: 'Cytokine Sentinel',
    scientificName: 'IgG-Macrophage Nexus',
    rarity: 'Epic',
    category: 'Immune',
    hint: 'Clear 15 or more virions via phagocytosis/antibodies without cell lysis.',
    description:
      'Coordinates humoral IgG opsonization with amoeboid macrophage pseudopodia to neutralize overwhelming viral swarms before capsid injection.',
    statBonuses: ['15+ Virions Cleared', 'Enhanced Opsonization'],
    accentHex: '#3b82f6',
    evaluate: (ctx) => !ctx.isBurst && ctx.immune.totalVirusesEngulfed >= 15,
  },
  {
    id: 'anaerobic_survivor',
    name: 'Anaerobic Survivor',
    scientificName: 'Pasteur Fermenter',
    rarity: 'Rare',
    category: 'Metabolic',
    hint: 'Keep the cell alive below 15% O2 for 8 seconds without bursting.',
    description:
      'Switches seamlessly to substrate-level phosphorylation via glycolysis and lactic acid fermentation when mitochondrial oxygen tension collapses.',
    statBonuses: ['Hypoxia Resilience', 'Glycolytic Surge'],
    accentHex: '#14b8a6',
    evaluate: (ctx) => !ctx.isBurst && !ctx.isApoptotic && ctx.lowO2Seconds >= 8,
  },
  {
    id: 'atp_overdrive',
    name: 'ATP Overdrive',
    scientificName: 'F0F1-Hyperphosphorylator',
    rarity: 'Epic',
    category: 'Metabolic',
    hint: 'Reach 130+ ATP reserves with at least 15 active Na+/K+ ion pumps.',
    description:
      'Achieves supraphysiological proton motive force across mitochondrial cristae, driving F0/F1 turbines past 5,000 RPM while powering dense membrane ion pumps.',
    statBonuses: ['130+ ATP Peak', '15+ Active Ion Pumps'],
    accentHex: '#facc15',
    evaluate: (ctx) =>
      !ctx.isBurst && ctx.metabolic.atp >= 130 && ctx.metabolic.activePumps >= 15,
  },
  {
    id: 'apoptotic_martyr',
    name: 'Apoptotic Martyr',
    scientificName: 'Caspase-3 Altruist',
    rarity: 'Legendary',
    category: 'Immune',
    hint: 'Trigger controlled Apoptosis (programmed cell death) under viral or DNA stress.',
    description:
      'Rather than rupturing necrotically and spilling virions into surrounding tissue, the cell activates cytochrome-c and caspase cascades for clean, contained blebbing.',
    statBonuses: ['Zero Viral Spillover', 'Orderly Blebbing'],
    accentHex: '#c084fc',
    evaluate: (ctx) =>
      ctx.metabolic.deathMode === 'apoptosis' ||
      (ctx.isApoptotic && ctx.immune.viralLoadInternal >= 10),
  },
  {
    id: 'bioluminescent_flagellate',
    name: 'Bioluminescent Flagellate',
    scientificName: 'Aequorea motilis',
    rarity: 'Legendary',
    category: 'Genetic',
    hint: 'Express GFP bioluminescence and Flagellin motility simultaneously.',
    description:
      'A synthetic biology marvel combining jellyfish green fluorescent protein with a high-torque bacterial flagellar rotor.',
    statBonuses: ['Bioluminescent Glow', '+140% Motility Torque'],
    accentHex: '#84cc16',
    evaluate: (ctx) => ctx.genetics.gfpActive && ctx.genetics.flagellinActive,
  },
];

export function loadUnlockedBioDex(): Record<string, string> {
  try {
    const raw = localStorage.getItem(BIODEX_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUnlockedBioDex(unlocked: Record<string, string>): void {
  try {
    localStorage.setItem(BIODEX_STORAGE_KEY, JSON.stringify(unlocked));
  } catch {
    // Ignore storage quota errors
  }
}

export function evaluateBioDex(
  ctx: BioDexEvalContext,
  currentlyUnlocked: Record<string, string>
): BioDexEntry[] {
  const newlyUnlocked: BioDexEntry[] = [];
  for (const entry of BIODEX_ENTRIES) {
    if (currentlyUnlocked[entry.id]) continue;
    if (entry.evaluate(ctx)) {
      newlyUnlocked.push(entry);
    }
  }
  return newlyUnlocked;
}

/**
 * Generates a crisp 720x420 PNG Bio-Card via HTML5 Canvas and triggers download.
 */
export function downloadBioCardPng(entry: BioDexEntry, unlockedAtIso: string): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 720, 420);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.6, '#0f172a');
    bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 720, 420);

    // Accent glow circle
    const glow = ctx.createRadialGradient(580, 140, 10, 580, 140, 190);
    glow.addColorStop(0, `${entry.accentHex}55`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 720, 420);

    // Outer border
    ctx.strokeStyle = entry.accentHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 692, 392);

    // Header pill
    ctx.fillStyle = `${entry.accentHex}33`;
    ctx.fillRect(36, 36, 150, 30);
    ctx.strokeStyle = entry.accentHex;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, 150, 30);

    ctx.fillStyle = entry.accentHex;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`${entry.rarity.toUpperCase()} · ${entry.category.toUpperCase()}`, 46, 56);

    // BioCraft Brand
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('BIOCRAFT // BIO-DEX SPECIMEN', 682, 56);
    ctx.textAlign = 'left';

    // Strain Name
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(entry.name, 36, 118);

    // Scientific Name
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'italic 18px serif';
    ctx.fillText(entry.scientificName, 36, 148);

    // Description (word-wrapped)
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px sans-serif';
    const words = entry.description.split(' ');
    let line = '';
    let y = 195;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 640) {
        ctx.fillText(line, 36, y);
        line = word;
        y += 22;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 36, y);

    // Stat Bonuses
    let bx = 36;
    const by = 315;
    for (const bonus of entry.statBonuses) {
      const w = ctx.measureText(bonus).width + 24;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(bx, by, w, 30);
      ctx.strokeStyle = entry.accentHex;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, w, 30);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(bonus, bx + 12, by + 19);
      bx += w + 12;
    }

    // Footer timestamp
    ctx.fillStyle = '#64748b';
    ctx.font = '12px monospace';
    const dateStr = new Date(unlockedAtIso).toLocaleDateString();
    ctx.fillText(`DISCOVERED: ${dateStr}  |  ID: ${entry.id}`, 36, 384);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `biocraft-biodex-${entry.id}.png`;
    a.click();
    return true;
  } catch {
    return false;
  }
}

export function formatBioCardSummary(entry: BioDexEntry): string {
  return `🧬 BioCraft Bio-Dex Discovery: ${entry.name} (${entry.scientificName}) | Rarity: ${entry.rarity} | Traits: ${entry.statBonuses.join(', ')}`;
}
