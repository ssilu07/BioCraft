/**
 * BioPilotDiagnostics.ts
 * Rule-based biological diagnostic & forensic post-mortem autopsy engine.
 * Reads live MetabolicState, ImmuneState, and cell integrity to surface
 * actionable homeostasis warnings and post-mortem cytolysis reports.
 */

import { MetabolicState } from './MetabolicSimulator';
import { ImmuneState } from './ImmuneSystemEngine';

export type DiagnosticSeverity = 'optimal' | 'warning' | 'critical';

export interface BioPilotDiagnosis {
  severity: DiagnosticSeverity;
  shortLabel: string;
  condition: string;
  plainEnglishTip: string;
  rootCause: string;
  recommendedAction: string;
}

export interface AutopsyVitalsSnapshot {
  atp: number;
  ph: number;
  oxygen: number;
  glucose: number;
  osmolarity: number;
  temperature: number;
  viralLoad: number;
}

export interface AutopsyReport {
  primaryCause: string;
  forensicCode: string;
  summary: string;
  chainReaction: string[];
  vitalsSnapshot: AutopsyVitalsSnapshot;
}

export function diagnoseCell(
  metabolic: MetabolicState,
  immune: ImmuneState,
  isBurst: boolean
): BioPilotDiagnosis {
  if (isBurst) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Cellular Lysis',
      condition: 'Membrane Rupture (Cytolysis)',
      plainEnglishTip: 'Membrane ruptured from extreme stress — tap Revive & Retry to restart.',
      rootCause:
        'Catastrophic loss of plasma membrane integrity terminated intracellular homeostasis and organelle compartmentalization.',
      recommendedAction:
        'Review the Post-Mortem Autopsy Report and click Revive & Retry to restore baseline.'
    };
  }

  // 1. Critical conditions (highest priority first)
  if (metabolic.osmoticPressure < 210) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Osmotic Lysis Risk',
      condition: 'Hypotonic Osmotic Swelling',
      plainEnglishTip: 'Water is rushing in; switch to Isotonic or upgrade Ion Pumps.',
      rootCause: `Extracellular osmolarity fell to ${metabolic.osmoticPressure.toFixed(0)} mOsm/kg (< 210), driving rapid water influx across the lipid bilayer and stretching membrane tension toward rupture.`,
      recommendedAction:
        'Switch environmental tonicity to Isotonic or Hypertonic, or upgrade Na+/K+ ATPase ion pumps.'
    };
  }

  if (immune.viralLoadInternal >= immune.lysisThreshold * 0.75 || immune.isHostHijacked) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Viral Overload',
      condition: 'Imminent Viral Cytolysis',
      plainEnglishTip: 'Viruses are multiplying inside the cell; inject Antibodies now.',
      rootCause: `Intracellular viral load reached ${immune.viralLoadInternal.toFixed(0)}/${immune.lysisThreshold}, hijacking host ribosomes to assemble virions at unsustainable rates.`,
      recommendedAction:
        'Inject Antibody/Antibiotic boost immediately to agglutinate extracellular virions and activate macrophages.'
    };
  }

  if (metabolic.intracellularPh < 7.15) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Lactic Acidosis',
      condition: 'Severe Lactic Acidosis',
      plainEnglishTip: 'Cell is too acidic; inject Oxygen or reduce toxins.',
      rootCause: `Oxygen dropped to ${metabolic.oxygen.toFixed(0)}% while Glucose is ${metabolic.glucose.toFixed(0)} mM, forcing anaerobic glycolysis and lactate accumulation (pH ${metabolic.intracellularPh.toFixed(2)}).`,
      recommendedAction:
        'Inject O2 pipette immediately to restore oxidative phosphorylation and clear lactic acid.'
    };
  }

  if (metabolic.temperature > 44) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Thermal Shock',
      condition: 'Hyperthermic Denaturation',
      plainEnglishTip: 'Cell is overheating; proteins are unfolding. Activate SOX gene or cool down.',
      rootCause: `Core temperature spiked to ${metabolic.temperature.toFixed(1)}°C (> 44°C), unfolding mitochondrial enzymes and destabilizing the phospholipid bilayer.`,
      recommendedAction:
        'Cool the environment or express the Thermostable extremophile gene in DNA Codon Lab.'
    };
  }

  if (metabolic.atp < 18) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: ATP Starvation',
      condition: 'Bioenergetic Collapse',
      plainEnglishTip: 'Cell is out of energy (ATP); inject Glucose and Oxygen right away.',
      rootCause: `ATP reserves plunged to ${metabolic.atp.toFixed(0)} units, starving Na+/K+ ion pumps and halting active membrane transport.`,
      recommendedAction:
        'Inject both Glucose and O2 pipettes to restart the mitochondrial ATP Synthase turbine.'
    };
  }

  if (metabolic.toxinLevel > 35) {
    return {
      severity: 'critical',
      shortLabel: 'Critical: Toxin Blockade',
      condition: 'ETC Complex IV Inhibition',
      plainEnglishTip: 'Toxins are blocking energy production; inject Oxygen & Glucose to recover.',
      rootCause: `Respiratory toxin load (${metabolic.toxinLevel.toFixed(0)}%) is blocking mitochondrial electron transport, collapsing the proton motive force (ΔΨ ${metabolic.protonGradient.toFixed(0)}%).`,
      recommendedAction:
        'Inject O2 and Glucose to sustain substrate-level phosphorylation while lysosomes clear the toxin.'
    };
  }

  // 2. Warning conditions
  if (metabolic.oxygen < 35) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Hypoxia',
      condition: 'Cellular Hypoxia',
      plainEnglishTip: 'Cell is low on Oxygen; inject O2 so it can make energy cleanly.',
      rootCause: `Oxygen saturation fell to ${metabolic.oxygen.toFixed(0)}% (< 35%), throttling the electron transport chain and shifting metabolism toward lactate.`,
      recommendedAction: 'Inject O2 pipette to restore aerobic respiration.'
    };
  }

  if (metabolic.osmoticPressure > 380) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Crenation',
      condition: 'Hypertonic Dehydration',
      plainEnglishTip: 'Cell is shrinking from water loss; switch back to Isotonic.',
      rootCause: `Extracellular osmolarity rose to ${metabolic.osmoticPressure.toFixed(0)} mOsm/kg (> 380), drawing water out of the cytosol and wrinkling the membrane.`,
      recommendedAction: 'Restore Isotonic medium to rehydrate the cell.'
    };
  }

  if (metabolic.glucose < 30) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Hypoglycemia',
      condition: 'Substrate Depletion',
      plainEnglishTip: 'Cell is running low on sugar fuel; inject Glucose.',
      rootCause: `Intracellular glucose dropped to ${metabolic.glucose.toFixed(0)} mM (< 30), limiting pyruvate supply to the Krebs cycle.`,
      recommendedAction: 'Inject Glucose pipette to fuel glycolysis.'
    };
  }

  if (metabolic.intracellularPh < 7.3) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Mild Acidosis',
      condition: 'Proton Buffer Strain',
      plainEnglishTip: 'Cell is getting slightly acidic; inject Oxygen to clear acid buildup.',
      rootCause: `Intracellular pH drifted to ${metabolic.intracellularPh.toFixed(2)} due to rising lactic acid (${metabolic.lacticAcid.toFixed(1)} mM).`,
      recommendedAction: 'Ensure O2 > 60% so mitochondria oxidize pyruvate aerobically.'
    };
  }

  if (immune.virionsExtracellular.length >= 6 || immune.viralLoadInternal > 10) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Pathogen Alert',
      condition: 'Active Viral Challenge',
      plainEnglishTip: 'Viruses are nearby; deploy Antibodies to protect the cell.',
      rootCause: `${immune.virionsExtracellular.length} extracellular virions detected probing membrane receptors (internal load ${immune.viralLoadInternal.toFixed(0)}).`,
      recommendedAction: 'Deploy Antibody boost to neutralize virions before docking.'
    };
  }

  if (metabolic.temperature > 40) {
    return {
      severity: 'warning',
      shortLabel: 'Warning: Hyperthermia',
      condition: 'Elevated Thermal Stress',
      plainEnglishTip: 'Cell is getting warm; watch ATP or turn on heat-resistant SOX gene.',
      rootCause: `Temperature reached ${metabolic.temperature.toFixed(1)}°C, increasing metabolic ATP burn and membrane fluidity.`,
      recommendedAction: 'Monitor ATP levels or activate Thermostable gene protection.'
    };
  }

  // 3. Optimal Homeostasis
  return {
    severity: 'optimal',
    shortLabel: 'Optimal Homeostasis',
    condition: 'Balanced Cellular Equilibrium',
    plainEnglishTip: 'Cell is healthy and balanced! Try injecting nutrients or testing DNA.',
    rootCause: `ATP (${metabolic.atp.toFixed(0)}), pH (${metabolic.intracellularPh.toFixed(2)}), O2 (${metabolic.oxygen.toFixed(0)}%), and osmolarity (${metabolic.osmoticPressure.toFixed(0)} mOsm) are all within physiological range.`,
    recommendedAction: 'Maintain current nutrient balance or run controlled experiments.'
  };
}

export function generateAutopsyReport(
  metabolic: MetabolicState,
  immune: ImmuneState
): AutopsyReport {
  const snapshot: AutopsyVitalsSnapshot = {
    atp: metabolic.atp,
    ph: metabolic.intracellularPh,
    oxygen: metabolic.oxygen,
    glucose: metabolic.glucose,
    osmolarity: metabolic.osmoticPressure,
    temperature: metabolic.temperature,
    viralLoad: immune.viralLoadInternal
  };

  if (immune.viralLoadInternal >= immune.lysisThreshold || immune.isHostHijacked) {
    return {
      primaryCause: 'Viral Cytolysis',
      forensicCode: 'BIO-VIR-409',
      summary:
        'Unchecked viral replication overwhelmed host protein synthesis and ruptured the plasma membrane from within.',
      chainReaction: [
        `Extracellular virions docked to membrane receptors and injected viral RNA, driving internal load to ${immune.viralLoadInternal.toFixed(0)}/${immune.lysisThreshold}.`,
        'Host ribosomes were hijacked to mass-produce viral capsids instead of membrane repair proteins.',
        'Prevention: Deploy Antibody boosts early or maintain active macrophage patrol in Immune Defense mode.'
      ],
      vitalsSnapshot: snapshot
    };
  }

  if (metabolic.osmoticPressure < 225) {
    return {
      primaryCause: 'Hypotonic Osmotic Lysis',
      forensicCode: 'BIO-OSM-104',
      summary:
        'Excessive osmotic water influx inflated the cell beyond the elastic yield limit of its phospholipid bilayer.',
      chainReaction: [
        `Extracellular osmolarity dropped to ${metabolic.osmoticPressure.toFixed(0)} mOsm/kg, creating a steep water potential gradient inward.`,
        `Active Na+/K+ pumps (${metabolic.activePumps} active) could not expel ions fast enough to offset swelling.`,
        'Prevention: Restore Isotonic medium promptly or upgrade Na+/K+ ATPase ion pumps while ATP is abundant.'
      ],
      vitalsSnapshot: snapshot
    };
  }

  if (metabolic.temperature > 43) {
    return {
      primaryCause: 'Thermal Shock & Membrane Denaturation',
      forensicCode: 'BIO-THM-502',
      summary:
        'Extreme heat disrupted hydrophobic lipid packing and denatured critical metabolic enzymes.',
      chainReaction: [
        `Core temperature reached ${metabolic.temperature.toFixed(1)}°C, exceeding the thermal stability threshold of standard proteins.`,
        'Membrane fluidity spiked while ATP Synthase coupling efficiency collapsed.',
        'Prevention: Avoid prolonged heat vents or splice the Thermostable extremophile gene in DNA Codon Lab.'
      ],
      vitalsSnapshot: snapshot
    };
  }

  if (metabolic.intracellularPh < 7.12) {
    return {
      primaryCause: 'Severe Lactic Acidosis',
      forensicCode: 'BIO-PH-318',
      summary:
        'Prolonged anaerobic glycolysis flooded the cytosol with lactic acid, acidifying enzymes and destabilizing the membrane.',
      chainReaction: [
        `Oxygen fell to ${metabolic.oxygen.toFixed(0)}%, halting mitochondrial oxidative phosphorylation.`,
        `Anaerobic fermentation drove intracellular pH down to ${metabolic.intracellularPh.toFixed(2)} (normal 7.35–7.42).`,
        'Prevention: Keep Oxygen above 35% whenever Glucose is elevated.'
      ],
      vitalsSnapshot: snapshot
    };
  }

  if (metabolic.toxinLevel > 30) {
    return {
      primaryCause: 'Respiratory Chain Poisoning',
      forensicCode: 'BIO-TOX-607',
      summary:
        'Mitochondrial toxin exposure blocked electron transport, starving ion pumps of ATP until membrane collapse.',
      chainReaction: [
        `Toxin concentration (${metabolic.toxinLevel.toFixed(0)}%) inhibited Complex IV and collapsed ΔΨ (${metabolic.protonGradient.toFixed(0)}%).`,
        `ATP fell to ${metabolic.atp.toFixed(0)} units, disabling osmotic volume regulation.`,
        'Prevention: Limit toxin exposure and support substrate-level ATP synthesis with Glucose + O2.'
      ],
      vitalsSnapshot: snapshot
    };
  }

  return {
    primaryCause: 'Metabolic ATP Exhaustion & Membrane Failure',
    forensicCode: 'BIO-ATP-201',
    summary:
      'Critical bioenergetic depletion prevented the cell from maintaining ionic gradients and structural membrane tension.',
    chainReaction: [
      `ATP reserves dropped to ${metabolic.atp.toFixed(0)} units while O2 was ${metabolic.oxygen.toFixed(0)}% and Glucose was ${metabolic.glucose.toFixed(0)} mM.`,
      'Without ATP, Na+/K+ pumps stalled, leading to secondary osmotic instability and cytolysis.',
      'Prevention: Maintain steady Glucose (60–120 mM) and Oxygen (> 50%) supply.'
    ],
    vitalsSnapshot: snapshot
  };
}
