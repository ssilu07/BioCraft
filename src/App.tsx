/**
 * App.tsx
 * MicroCraft: The Cellular Biology & Genetics Sandbox
 * Production-Grade Master Orchestration Component
 */

import React, { Suspense, lazy, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { fireCelebrationConfetti } from './utils/celebration';
import { Target, Flame, FlaskConical, X, Sparkles } from 'lucide-react';
import { CellPhysicsEngine } from './engine/CellPhysicsEngine';
import { MetabolicSimulator, MetabolicState } from './engine/MetabolicSimulator';
import { ImmuneSystemEngine, ImmuneState, TissueState } from './engine/ImmuneSystemEngine';
import { GeneticsEngine, PRESET_GENES, DonorRepairTemplate } from './engine/GeneticsTranslator';
import { audioSynth } from './engine/OrganicAudioSynth';
import { MISSIONS } from './engine/GameMissions';
import { BIODEX_ENTRIES } from './engine/BioDexRegistry';
import { TelemetryRecorder } from './engine/TelemetryRecorder';

import { ErrorBoundary } from './components/ErrorBoundary';
import { MicroscopeCanvas } from './components/MicroscopeCanvas';
import { TopControlBar, SimulationMode } from './components/TopControlBar';
import { PipetteToolbar } from './components/PipetteToolbar';
import { BioTelemetryHUD } from './components/BioTelemetryHUD';
import { CodonSequenceRibbon } from './components/CodonSequenceRibbon';
import type { OrganelleId } from './components/OrganelleInspectorModal';
import { TissueCommandStrip } from './components/TissueCommandStrip';
import { LabHubOverlay, HubLastMode } from './components/LabHubOverlay';
import {
  STATE_SYNC_INTERVAL_MS,
  clampFrameDt,
  computePipetteHints,
  computeVitalTones,
  formatCodonFeedbackMessage,
  getPrimaryObjectiveContext,
  shouldEvaluateMission,
  shouldSyncState,
} from './utils/hudHelpers';

const STORAGE_REMEMBER_MODE_KEY = 'biocraft_remember_mode';
const STORAGE_LAST_MODE_KEY = 'biocraft_last_mode';
const STORAGE_COMPLETED_MISSIONS_KEY = 'biocraft_completed_missions';
const STORAGE_DESKTOP_PIPETTES_KEY = 'biocraft_desktop_pipettes_open';
const STORAGE_DESKTOP_TELEMETRY_KEY = 'biocraft_desktop_telemetry_open';

interface ActionFeedbackChip {
  id: number;
  label: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'rose';
}

// Lazy-loaded heavy modals for fast initial paint & smaller entry bundle
const MissionModal = lazy(() =>
  import('./components/MissionModal').then((m) => ({ default: m.MissionModal }))
);
const BiologicalDiagramsModal = lazy(() =>
  import('./components/BiologicalDiagramsModal').then((m) => ({ default: m.BiologicalDiagramsModal }))
);
const OrganelleInspectorModal = lazy(() =>
  import('./components/OrganelleInspectorModal').then((m) => ({ default: m.OrganelleInspectorModal }))
);
const BioDexModal = lazy(() =>
  import('./components/BioDexModal').then((m) => ({ default: m.BioDexModal }))
);
const DailyChallengeModal = lazy(() =>
  import('./components/DailyChallengeModal').then((m) => ({ default: m.DailyChallengeModal }))
);
const TelemetryReplayModal = lazy(() =>
  import('./components/TelemetryReplayModal').then((m) => ({ default: m.TelemetryReplayModal }))
);
const PaywallModal = lazy(() =>
  import('./components/PaywallModal').then((m) => ({ default: m.PaywallModal }))
);
const AutopsyModal = lazy(() =>
  import('./components/AutopsyModal').then((m) => ({ default: m.AutopsyModal }))
);
const ProteinFoldModal = lazy(() =>
  import('./components/ProteinFoldModal').then((m) => ({ default: m.ProteinFoldModal }))
);
const CrisprDesignerModal = lazy(() =>
  import('./components/CrisprDesignerModal').then((m) => ({ default: m.CrisprDesignerModal }))
);
const ScenarioStudioModal = lazy(() =>
  import('./components/ScenarioStudioModal').then((m) => ({ default: m.ScenarioStudioModal }))
);

import { useBioDex } from './hooks/useBioDex';
import { useDailyChallenge } from './hooks/useDailyChallenge';
import { useGraphicsQuality } from './hooks/useGraphicsQuality';
import {
  CustomScenarioConfig,
  DEFAULT_CUSTOM_SCENARIO,
  buildExperimentReport,
  decodeLabCode,
  evaluateCustomObjective
} from './services/LabReportService';
import { useSubscription } from './context/SubscriptionContext';
import { FREE_TIER_LIMITS } from './config/monetizationConfig';
import { adManager } from './services/AdManager';
import { hapticFeedback, hapticService } from './services/HapticService';
import { OpticalFilterMode, SliceAxis } from './engine/Bio3DRenderer';
import { diagnoseCell, generateAutopsyReport, AutopsyReport } from './engine/BioPilotDiagnostics';
import { OnboardingTour, ONBOARDING_STORAGE_KEY } from './components/OnboardingTour';
import { useLanguage } from './context/LanguageContext';

export const App: React.FC = () => {
  const { hasProAccess, isPaywallOpen, openPaywall, closePaywall } = useSubscription();
  const { t, dir } = useLanguage();
  // Engine Instances
  const physicsEngineRef = useRef<CellPhysicsEngine>(new CellPhysicsEngine(0, 0, 180));
  const metabolicSimulatorRef = useRef<MetabolicSimulator>(new MetabolicSimulator());
  const immuneEngineRef = useRef<ImmuneSystemEngine>(new ImmuneSystemEngine());
  const telemetryRecorderRef = useRef<TelemetryRecorder>(new TelemetryRecorder());

  // Simulation Controls State
  const [activeMode, setActiveMode] = useState<SimulationMode>('sandbox');
  const [speed, setSpeed] = useState<number>(1.0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [zoomScale, setZoomScale] = useState<number>(100); // 10, 100, 1000
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('microcraft_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  const handleToggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('microcraft_theme', next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const bg = theme === 'dark' ? '#030712' : '#f8fafc';
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
      const root = document.getElementById('root');
      if (root) root.style.backgroundColor = bg;
    }
  }, [theme]);

  // Graphics Quality Mode ('eco' default on mobile/touch/Capacitor Android, 'high' on desktop)
  const { qualityMode, toggleQuality: handleToggleQuality } = useGraphicsQuality();

  // Lab Hub Home Screen & Quick Resume Preference
  const [isHubOpen, setIsHubOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('lab')) return false;
    }
    return true;
  });

  const [rememberLastMode, setRememberLastMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem(STORAGE_REMEMBER_MODE_KEY) === 'true';
      } catch {
        return false;
      }
    }
    return false;
  });

  const [lastMode, setLastMode] = useState<HubLastMode | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_LAST_MODE_KEY);
        if (
          saved === 'missions' ||
          saved === 'sandbox' ||
          saved === 'dna_lab' ||
          saved === 'immune_defense' ||
          saved === 'tissue_swarm'
        ) {
          return saved;
        }
      } catch {
        return null;
      }
    }
    return null;
  });

  const recordLastMode = useCallback((mode: HubLastMode) => {
    setLastMode(mode);
    try {
      localStorage.setItem(STORAGE_LAST_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleRememberLastMode = useCallback(() => {
    setRememberLastMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_REMEMBER_MODE_KEY, next ? 'true' : 'false');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Completed Missions persistence (for Lab Hub progress badge)
  const [completedMissions, setCompletedMissions] = useState<number[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_COMPLETED_MISSIONS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.filter((id): id is number => typeof id === 'number');
          }
        }
      } catch {
        return [];
      }
    }
    return [];
  });

  // Floating Cause -> Effect Feedback Toasts ("What Just Happened?")
  const [feedbackChips, setFeedbackChips] = useState<ActionFeedbackChip[]>([]);
  const feedbackChipIdRef = useRef<number>(1);
  const spawnFeedback = useCallback(
    (label: string, tone: ActionFeedbackChip['tone'] = 'cyan') => {
      const id = feedbackChipIdRef.current++;
      setFeedbackChips((prev) => [...prev.slice(-1), { id, label, tone }]);
      window.setTimeout(() => {
        setFeedbackChips((prev) => prev.filter((chip) => chip.id !== id));
      }, 3500);
    },
    []
  );

  // Ref for immediate React state sync bypass (called on pipette/tool clicks)
  const forceSyncStateRef = useRef<boolean>(false);
  const syncEngineStateNow = useCallback(() => {
    forceSyncStateRef.current = true;
    setMetabolicState({ ...metabolicSimulatorRef.current.getState() });
    setImmuneState({ ...immuneEngineRef.current.state });
  }, []);

  // 3-Step FTUE Onboarding Tour State (never clashes with Lab Hub or modals on launch)
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);
  const [isManualGuideOpen, setIsManualGuideOpen] = useState<boolean>(false);
  const maybeShowOnboardingOnEnter = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      if (!localStorage.getItem(ONBOARDING_STORAGE_KEY)) {
        setIsManualGuideOpen(false);
        setIsOnboardingOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Biological Dynamic State (Synced from engines for React rendering)
  const [metabolicState, setMetabolicState] = useState<MetabolicState>(
    metabolicSimulatorRef.current.getState()
  );
  const [immuneState, setImmuneState] = useState<ImmuneState>(
    immuneEngineRef.current.state
  );
  const [isBurst, setIsBurst] = useState<boolean>(false);
  const [isApoptotic, setIsApoptotic] = useState<boolean>(false);

  // Phase 2: Bio-Dex Encyclopedia State (extracted hook)
  const {
    isBioDexOpen,
    setIsBioDexOpen,
    unlockedBioDex,
    discoveryToast,
    setDiscoveryToast,
    recordCrisprEdit,
    resetTimers: resetBioDexTimers,
    evaluateSnapshot: evaluateBioDexSnapshot,
  } = useBioDex();

  // Phase 2: Daily Bio-Crisis Challenge State (extracted hook)
  const {
    isDailyModalOpen,
    setIsDailyModalOpen,
    dailyScenario,
    dailyProgress,
    isDailyActive,
    setIsDailyActive,
    dailyResult,
    dailyHud,
    resetChallengeMetrics,
    trackPipetteAction,
    evaluateDailyStep,
  } = useDailyChallenge();

  // Phase 2: Telemetry Replay Modal State
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(false);

  // Phase 3: Tissue Swarm, Protein Fold, CRISPR Workbench & Scenario Studio State
  const [tissueState, setTissueState] = useState<TissueState>(immuneEngineRef.current.tissueState);
  const [isProteinFoldOpen, setIsProteinFoldOpen] = useState<boolean>(false);
  const [isCrisprModalOpen, setIsCrisprModalOpen] = useState<boolean>(false);
  const [isScenarioStudioOpen, setIsScenarioStudioOpen] = useState<boolean>(false);
  const [cleavageFlashKey, setCleavageFlashKey] = useState<number>(0);
  const [cleavageRungIndex, setCleavageRungIndex] = useState<number>(-1);
  const [isHintDismissed, setIsHintDismissed] = useState<boolean>(false);
  const [activeCustomScenario, setActiveCustomScenario] = useState<CustomScenarioConfig | null>(null);
  const customScenarioElapsedSecRef = useRef<number>(0);
  const customScenarioCompletedRef = useRef<boolean>(false);
  const [customScenarioStatus, setCustomScenarioStatus] = useState<{
    isCompleted: boolean;
    progressPercent: number;
    statusMessage: string;
  } | null>(null);

  // Optical Filter & 3D Cross-Section Slicer State
  const [opticalFilter, setOpticalFilter] = useState<OpticalFilterMode>('brightfield');
  const [sliceEnabled, setSliceEnabled] = useState<boolean>(false);
  const [sliceAxis, setSliceAxis] = useState<SliceAxis>('z');
  const [sliceOffset, setSliceOffset] = useState<number>(1.0);

  // Post-Mortem Autopsy Modal State
  const [isAutopsyOpen, setIsAutopsyOpen] = useState<boolean>(false);
  const [autopsyReport, setAutopsyReport] = useState<AutopsyReport | null>(null);

  // Responsive Drawer Coordination (Default collapsed on BOTH mobile & first-time desktop)
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  });
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'pipettes' | 'telemetry'>('none');
  const [desktopPipettesCollapsed, setDesktopPipettesCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem(STORAGE_DESKTOP_PIPETTES_KEY) !== 'true';
      } catch {
        return true;
      }
    }
    return true;
  });
  const [desktopTelemetryCollapsed, setDesktopTelemetryCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem(STORAGE_DESKTOP_TELEMETRY_KEY) !== 'true';
      } catch {
        return true;
      }
    }
    return true;
  });
  const [isCodonRibbonExpanded, setIsCodonRibbonExpanded] = useState<boolean>(false);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setMobileDrawer('none');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSelectSimulationMode = useCallback((mode: SimulationMode) => {
    if (mode === 'immune_defense' && !hasProAccess) {
      openPaywall('Unlock Immune Defense Warfare Mode with BioCraft Pro');
      return;
    }

    setActiveMode(mode);
    setIsHintDismissed(false);
    recordLastMode(mode);
    if (mode === 'dna_lab') {
      setZoomScale(1000);
      setIsCodonRibbonExpanded(true);
    } else if (mode === 'sandbox') {
      setZoomScale(100);
      setIsCodonRibbonExpanded(false);
    } else if (mode === 'immune_defense') {
      setZoomScale(60);
      setIsCodonRibbonExpanded(false);
      if (immuneEngineRef.current.state.virionsExtracellular.length === 0) {
        for (let i = 0; i < 15; i++) {
          immuneEngineRef.current.spawnVirion(i % 2 === 0 ? 'coronavirus' : 'bacteriophage');
        }
      }
    } else if (mode === 'tissue_swarm') {
      setZoomScale(100);
      setIsCodonRibbonExpanded(false);
      if (immuneEngineRef.current.tissueState.virions.length === 0) {
        immuneEngineRef.current.dropPathogenOutbreak(35, -25, 8);
      }
      setTissueState({ ...immuneEngineRef.current.tissueState });
    }
  }, [hasProAccess, openPaywall, recordLastMode]);

  // Interactive Organelle Deep-Dive Inspector State
  const [isOrganelleModalOpen, setIsOrganelleModalOpen] = useState<boolean>(false);
  const [selectedOrganelleForInspection, setSelectedOrganelleForInspection] = useState<OrganelleId>('mitochondria');

  const handleOpenOrganelleInspector = useCallback((orgId: OrganelleId = 'mitochondria') => {
    if (!FREE_TIER_LIMITS.FREE_ORGANELLE_IDS.includes(orgId) && !hasProAccess) {
      openPaywall(`Unlock ${orgId.toUpperCase()} Deep-Dive Biochemistry with BioCraft Pro`);
      return;
    }
    setSelectedOrganelleForInspection(orgId);
    setIsOrganelleModalOpen(true);
  }, [hasProAccess, openPaywall]);

  const handleExecuteOrganelleAction = useCallback((actionType: string) => {
    switch (actionType) {
      case 'respiration':
        metabolicSimulatorRef.current.injectGlucose(30);
        metabolicSimulatorRef.current.injectOxygen(25);
        break;
      case 'crispr':
        handleSelectSimulationMode('dna_lab');
        break;
      case 'vesicle':
        audioSynth.playAtpChime(1.2);
        break;
      case 'autophagy':
        immuneEngineRef.current.clearExtracellularDebris();
        audioSynth.playPhagocytosisPop();
        break;
      case 'pump':
        metabolicSimulatorRef.current.upgradeIonPumps(5);
        break;
      case 'antibodies':
        immuneEngineRef.current.emitAntibodies(8);
        break;
      case 'shock':
        metabolicSimulatorRef.current.setEnvironmentalTonicity('hypotonic');
        break;
    }
  }, []);

  // Genetics & Transcription State
  const [activeGeneId, setActiveGeneId] = useState<string>('gfp');
  const [mRnaSequence, setMRnaSequence] = useState<string>(() => {
    return GeneticsEngine.transcribeDnaToMRna(PRESET_GENES[0].wildTypeDnaTemplate);
  });
  const [translationResult, setTranslationResult] = useState(() => {
    return GeneticsEngine.translateMRna(
      GeneticsEngine.transcribeDnaToMRna(PRESET_GENES[0].wildTypeDnaTemplate)
    );
  });

  // Gamified Challenges State
  const [isMissionModalOpen, setIsMissionModalOpen] = useState<boolean>(false);
  const [isAtlasModalOpen, setIsAtlasModalOpen] = useState<boolean>(false);
  const [activeMissionId, setActiveMissionId] = useState<number>(1);
  const [isMissionModeActive, setIsMissionModeActive] = useState<boolean>(false);
  const [isMissionCompleted, setIsMissionCompleted] = useState<boolean>(false);
  const [missionProgressPercent, setMissionProgressPercent] = useState<number>(0);
  const [missionStatusMessage, setMissionStatusMessage] = useState<string>('Initializing objective...');
  const missionElapsedSecRef = useRef<number>(0);

  // Initialize Genetics translation when mRNA changes
  const handleUpdateMRna = useCallback((newMRna: string, editedCodonIndex?: number) => {
    const prevResult = GeneticsEngine.translateMRna(mRnaSequence);
    const result = GeneticsEngine.translateMRna(newMRna);
    setMRnaSequence(newMRna);
    setTranslationResult(result);
    recordCrisprEdit();
    telemetryRecorderRef.current.addEvent('CRISPR Cut', 'mRNA Codon Edited');

    const idx = editedCodonIndex ?? 0;
    const oldCodonObj = prevResult.codons[idx];
    const newCodonObj = result.codons[idx];
    if (oldCodonObj && newCodonObj) {
      const oldAa = oldCodonObj.aminoAcid?.code3 ?? (oldCodonObj.isStop ? 'STOP' : 'UTR');
      const newAa = newCodonObj.aminoAcid?.code3 ?? (newCodonObj.isStop ? 'STOP' : 'UTR');
      const msg = formatCodonFeedbackMessage(
        t.feedback.codonTemplate,
        oldCodonObj.codon,
        newCodonObj.codon,
        oldAa,
        newAa,
        result.foldingStabilityScore
      );
      spawnFeedback(msg, 'amber');
    }
    setCleavageRungIndex(idx);
    setCleavageFlashKey((k) => k + 1);
  }, [mRnaSequence, recordCrisprEdit, spawnFeedback, t.feedback.codonTemplate]);

  // Handle Gene selection
  const handleSelectGene = useCallback((geneId: string) => {
    if (!FREE_TIER_LIMITS.FREE_GENE_IDS.includes(geneId) && !hasProAccess) {
      openPaywall('Unlock all CRISPR genes (FLA, HBB, SOX) with BioCraft Pro');
      return;
    }
    setActiveGeneId(geneId);
    const gene = PRESET_GENES.find(g => g.id === geneId) || PRESET_GENES[0];
    const transcribed = GeneticsEngine.transcribeDnaToMRna(gene.wildTypeDnaTemplate);
    setMRnaSequence(transcribed);
    const result = GeneticsEngine.translateMRna(transcribed);
    setTranslationResult(result);

    const geneToastMap: Record<string, string> = {
      gfp: t.feedback.geneGfp,
      fla: t.feedback.geneFla,
      hbb: t.feedback.geneHbb,
      sox: t.feedback.geneSox,
    };
    if (geneToastMap[geneId]) {
      spawnFeedback(geneToastMap[geneId], geneId === 'hbb' ? 'amber' : 'emerald');
    }
  }, [hasProAccess, openPaywall, spawnFeedback, t.feedback]);

  // Execute Custom CRISPR-Cas9 Cleavage & HDR Repair
  const handleExecuteCrisprCleavage = useCallback(
    (payload: {
      donor: DonorRepairTemplate;
      onTargetEfficiency: number;
      offTargetRisk: number;
      offTargetTriggered: boolean;
      gRnaSequence: string;
    }) => {
      recordCrisprEdit();
      setCleavageRungIndex(2);
      setCleavageFlashKey((k) => k + 1);
      setActiveGeneId(payload.donor.geneId);
      const splicedMRna = GeneticsEngine.transcribeDnaToMRna(payload.donor.dnaTemplate);
      setMRnaSequence(splicedMRna);
      setTranslationResult(GeneticsEngine.translateMRna(splicedMRna));
      spawnFeedback(t.feedback.crisprCut, 'emerald');

      if (payload.offTargetTriggered) {
        metabolicSimulatorRef.current.injectToxin(12);
      }
    },
    [recordCrisprEdit, spawnFeedback, t.feedback.crisprCut]
  );

  // Launch Custom Scenario from Scenario Studio or ?lab= URL
  const handleLaunchCustomScenario = useCallback((config: CustomScenarioConfig) => {
    physicsEngineRef.current.initMembrane();
    metabolicSimulatorRef.current.reset({
      glucose: config.glucose,
      oxygen: config.oxygen,
      temperature: config.temperature,
      osmoticPressure: config.osmolarity
    });
    immuneEngineRef.current.reset();
    immuneEngineRef.current.resetTissue();

    if (config.virionCount > 0) {
      if (config.simulationMode === 'tissue_swarm') {
        immuneEngineRef.current.dropPathogenOutbreak(30, -20, config.virionCount);
      } else {
        for (let i = 0; i < config.virionCount; i++) {
          immuneEngineRef.current.spawnVirion(i % 2 === 0 ? 'coronavirus' : 'bacteriophage');
        }
      }
    }

    const gene = PRESET_GENES.find((g) => g.id === config.geneId) || PRESET_GENES[0];
    setActiveGeneId(gene.id);
    const transcribed = GeneticsEngine.transcribeDnaToMRna(gene.wildTypeDnaTemplate);
    setMRnaSequence(transcribed);
    setTranslationResult(GeneticsEngine.translateMRna(transcribed));

    setActiveMode(config.simulationMode);
    if (config.simulationMode === 'dna_lab') setZoomScale(1000);
    else if (config.simulationMode === 'immune_defense') setZoomScale(60);
    else setZoomScale(100);

    setIsBurst(false);
    setIsHubOpen(false);
    setActiveCustomScenario(config);
    customScenarioElapsedSecRef.current = 0;
    customScenarioCompletedRef.current = false;
    setCustomScenarioStatus(null);
    setMetabolicState(metabolicSimulatorRef.current.getState());
    setImmuneState({ ...immuneEngineRef.current.state });
    setTissueState({ ...immuneEngineRef.current.tissueState });
  }, []);

  // Auto-load ?lab=<code> Shareable Lab Code on startup
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const labParam = params.get('lab');
    if (labParam) {
      const decoded = decodeLabCode(labParam);
      if (decoded) {
        handleLaunchCustomScenario(decoded);
      }
    }
  }, [handleLaunchCustomScenario]);

  // Start procedural ambient audio on first interaction
  useEffect(() => {
    const handleFirstTouch = () => {
      audioSynth.startAmbientHum();
      window.removeEventListener('pointerdown', handleFirstTouch);
      window.removeEventListener('keydown', handleFirstTouch);
    };
    window.addEventListener('pointerdown', handleFirstTouch);
    window.addEventListener('keydown', handleFirstTouch);

    return () => {
      window.removeEventListener('pointerdown', handleFirstTouch);
      window.removeEventListener('keydown', handleFirstTouch);
      audioSynth.stopAmbientHum();
    };
  }, []);

  // Set audio mute & haptic preference
  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      audioSynth.setMuted(nextMuted);
      hapticService.setEnabled(!nextMuted);
      return nextMuted;
    });
  }, []);

  // Auto-dismiss Bio-Dex discovery toast after 5 seconds
  useEffect(() => {
    if (!discoveryToast) return;
    const timer = window.setTimeout(() => {
      setDiscoveryToast(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [discoveryToast, setDiscoveryToast]);

  // Trigger Post-Mortem Autopsy Modal 600ms after cell burst
  useEffect(() => {
    if (!isBurst) {
      setIsAutopsyOpen(false);
      return;
    }
    hapticFeedback('double');
    const report = generateAutopsyReport(
      metabolicSimulatorRef.current.getState(),
      immuneEngineRef.current.state
    );
    setAutopsyReport(report);
    const timer = window.setTimeout(() => {
      setIsAutopsyOpen(true);
      if (!hasProAccess) {
        void adManager.prepareRewarded(false);
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [isBurst, hasProAccess]);

  // Heavy haptic on mission complete
  useEffect(() => {
    if (isMissionCompleted) {
      hapticFeedback('heavy');
    }
  }, [isMissionCompleted]);

  // Reset Cell
  const handleReset = useCallback(() => {
    physicsEngineRef.current.initMembrane();
    metabolicSimulatorRef.current.reset();
    immuneEngineRef.current.reset();
    telemetryRecorderRef.current.reset();
    resetBioDexTimers();
    setIsBurst(false);
    setIsApoptotic(false);
    setIsDailyActive(false);
    setIsAutopsyOpen(false);
    setAutopsyReport(null);
    setIsMissionCompleted(false);
    missionElapsedSecRef.current = 0;
    setMetabolicState(metabolicSimulatorRef.current.getState());
    setImmuneState({ ...immuneEngineRef.current.state });
    audioSynth.playNucleotideClick('C');
    hapticFeedback('medium');
    void adManager.showInterstitialIfReady(hasProAccess, { force: true, reason: 'reset' });
  }, [hasProAccess]);

  // Start Daily Bio-Crisis Challenge
  const handleStartDailyChallenge = useCallback(() => {
    physicsEngineRef.current.initMembrane();
    metabolicSimulatorRef.current.reset({
      glucose: dailyScenario.initialState.glucose,
      oxygen: dailyScenario.initialState.oxygen,
      atp: dailyScenario.initialState.atp,
      temperature: dailyScenario.initialState.temperature,
      osmoticPressure: dailyScenario.initialState.osmoticPressure,
    });
    immuneEngineRef.current.reset();
    if (dailyScenario.initialState.virionCount > 0) {
      for (let i = 0; i < dailyScenario.initialState.virionCount; i++) {
        immuneEngineRef.current.spawnVirion(i % 2 === 0 ? 'coronavirus' : 'bacteriophage');
      }
    }
    if (dailyScenario.initialState.geneId) {
      const gene = PRESET_GENES.find((g) => g.id === dailyScenario.initialState.geneId);
      if (gene) {
        setActiveGeneId(gene.id);
        const dna = dailyScenario.initialState.mutatedDna || gene.wildTypeDnaTemplate;
        const mRna = GeneticsEngine.transcribeDnaToMRna(dna);
        setMRnaSequence(mRna);
        setTranslationResult(GeneticsEngine.translateMRna(mRna));
      }
    }

    telemetryRecorderRef.current.reset();
    resetChallengeMetrics();
    setIsBurst(false);
    setIsApoptotic(false);
    setIsAutopsyOpen(false);
    setAutopsyReport(null);
    setIsPaused(false);
    setMetabolicState(metabolicSimulatorRef.current.getState());
    setImmuneState({ ...immuneEngineRef.current.state });
    audioSynth.playNucleotideClick('G');
  }, [dailyScenario]);

  // Switch Mission
  const handleSelectMission = useCallback((missionId: number) => {
    if (!FREE_TIER_LIMITS.FREE_MISSION_IDS.includes(missionId) && !hasProAccess) {
      openPaywall(`Unlock Mission ${missionId} & all 5 Bio-Engineering Challenges with BioCraft Pro`);
      return;
    }
    setActiveMissionId(missionId);
    setIsMissionModeActive(true);
    setIsMissionCompleted(false);
    missionElapsedSecRef.current = 0;

    const mission = MISSIONS.find(m => m.id === missionId);
    if (!mission) return;

    // Apply mission initial conditions
    if (mission.initialSetup) {
      if (mission.initialSetup.geneId) {
        handleSelectGene(mission.initialSetup.geneId);
      }
      if (mission.initialSetup.mutatedDna) {
        const mutatedMRna = GeneticsEngine.transcribeDnaToMRna(mission.initialSetup.mutatedDna);
        handleUpdateMRna(mutatedMRna);
      }
      if (mission.initialSetup.spawnViruses) {
        immuneEngineRef.current.reset();
        for (let i = 0; i < mission.initialSetup.spawnViruses; i++) {
          immuneEngineRef.current.spawnVirion(i % 2 === 0 ? 'coronavirus' : 'bacteriophage');
        }
      }
      if (mission.initialSetup.osmoticPressure !== undefined) {
        metabolicSimulatorRef.current.reset({ osmoticPressure: mission.initialSetup.osmoticPressure });
      }
      if (mission.initialSetup.temperature !== undefined) {
        metabolicSimulatorRef.current.setTemperature(mission.initialSetup.temperature);
      }
      if (mission.initialSetup.atp !== undefined) {
        metabolicSimulatorRef.current.reset({ atp: mission.initialSetup.atp });
      }
    }

    // Set recommended mode & zoom
    setActiveMode(mission.recommendedMode);
    if (mission.recommendedMode === 'dna_lab') setZoomScale(1000);
    else if (mission.recommendedMode === 'immune_defense') setZoomScale(50);
    else setZoomScale(100);

    audioSynth.playNucleotideClick('G');
  }, [handleSelectGene, handleUpdateMRna, hasProAccess, openPaywall]);

  // Main 60 FPS Biological Simulation Loop (React state synced ~6.6 Hz, pauses when tab hidden)
  useEffect(() => {
    let animId: number | null = null;
    let lastTime = performance.now();
    let lastStateSyncMs = 0;
    let lastEvalStepMs = performance.now();
    let isDisposed = false;

    const simLoop = (now: number) => {
      if (isDisposed || document.hidden) {
        animId = null;
        return;
      }
      const dt = clampFrameDt((now - lastTime) / 1000, 0.033);
      lastTime = now;

      if (!isPaused && !isHubOpen) {
        const flagActive = translationResult.mutationEffects.flagellinActive;
        const thermoActive = translationResult.mutationEffects.isThermostable;

        // 1. Metabolic Pathway Step
        const metabolicResult = metabolicSimulatorRef.current.update(
          dt,
          speed,
          flagActive,
          thermoActive,
          immuneEngineRef.current.state.viralLoadInternal
        );

        if (metabolicResult.didCompleteMitosis) {
          audioSynth.playMitosisCelebration();
          telemetryRecorderRef.current.addEvent('Mitosis', 'Cytokinesis Division Complete');
        }

        if (metabolicResult.shouldTriggerApoptosis && !physicsEngineRef.current.isApoptotic) {
          physicsEngineRef.current.triggerApoptosis();
          setIsApoptotic(true);
          telemetryRecorderRef.current.addEvent('Apoptosis', 'Caspase-3 Programmed Cell Death');
        }

        // 2. Soft-Body Cell Physics Step
        const curMetabolic = metabolicSimulatorRef.current.getState();
        const physicsResult = physicsEngineRef.current.update(
          dt,
          curMetabolic.osmoticPressure,
          speed
        );

        // If osmotic burst triggered
        if (physicsResult.cytolysisOccurred || metabolicResult.wasLysisInduced) {
          if (!physicsEngineRef.current.isBurst) {
            physicsEngineRef.current.triggerCytolysis();
            metabolicSimulatorRef.current.markNecrosis();
            audioSynth.playLysisExplosion();
            telemetryRecorderRef.current.addEvent('Cell Burst', 'Osmotic / Acidosis Necrosis');
            setIsBurst(true);
          }
        }

        // 3. Immune System Warfare Step
        const immuneResult = immuneEngineRef.current.update(
          dt,
          physicsEngineRef.current.centerX,
          physicsEngineRef.current.centerY,
          physicsEngineRef.current.currentRadius,
          physicsEngineRef.current.nodes,
          speed
        );

        if (immuneResult.virionsEngulfedCount > 0) {
          audioSynth.playPhagocytosisPop();
        }

        if (immuneResult.didLysisOccur && !physicsEngineRef.current.isBurst) {
          physicsEngineRef.current.triggerCytolysis();
          metabolicSimulatorRef.current.markNecrosis();
          audioSynth.playLysisExplosion();
          telemetryRecorderRef.current.addEvent('Cell Burst', 'Viral Lysis');
          setIsBurst(true);
        }

        // 3b. Multi-Cell Tissue Swarm Ecology Step
        if (activeMode === 'tissue_swarm') {
          const tissueResult = immuneEngineRef.current.updateTissueSwarm(
            dt,
            curMetabolic.oxygen,
            speed
          );
          if (tissueResult.engulfedCount > 0) {
            audioSynth.playPhagocytosisPop();
          }
        }

        // 3c. Telemetry Recorder Step
        telemetryRecorderRef.current.recordStep(
          dt * speed,
          curMetabolic,
          immuneEngineRef.current.state.viralLoadInternal
        );

        // 4. Throttled React HUD Sync (~6.6 Hz / 150ms) — bypass immediately after user actions
        const forceNow = forceSyncStateRef.current;
        if (shouldSyncState(lastStateSyncMs, now, STATE_SYNC_INTERVAL_MS, forceNow)) {
          forceSyncStateRef.current = false;
          const elapsedWallSec = Math.min(0.5, Math.max(0.016, (now - lastEvalStepMs) / 1000));
          const stepSec = elapsedWallSec * speed;
          lastStateSyncMs = now;
          lastEvalStepMs = now;

          setMetabolicState({ ...curMetabolic });
          setImmuneState({ ...immuneEngineRef.current.state });
          if (activeMode === 'tissue_swarm') {
            setTissueState({ ...immuneEngineRef.current.tissueState });
          }

          if (activeCustomScenario && !customScenarioCompletedRef.current) {
            const nextElapsed = customScenarioElapsedSecRef.current + stepSec;
            customScenarioElapsedSecRef.current = nextElapsed;
            const customEval = evaluateCustomObjective(
              activeCustomScenario,
              curMetabolic,
              immuneEngineRef.current.state,
              immuneEngineRef.current.tissueState,
              nextElapsed
            );
            customScenarioCompletedRef.current = customEval.isCompleted;
            setCustomScenarioStatus(customEval);
            if (customEval.isCompleted) {
              audioSynth.playMitosisCelebration();
              fireCelebrationConfetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
            }
          }

          // Bio-Dex timers & live evaluation
          evaluateBioDexSnapshot({
            metabolic: curMetabolic,
            immune: immuneEngineRef.current.state,
            genetics: {
              gfpActive: translationResult.mutationEffects.gfpActive,
              flagellinActive: translationResult.mutationEffects.flagellinActive,
              isSickleCell: translationResult.mutationEffects.isSickleCell,
              isThermostable: translationResult.mutationEffects.isThermostable,
            },
            isBurst: physicsEngineRef.current.isBurst,
            isApoptotic: physicsEngineRef.current.isApoptotic,
            stepSec,
          });

          // Daily Bio-Crisis Challenge live grading
          const cellDead = physicsEngineRef.current.isBurst || physicsEngineRef.current.isApoptotic;
          evaluateDailyStep(curMetabolic, stepSec, cellDead);

          // Mission checking (only when user actively entered Play Missions mode!)
          if (shouldEvaluateMission(isMissionModeActive, isHubOpen, isMissionCompleted)) {
            const nextMissionElapsed = missionElapsedSecRef.current + elapsedWallSec;
            missionElapsedSecRef.current = nextMissionElapsed;
            const currentMission = MISSIONS.find(m => m.id === activeMissionId);
            if (currentMission) {
              const check = currentMission.checkWinCondition(
                curMetabolic,
                immuneEngineRef.current.state,
                {
                  hasStartCodon: translationResult.hasStartCodon,
                  hasTerminated: translationResult.hasTerminated,
                  isSickleCell: translationResult.mutationEffects.isSickleCell,
                  isThermostable: translationResult.mutationEffects.isThermostable,
                  polypeptideLength: translationResult.polypeptide.length
                },
                nextMissionElapsed
              );

              setMissionProgressPercent(check.progressPercent);
              setMissionStatusMessage(check.statusMessage);

              if (check.isCompleted) {
                setIsMissionCompleted(true);
                setCompletedMissions((prev) => {
                  if (prev.includes(currentMission.id)) return prev;
                  const next = [...prev, currentMission.id];
                  try {
                    localStorage.setItem(STORAGE_COMPLETED_MISSIONS_KEY, JSON.stringify(next));
                  } catch {
                    // Ignore storage errors
                  }
                  return next;
                });
              }
            }
          }
        }
      }

      animId = requestAnimationFrame(simLoop);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else if (!isDisposed && animId === null) {
        lastTime = performance.now();
        lastEvalStepMs = performance.now();
        animId = requestAnimationFrame(simLoop);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!document.hidden) {
      animId = requestAnimationFrame(simLoop);
    }

    return () => {
      isDisposed = true;
      if (animId !== null) {
        cancelAnimationFrame(animId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    isPaused,
    isHubOpen,
    speed,
    activeMode,
    translationResult,
    activeMissionId,
    isMissionModeActive,
    isMissionCompleted,
    isDailyActive,
    dailyScenario,
    activeCustomScenario,
    evaluateBioDexSnapshot,
    evaluateDailyStep
  ]);


  const closeTopmostModal = useCallback((): boolean => {
    if (isPaywallOpen) {
      closePaywall();
      return true;
    }
    if (isScenarioStudioOpen) {
      setIsScenarioStudioOpen(false);
      return true;
    }
    if (isCrisprModalOpen) {
      setIsCrisprModalOpen(false);
      return true;
    }
    if (isProteinFoldOpen) {
      setIsProteinFoldOpen(false);
      return true;
    }
    if (isTelemetryOpen) {
      setIsTelemetryOpen(false);
      return true;
    }
    if (isDailyModalOpen) {
      setIsDailyModalOpen(false);
      return true;
    }
    if (isBioDexOpen) {
      setIsBioDexOpen(false);
      return true;
    }
    if (isAutopsyOpen) {
      setIsAutopsyOpen(false);
      return true;
    }
    if (isOrganelleModalOpen) {
      setIsOrganelleModalOpen(false);
      return true;
    }
    if (isAtlasModalOpen) {
      setIsAtlasModalOpen(false);
      return true;
    }
    if (isMissionModalOpen) {
      setIsMissionModalOpen(false);
      return true;
    }
    if (isOnboardingOpen) {
      setIsOnboardingOpen(false);
      return true;
    }
    if (!isHubOpen) {
      setIsHubOpen(true);
      return true;
    }
    return false;
  }, [
    isPaywallOpen,
    closePaywall,
    isScenarioStudioOpen,
    isCrisprModalOpen,
    isProteinFoldOpen,
    isTelemetryOpen,
    isDailyModalOpen,
    setIsDailyModalOpen,
    isBioDexOpen,
    setIsBioDexOpen,
    isAutopsyOpen,
    isOrganelleModalOpen,
    isAtlasModalOpen,
    isMissionModalOpen,
    isOnboardingOpen,
    isHubOpen,
  ]);

  // Escape key & Android hardware Back button support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeTopmostModal();
      }
    };
    const backHost = window as Window & { __biocraftHandleBack?: () => boolean };
    backHost.__biocraftHandleBack = closeTopmostModal;
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      delete backHost.__biocraftHandleBack;
    };
  }, [closeTopmostModal]);

  const liveDiagnosis = useMemo(
    () => diagnoseCell(metabolicState, immuneState, isBurst),
    [metabolicState, immuneState, isBurst]
  );
  const vitalTones = useMemo(
    () => computeVitalTones(metabolicState, immuneState, isBurst, isApoptotic),
    [metabolicState, immuneState, isBurst, isApoptotic]
  );
  const pipetteHints = useMemo(
    () => computePipetteHints(metabolicState, immuneState),
    [metabolicState, immuneState]
  );
  const primaryObjective = useMemo(
    () =>
      getPrimaryObjectiveContext({
        isDailyActive,
        hasCustomScenario: Boolean(activeCustomScenario && customScenarioStatus),
        activeMode,
        hasActiveMission: Boolean(MISSIONS.find((m) => m.id === activeMissionId)),
        isMissionModeActive,
      }),
    [isDailyActive, activeCustomScenario, customScenarioStatus, activeMode, activeMissionId, isMissionModeActive]
  );

  const isPausedByModal =
    isBioDexOpen ||
    isAtlasModalOpen ||
    isScenarioStudioOpen ||
    isOrganelleModalOpen ||
    isPaywallOpen ||
    isTelemetryOpen ||
    isCrisprModalOpen ||
    isProteinFoldOpen ||
    isAutopsyOpen;

  const activeMissionObj = MISSIONS.find((m) => m.id === activeMissionId);
  const nextIncompleteMission =
    MISSIONS.find((m) => !completedMissions.includes(m.id)) || MISSIONS[0];

  const isNativeBannerActive = !hasProAccess && Capacitor.isNativePlatform();
  const bottomOffsetStyle: React.CSSProperties = {
    bottom: isCodonRibbonExpanded
      ? isMobile
        ? 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 210px)'
        : 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 188px)'
      : 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 74px)',
  };
  const canvasBottomOffsetClass = isCodonRibbonExpanded
    ? !isNativeBannerActive
      ? 'bottom-[206px] sm:bottom-[184px]'
      : 'bottom-[252px] sm:bottom-[230px]'
    : !isNativeBannerActive
    ? 'bottom-[74px]'
    : 'bottom-[122px]';

  // Stabilized callbacks for memoized HUD components
  const handleOpenHub = useCallback(() => setIsHubOpen(true), []);
  const handleTogglePause = useCallback(() => setIsPaused((p) => !p), []);
  const handleSetSpeedGuarded = useCallback(
    (nextSpeed: number) => {
      if (!FREE_TIER_LIMITS.FREE_SPEEDS.includes(nextSpeed) && !hasProAccess) {
        openPaywall('Unlock High-Speed 2× Simulation with BioCraft Pro');
        return;
      }
      setSpeed(nextSpeed);
    },
    [hasProAccess, openPaywall]
  );
  const handleOpenMissions = useCallback(() => setIsMissionModalOpen(true), []);
  const handleOpenAtlas = useCallback(() => {
    if (!hasProAccess) {
      openPaywall('Unlock the Complete Biological Diagrams & Anatomical Atlas with BioCraft Pro');
      return;
    }
    setIsAtlasModalOpen(true);
  }, [hasProAccess, openPaywall]);
  const handleOpenOrganelles = useCallback(
    () => handleOpenOrganelleInspector('mitochondria'),
    [handleOpenOrganelleInspector]
  );
  const handleOpenBioDex = useCallback(() => setIsBioDexOpen(true), [setIsBioDexOpen]);
  const handleOpenDaily = useCallback(() => setIsDailyModalOpen(true), [setIsDailyModalOpen]);
  const handleOpenTelemetry = useCallback(() => setIsTelemetryOpen(true), []);
  const handleOpenProteinFold = useCallback(() => setIsProteinFoldOpen(true), []);
  const handleOpenCrispr = useCallback(() => setIsCrisprModalOpen(true), []);
  const handleOpenScenarioStudio = useCallback(() => setIsScenarioStudioOpen(true), []);
  const handleOpenGuide = useCallback(() => {
    setIsManualGuideOpen(true);
    setIsOnboardingOpen(true);
  }, []);

  // Pipette action handlers with instant state sync + floating feedback chips
  const handleInjectGlucose = useCallback(() => {
    metabolicSimulatorRef.current.injectGlucose(30);
    telemetryRecorderRef.current.addEvent('Glucose Drop', '+30 mg/dL Glucose');
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.glucose, 'cyan');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.glucose]);

  const handleInjectOxygen = useCallback(() => {
    metabolicSimulatorRef.current.injectOxygen(25);
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.oxygen, 'cyan');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.oxygen]);

  const handleInjectToxin = useCallback(() => {
    metabolicSimulatorRef.current.injectToxin(20);
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.toxin, 'rose');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.toxin]);

  const handleInjectAntibiotic = useCallback(() => {
    immuneEngineRef.current.emitAntibodies(6);
    immuneEngineRef.current.boostAntibodyProduction(1.5);
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.antibodies, 'emerald');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.antibodies]);

  const handleDropVirion = useCallback(
    (type: 'bacteriophage' | 'coronavirus') => {
      for (let i = 0; i < 5; i++) {
        immuneEngineRef.current.spawnVirion(type);
      }
      telemetryRecorderRef.current.addEvent('Virus Spawn', `5× ${type}`);
      trackPipetteAction();
      syncEngineStateNow();
      spawnFeedback(t.feedback.virions, 'rose');
    },
    [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.virions]
  );

  const handleActivateCrispr = useCallback(() => {
    handleSelectSimulationMode('dna_lab');
    spawnFeedback(t.feedback.crispr, 'amber');
  }, [handleSelectSimulationMode, spawnFeedback, t.feedback.crispr]);

  const handleSetTonicity = useCallback(
    (tonicity: 'hypotonic' | 'isotonic' | 'hypertonic') => {
      metabolicSimulatorRef.current.setEnvironmentalTonicity(tonicity);
      trackPipetteAction();
      syncEngineStateNow();
      const msg =
        tonicity === 'hypertonic'
          ? t.feedback.hypertonic
          : tonicity === 'isotonic'
          ? t.feedback.isotonic
          : t.feedback.hypotonic;
      spawnFeedback(msg, tonicity === 'isotonic' ? 'emerald' : 'amber');
    },
    [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback]
  );

  const handleUpgradePumps = useCallback(() => {
    metabolicSimulatorRef.current.upgradeIonPumps(5);
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.pumps, 'emerald');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.pumps]);

  const handleSetHeatVent = useCallback(() => {
    metabolicSimulatorRef.current.setTemperature(95);
    trackPipetteAction();
    syncEngineStateNow();
    spawnFeedback(t.feedback.heatVent, 'amber');
  }, [trackPipetteAction, syncEngineStateNow, spawnFeedback, t.feedback.heatVent]);

  const handleTogglePipettesCollapse = useCallback(
    (col: boolean) => {
      if (isMobile) {
        setMobileDrawer(col ? 'none' : 'pipettes');
      } else {
        setDesktopPipettesCollapsed(col);
        try {
          localStorage.setItem(STORAGE_DESKTOP_PIPETTES_KEY, col ? 'false' : 'true');
        } catch {
          // Ignore storage errors
        }
      }
    },
    [isMobile]
  );

  const handleToggleTelemetryCollapse = useCallback(
    (col: boolean) => {
      if (isMobile) {
        setMobileDrawer(col ? 'none' : 'telemetry');
      } else {
        setDesktopTelemetryCollapsed(col);
        try {
          localStorage.setItem(STORAGE_DESKTOP_TELEMETRY_KEY, col ? 'false' : 'true');
        } catch {
          // Ignore storage errors
        }
      }
    },
    [isMobile]
  );

  const handleInduceMitosis = useCallback(() => {
    metabolicSimulatorRef.current.induceMitosis();
    syncEngineStateNow();
  }, [syncEngineStateNow]);

  const handleToggleCyclePause = useCallback(() => {
    metabolicSimulatorRef.current.toggleCyclePaused();
    syncEngineStateNow();
  }, [syncEngineStateNow]);

  const handleTissueDeployMacrophages = useCallback(() => {
    immuneEngineRef.current.deployTissueMacrophages(2);
    setTissueState({ ...immuneEngineRef.current.tissueState });
  }, []);

  const handleTissueInterferon = useCallback(() => {
    immuneEngineRef.current.triggerInterferonWave();
    setTissueState({ ...immuneEngineRef.current.tissueState });
  }, []);

  const handleTissueOutbreak = useCallback(() => {
    immuneEngineRef.current.dropPathogenOutbreak(undefined, undefined, 12);
    setTissueState({ ...immuneEngineRef.current.tissueState });
  }, []);

  const handleTissueReset = useCallback(() => {
    immuneEngineRef.current.resetTissue();
    setTissueState({ ...immuneEngineRef.current.tissueState });
  }, []);

  // Hub Launch Handlers
  const enterLab = useCallback(
    (afterEnter?: () => void, showOnboarding = true) => {
      setIsHubOpen(false);
      afterEnter?.();
      if (showOnboarding) {
        maybeShowOnboardingOnEnter();
      }
    },
    [maybeShowOnboardingOnEnter]
  );

  const handleHubPlayMissions = useCallback(() => {
    enterLab(() => {
      setIsMissionModeActive(true);
      recordLastMode('missions');
      setIsMissionModalOpen(true);
    }, false);
  }, [enterLab, recordLastMode]);

  const handleHubPlaySandbox = useCallback(() => {
    enterLab(() => {
      setIsMissionModeActive(false);
      handleSelectSimulationMode('sandbox');
    });
  }, [enterLab, handleSelectSimulationMode]);

  const handleHubPlayDnaLab = useCallback(() => {
    enterLab(() => {
      setIsMissionModeActive(false);
      handleSelectSimulationMode('dna_lab');
    });
  }, [enterLab, handleSelectSimulationMode]);

  const handleHubPlayDailyCrisis = useCallback(() => {
    enterLab(() => {
      setIsMissionModeActive(false);
      setIsDailyModalOpen(true);
    }, false);
  }, [enterLab, setIsDailyModalOpen]);

  const handleHubPlayImmune = useCallback(() => {
    if (!hasProAccess) {
      openPaywall('Unlock Immune Defense Warfare Mode with BioCraft Pro');
      return;
    }
    enterLab(() => {
      setIsMissionModeActive(false);
      handleSelectSimulationMode('immune_defense');
    });
  }, [enterLab, handleSelectSimulationMode, hasProAccess, openPaywall]);

  const handleHubPlayTissue = useCallback(() => {
    enterLab(() => {
      setIsMissionModeActive(false);
      handleSelectSimulationMode('tissue_swarm');
    });
  }, [enterLab, handleSelectSimulationMode]);

  const handleHubQuickResume = useCallback(() => {
    if (!lastMode || lastMode === 'missions') {
      handleHubPlayMissions();
    } else if (lastMode === 'immune_defense') {
      handleHubPlayImmune();
    } else {
      enterLab(() => handleSelectSimulationMode(lastMode));
    }
  }, [lastMode, handleHubPlayMissions, handleHubPlayImmune, enterLab, handleSelectSimulationMode]);

  const geneticsHudInfo = useMemo(
    () => ({
      gfpActive: translationResult.mutationEffects.gfpActive,
      flagellinActive: translationResult.mutationEffects.flagellinActive,
      isSickleCell: translationResult.mutationEffects.isSickleCell,
      isThermostable: translationResult.mutationEffects.isThermostable,
      polypeptideLength: translationResult.polypeptide.length,
      foldingStabilityScore: translationResult.foldingStabilityScore,
    }),
    [translationResult]
  );

  const feedbackToneClasses: Record<ActionFeedbackChip['tone'], string> = {
    cyan: 'bg-cyan-950/90 border-cyan-400/70 text-cyan-200',
    emerald: 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200',
    amber: 'bg-amber-950/90 border-amber-400/70 text-amber-200',
    rose: 'bg-rose-950/90 border-rose-400/70 text-rose-200',
  };

  const dailyProgressPct = Math.min(
    100,
    Math.round((dailyHud.elapsedSec / Math.max(1, dailyScenario.targetDurationSec)) * 100)
  );

  return (
    <div
      data-quality={qualityMode}
      className={`relative w-screen h-screen overflow-hidden font-sans transition-colors duration-300 ${
        qualityMode === 'eco' ? 'eco-mobile-surface' : ''
      } ${
        theme === 'dark' ? 'bg-[#030712] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* Minimal Game-HUD Top Bar (hidden while Lab Hub home screen is open) */}
      {!isHubOpen && (
        <TopControlBar
          activeMode={activeMode}
          onSelectMode={handleSelectSimulationMode}
          onOpenHub={handleOpenHub}
          atpValue={metabolicState.atp}
          oxygenValue={metabolicState.oxygen}
          phValue={metabolicState.intracellularPh}
          vitalTones={vitalTones}
          speed={speed}
          onSetSpeed={handleSetSpeedGuarded}
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
          zoomScale={zoomScale}
          onSetZoom={setZoomScale}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onReset={handleReset}
          onOpenMissions={handleOpenMissions}
          onOpenAtlas={handleOpenAtlas}
          onOpenOrganelles={handleOpenOrganelles}
          onOpenBioDex={handleOpenBioDex}
          onOpenDailyChallenge={handleOpenDaily}
          onOpenTelemetry={handleOpenTelemetry}
          onOpenProteinFold={handleOpenProteinFold}
          onOpenCrispr={handleOpenCrispr}
          onOpenScenarioStudio={handleOpenScenarioStudio}
          bioDexCount={Object.keys(unlockedBioDex).length}
          bioDexTotal={BIODEX_ENTRIES.length}
          dailyStreak={dailyProgress.currentStreak}
          isDailyActive={isDailyActive}
          missionProgress={missionProgressPercent}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenGuide={handleOpenGuide}
          qualityMode={qualityMode}
          onToggleQuality={handleToggleQuality}
        />
      )}

      {/* UNIFIED OBJECTIVE SLOT: Renders strictly ONE active context beneath Top Bar */}
      {!isHubOpen && primaryObjective !== 'none' && (
        <div
          dir={dir}
          className="fixed top-[60px] sm:top-[66px] left-1/2 -translate-x-1/2 z-35 max-w-[calc(100vw-16px)] flex justify-center pointer-events-auto"
        >
          {primaryObjective === 'daily' && (
            <button
              onClick={handleOpenDaily}
              className={`w-[min(32rem,calc(100vw-16px))] rounded-2xl border px-3 py-1.5 backdrop-blur-md shadow-xl text-xs font-mono flex flex-col gap-1 transition-all ${
                theme === 'dark'
                  ? 'bg-slate-950/90 border-amber-400/50 text-amber-200 eco-surface-dark'
                  : 'bg-white/95 border-amber-500 text-slate-900 eco-surface-light'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-400 truncate">
                  <Flame size={12} className="shrink-0" />
                  <span className="truncate">{dailyScenario.title}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0 text-[10px] sm:text-xs tabular-nums">
                  <span>
                    {dailyHud.elapsedSec.toFixed(0)}/{dailyScenario.targetDurationSec}s
                  </span>
                  <span className="opacity-50">|</span>
                  <span>
                    {dailyHud.pipettesUsed}/{dailyScenario.pipettePar}
                  </span>
                  <span className="font-bold text-cyan-400">{dailyHud.liveScore}</span>
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-slate-500/25 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-200"
                  style={{ width: `${dailyProgressPct}%` }}
                />
              </div>
            </button>
          )}

          {primaryObjective === 'custom' && activeCustomScenario && customScenarioStatus && (
            <div
              className={`w-[min(32rem,calc(100vw-16px))] rounded-2xl border px-3 py-1.5 backdrop-blur-md shadow-xl text-xs font-mono flex flex-col gap-1 ${
                customScenarioStatus.isCompleted
                  ? 'bg-emerald-950/92 border-emerald-400 text-emerald-200 eco-surface-dark'
                  : theme === 'dark'
                  ? 'bg-slate-950/90 border-cyan-400/50 text-cyan-200 eco-surface-dark'
                  : 'bg-white/95 border-cyan-500 text-slate-900 eco-surface-light'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-1.5 font-extrabold truncate">
                  <FlaskConical size={12} className="shrink-0 text-cyan-400" />
                  <span className="truncate">{activeCustomScenario.title}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0 text-[10px] sm:text-xs">
                  <span className="hidden sm:inline truncate max-w-[160px]">
                    {customScenarioStatus.statusMessage}
                  </span>
                  <span className="font-bold text-emerald-400">
                    {customScenarioStatus.progressPercent}%
                  </span>
                  <button
                    onClick={() => setActiveCustomScenario(null)}
                    className="p-0.5 text-slate-400 hover:text-white"
                    aria-label={t.hud.dismiss}
                    title={t.hud.dismiss}
                  >
                    <X size={12} />
                  </button>
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-slate-500/25 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200"
                  style={{ width: `${customScenarioStatus.progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {primaryObjective === 'tissue' && (
            <TissueCommandStrip
              tissueState={tissueState}
              onDeployMacrophages={handleTissueDeployMacrophages}
              onTriggerInterferon={handleTissueInterferon}
              onDropOutbreak={handleTissueOutbreak}
              onResetTissue={handleTissueReset}
              theme={theme}
            />
          )}

          {primaryObjective === 'mission' && activeMissionObj && (
            <button
              onClick={handleOpenMissions}
              title={t.hud.viewMissions}
              aria-label={t.hud.viewMissions}
              className={`w-[min(28rem,calc(100vw-16px))] rounded-2xl border px-3 py-1.5 backdrop-blur-md shadow-lg text-xs flex flex-col gap-1 transition-all hover:brightness-110 active:scale-[0.99] ${
                isMissionCompleted
                  ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200 eco-surface-dark'
                  : theme === 'dark'
                  ? 'bg-slate-950/88 border-indigo-500/35 text-slate-100 eco-surface-dark'
                  : 'bg-white/95 border-indigo-400/60 text-slate-900 eco-surface-light'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-1.5 font-bold truncate text-[11px] sm:text-xs">
                  <Target size={12} className={isMissionCompleted ? 'text-emerald-400 shrink-0' : 'text-indigo-400 shrink-0'} />
                  <span className="truncate">
                    {activeMissionObj.title}
                  </span>
                </span>
                <span
                  className={`font-mono font-extrabold text-[10px] sm:text-[11px] shrink-0 ${
                    isMissionCompleted ? 'text-emerald-400' : 'text-cyan-400'
                  }`}
                >
                  {isMissionCompleted ? '✓ 100%' : `${missionProgressPercent}%`}
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-slate-500/25 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isMissionCompleted
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-indigo-400 to-cyan-400'
                  }`}
                  style={{ width: `${isMissionCompleted ? 100 : missionProgressPercent}%` }}
                />
              </div>
            </button>
          )}
        </div>
      )}

      {/* MODE-SPECIFIC 1-LINE OBJECTIVE HINT STRIP (when no mission/daily/custom/tissue strip is active) */}
      {!isHubOpen && primaryObjective === 'none' && !isHintDismissed && (
        <div
          dir={dir}
          className="fixed top-[60px] sm:top-[66px] left-1/2 -translate-x-1/2 z-35 max-w-[calc(100vw-16px)] flex justify-center pointer-events-auto"
        >
          <div
            className={`w-[min(34rem,calc(100vw-16px))] rounded-2xl border px-3 py-1.5 backdrop-blur-md shadow-lg text-[10.5px] sm:text-xs font-medium flex items-center justify-between gap-2 ${
              theme === 'dark'
                ? 'bg-slate-950/88 border-cyan-500/35 text-cyan-100 eco-surface-dark'
                : 'bg-white/95 border-cyan-400/60 text-slate-800 eco-surface-light'
            }`}
          >
            <span className="leading-snug">
              {activeMode === 'dna_lab'
                ? t.objectiveHints.dna_lab
                : activeMode === 'immune_defense'
                ? t.objectiveHints.immune_defense
                : t.objectiveHints.sandbox}
            </span>
            <button
              onClick={() => setIsHintDismissed(true)}
              aria-label={t.hud.dismiss}
              className="p-0.5 rounded text-slate-400 hover:text-cyan-300 shrink-0"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Floating Cause -> Effect Micro-Toast (safely positioned above bottom toolbar/ad banner) */}
      {!isHubOpen && feedbackChips.length > 0 && (
        <div
          aria-live="polite"
          style={{
            bottom: isCodonRibbonExpanded
              ? isMobile
                ? 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 258px)'
                : 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 236px)'
              : 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 124px)',
          }}
          className="fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none w-[min(92vw,30rem)] flex flex-col items-center gap-1.5"
        >
          {feedbackChips.map((chip) => (
            <div
              key={chip.id}
              className={`px-3.5 py-2 rounded-2xl border text-[11px] sm:text-xs font-semibold text-center leading-snug shadow-2xl backdrop-blur-md animate-fade-in ${
                feedbackToneClasses[chip.tone]
              }`}
            >
              {chip.label}
            </div>
          ))}
        </div>
      )}

      {/* Bio-Dex Discovery Toast (Non-overlapping bottom corner with 5s auto-dismiss) */}
      {discoveryToast && (
        <div
          dir={dir}
          role="status"
          aria-live="polite"
          className={`fixed bottom-[calc(var(--ad-banner-height,0px)+var(--safe-bottom,0px)+84px)] end-3 z-50 max-w-[17rem] p-3.5 rounded-2xl border backdrop-blur-md shadow-2xl flex flex-col gap-1.5 ${
            theme === 'dark'
              ? 'bg-slate-950/95 border-emerald-400/60 text-slate-100 eco-surface-dark'
              : 'bg-white/97 border-emerald-500 text-slate-900 eco-surface-light'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider font-extrabold text-emerald-400">
              <Sparkles size={11} />
              {t.hud.newStrain}
            </span>
            <button
              onClick={() => setDiscoveryToast(null)}
              aria-label={t.hud.dismiss}
              className="text-xs text-slate-400 hover:text-white p-0.5"
            >
              <X size={13} />
            </button>
          </div>
          <div className="text-sm font-extrabold">{discoveryToast.name}</div>
          <div className="text-[11px] italic text-cyan-400">{discoveryToast.scientificName}</div>
          <button
            onClick={() => {
              setDiscoveryToast(null);
              setIsBioDexOpen(true);
            }}
            className="mt-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 text-slate-950 text-xs font-black text-center hover:brightness-110 transition-all"
          >
            {t.hud.viewInBioDex}
          </button>
        </div>
      )}

      {/* Main Dual-Layer 3D WebGL & 2D Scientific Canvas Viewport */}
      <ErrorBoundary scopeLabel="3D Microscope" theme={theme} compact>
        <MicroscopeCanvas
          physicsEngine={physicsEngineRef.current}
          metabolicState={metabolicState}
          immuneEngine={immuneEngineRef.current}
          geneticsInfo={{
            gfpActive: translationResult.mutationEffects.gfpActive,
            flagellinActive: translationResult.mutationEffects.flagellinActive,
            isSickleCell: translationResult.mutationEffects.isSickleCell,
            isThermostable: translationResult.mutationEffects.isThermostable
          }}
          zoomScale={zoomScale}
          activeMode={activeMode}
          theme={theme}
          onInspectOrganelle={handleOpenOrganelleInspector}
          cleavageFlashKey={cleavageFlashKey}
          cleavageRungIndex={cleavageRungIndex}
          opticalFilter={opticalFilter}
          onChangeOpticalFilter={setOpticalFilter}
          sliceEnabled={sliceEnabled}
          sliceAxis={sliceAxis}
          sliceOffset={sliceOffset}
          onToggleSlice={() => {
            setSliceEnabled((prev) => {
              const next = !prev;
              if (next && sliceOffset >= 0.99) {
                setSliceOffset(0.15);
              }
              return next;
            });
          }}
          onChangeSliceAxis={setSliceAxis}
          onChangeSliceOffset={setSliceOffset}
          onResetSlice={() => {
            setSliceOffset(1.0);
            setSliceEnabled(false);
          }}
          diagnosis={liveDiagnosis}
          bottomOffsetClass={canvasBottomOffsetClass}
          bottomOffsetStyle={bottomOffsetStyle}
          qualityMode={qualityMode}
          isHubOpen={isHubOpen}
          isPausedByModal={isPausedByModal}
        />
      </ErrorBoundary>

      {/* Clean Lab Hub Home Overlay (floats over the live orbiting 3D cell) */}
      <LabHubOverlay
        isOpen={isHubOpen}
        theme={theme}
        qualityMode={qualityMode}
        isMuted={isMuted}
        missionsCompletedCount={completedMissions.length}
        missionsTotalCount={MISSIONS.length}
        nextMissionTitle={nextIncompleteMission.title}
        dailyScenarioTitle={dailyScenario.title}
        dailyStreak={dailyProgress.currentStreak}
        dailyBestScore={dailyProgress.todayBestScore}
        bioDexCount={Object.keys(unlockedBioDex).length}
        bioDexTotal={BIODEX_ENTRIES.length}
        rememberLastMode={rememberLastMode}
        lastMode={lastMode}
        onToggleRememberLastMode={handleToggleRememberLastMode}
        onQuickResume={handleHubQuickResume}
        onPlayMissions={handleHubPlayMissions}
        onPlaySandbox={handleHubPlaySandbox}
        onPlayDnaLab={handleHubPlayDnaLab}
        onPlayDailyCrisis={handleHubPlayDailyCrisis}
        onOpenBioDex={handleOpenBioDex}
        onOpenScenarioStudio={handleOpenScenarioStudio}
        onOpenDiagrams={handleOpenAtlas}
        onPlayImmuneDefense={handleHubPlayImmune}
        onPlayTissueSwarm={handleHubPlayTissue}
        onOpenGuide={handleOpenGuide}
        onToggleTheme={handleToggleTheme}
        onToggleQuality={handleToggleQuality}
        onToggleMute={handleToggleMute}
      />

      {/* In-Game Side Drawers & Bottom Ribbon (hidden while Lab Hub is open) */}
      {!isHubOpen && (
        <>
          {/* Left Pipette & Environmental Toolbar */}
          <PipetteToolbar
            onInjectGlucose={handleInjectGlucose}
            onInjectOxygen={handleInjectOxygen}
            onInjectToxin={handleInjectToxin}
            onInjectAntibiotic={handleInjectAntibiotic}
            onDropVirion={handleDropVirion}
            onActivateCrispr={handleActivateCrispr}
            onSetTonicity={handleSetTonicity}
            onUpgradePumps={handleUpgradePumps}
            onSetHeatVent={handleSetHeatVent}
            activePumps={metabolicState.activePumps}
            theme={theme}
            hints={pipetteHints}
            isCollapsed={isMobile ? mobileDrawer !== 'pipettes' : desktopPipettesCollapsed}
            onToggleCollapse={handleTogglePipettesCollapse}
            isMobile={isMobile}
          />

          {/* Right Bio-Telemetry HUD */}
          <BioTelemetryHUD
            metabolicState={metabolicState}
            immuneState={immuneState}
            geneticsInfo={geneticsHudInfo}
            isBurst={isBurst}
            isApoptotic={isApoptotic}
            onInduceMitosis={handleInduceMitosis}
            onToggleCyclePause={handleToggleCyclePause}
            theme={theme}
            isCollapsed={isMobile ? mobileDrawer !== 'telemetry' : desktopTelemetryCollapsed}
            onToggleCollapse={handleToggleTelemetryCollapse}
            isMobile={isMobile}
          />

          {/* Bottom Genetic Transcription & Codon Reading Ribbon */}
          <CodonSequenceRibbon
            activeGeneId={activeGeneId}
            onSelectGene={handleSelectGene}
            mRnaSequence={mRnaSequence}
            onUpdateMRna={handleUpdateMRna}
            translationResult={translationResult}
            theme={theme}
            isExpanded={isCodonRibbonExpanded}
            onToggleExpanded={(exp) => setIsCodonRibbonExpanded(exp)}
            isMobile={isMobile}
          />
        </>
      )}

      {/* 3-Step Interactive Onboarding Walkthrough (never overlaps open modals) */}
      <OnboardingTour
        isOpen={
          isOnboardingOpen &&
          (isManualGuideOpen || !isHubOpen) &&
          !isMissionModalOpen &&
          !isDailyModalOpen &&
          !isBioDexOpen &&
          !isScenarioStudioOpen &&
          !isAtlasModalOpen &&
          !isPaywallOpen &&
          !isOrganelleModalOpen &&
          !isTelemetryOpen &&
          !isProteinFoldOpen &&
          !isCrisprModalOpen &&
          !isAutopsyOpen
        }
        onComplete={() => {
          setIsOnboardingOpen(false);
          setIsManualGuideOpen(false);
        }}
        theme={theme}
        dir={dir}
        labels={t.onboarding}
      />

      <Suspense fallback={null}>
        {/* Gamified Challenges Selector & Victory Modal */}
        <MissionModal
          isOpen={isMissionModalOpen}
          onClose={() => {
            setIsMissionModalOpen(false);
            if (isMissionCompleted) {
              void adManager.showInterstitialIfReady(hasProAccess, {
                force: true,
                reason: 'mission_complete',
              });
            } else {
              void adManager.showInterstitialIfReady(hasProAccess, {
                reason: 'mission_modal_close',
              });
            }
          }}
          activeMissionId={activeMissionId}
          onSelectMission={handleSelectMission}
          isMissionCompleted={isMissionCompleted}
          missionProgressPercent={missionProgressPercent}
          missionStatusMessage={missionStatusMessage}
          theme={theme}
        />

        {/* Biological Diagrams & Anatomical Atlas Modal */}
        <BiologicalDiagramsModal
          isOpen={isAtlasModalOpen}
          onClose={() => setIsAtlasModalOpen(false)}
          theme={theme}
        />

        {/* University & Medical Grade Organelle Inspector Modal */}
        <OrganelleInspectorModal
          isOpen={isOrganelleModalOpen}
          onClose={() => {
            setIsOrganelleModalOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'organelle_close',
            });
          }}
          selectedOrganelleId={selectedOrganelleForInspection}
          onSelectOrganelle={(id) => {
            if (!FREE_TIER_LIMITS.FREE_ORGANELLE_IDS.includes(id) && !hasProAccess) {
              openPaywall(`Unlock ${id.toUpperCase()} Deep-Dive Biochemistry with BioCraft Pro`);
              return;
            }
            setSelectedOrganelleForInspection(id);
          }}
          onExecuteSimulationAction={handleExecuteOrganelleAction}
          theme={theme}
        />

        {/* BioCraft Pro Subscription & Rewarded Ad Pass Modal */}
        <PaywallModal theme={theme} />

        {/* Post-Mortem Forensic Autopsy Modal */}
        <AutopsyModal
          isOpen={isAutopsyOpen}
          report={autopsyReport}
          onRevive={handleReset}
          onClose={() => {
            setIsAutopsyOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              force: true,
              reason: 'autopsy_close',
            });
          }}
          theme={theme}
        />

        {/* Bio-Dex Strain Encyclopedia Modal */}
        <BioDexModal
          isOpen={isBioDexOpen}
          onClose={() => {
            setIsBioDexOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'biodex_close',
            });
          }}
          unlockedMap={unlockedBioDex}
          theme={theme}
        />

        {/* Daily Bio-Crisis Challenge Modal */}
        <DailyChallengeModal
          isOpen={isDailyModalOpen}
          onClose={() => {
            setIsDailyModalOpen(false);
            if (dailyResult !== null) {
              void adManager.showInterstitialIfReady(hasProAccess, {
                force: true,
                reason: 'daily_complete',
              });
            } else {
              void adManager.showInterstitialIfReady(hasProAccess, {
                reason: 'daily_modal_close',
              });
            }
          }}
          scenario={dailyScenario}
          progress={dailyProgress}
          lastResult={dailyResult}
          isChallengeActive={isDailyActive}
          onStartChallenge={handleStartDailyChallenge}
          theme={theme}
        />

        {/* Experiment Time-Lapse Telemetry & Replay Modal */}
        <TelemetryReplayModal
          isOpen={isTelemetryOpen}
          onClose={() => {
            setIsTelemetryOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'telemetry_close',
            });
          }}
          recorder={telemetryRecorderRef.current}
          theme={theme}
        />

        {/* Phase 3: 3D Protein Folding & Misfolding Studio */}
        <ProteinFoldModal
          isOpen={isProteinFoldOpen}
          onClose={() => {
            setIsProteinFoldOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'protein_fold_close',
            });
          }}
          polypeptide={translationResult.polypeptide}
          activeGeneId={activeGeneId}
          liveTemperature={metabolicState.temperature}
          livePh={metabolicState.intracellularPh}
          isSickleCell={translationResult.mutationEffects.isSickleCell}
          isThermostable={translationResult.mutationEffects.isThermostable}
          theme={theme}
        />

        {/* Phase 3: Custom CRISPR-Cas9 gRNA Workbench */}
        <CrisprDesignerModal
          isOpen={isCrisprModalOpen}
          onClose={() => {
            setIsCrisprModalOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'crispr_close',
            });
          }}
          mRnaSequence={mRnaSequence}
          onExecuteCleavage={handleExecuteCrisprCleavage}
          theme={theme}
        />

        {/* Phase 3: Custom Scenario Studio, Lab Codes & Printable Report Export */}
        <ScenarioStudioModal
          isOpen={isScenarioStudioOpen}
          onClose={() => {
            setIsScenarioStudioOpen(false);
            void adManager.showInterstitialIfReady(hasProAccess, {
              reason: 'scenario_studio_close',
            });
          }}
          initialScenario={activeCustomScenario || DEFAULT_CUSTOM_SCENARIO}
          onLaunchScenario={handleLaunchCustomScenario}
          reportData={buildExperimentReport({
            title: activeCustomScenario?.title || MISSIONS.find((m) => m.id === activeMissionId)?.title || 'BioCraft Cellular Experiment',
            scenario: activeCustomScenario || DEFAULT_CUSTOM_SCENARIO,
            metabolic: metabolicState,
            immune: immuneState,
            activeGeneId,
            mRnaSequence,
            polypeptideChain: translationResult.polypeptide.map((a) => a.code3).join('-'),
            foldingStability: GeneticsEngine.computeProteinFolding(
              translationResult.polypeptide,
              metabolicState.temperature,
              metabolicState.intracellularPh,
              translationResult.mutationEffects.isSickleCell,
              translationResult.mutationEffects.isThermostable
            ).stability,
            foldingStatus: GeneticsEngine.computeProteinFolding(
              translationResult.polypeptide,
              metabolicState.temperature,
              metabolicState.intracellularPh,
              translationResult.mutationEffects.isSickleCell,
              translationResult.mutationEffects.isThermostable
            ).status,
            traitsUnlocked: Object.keys(unlockedBioDex),
            bioPilotSummary: `${liveDiagnosis.condition} — ${liveDiagnosis.recommendedAction}`
          })}
          theme={theme}
        />
      </Suspense>
    </div>
  );
};
