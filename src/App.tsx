/**
 * App.tsx
 * MicroCraft: The Cellular Biology & Genetics Sandbox
 * Production-Grade Master Orchestration Component
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import confetti from 'canvas-confetti';
import { CellPhysicsEngine } from './engine/CellPhysicsEngine';
import { MetabolicSimulator, MetabolicState } from './engine/MetabolicSimulator';
import { ImmuneSystemEngine, ImmuneState, TissueState } from './engine/ImmuneSystemEngine';
import { GeneticsEngine, PRESET_GENES, DonorRepairTemplate } from './engine/GeneticsTranslator';
import { audioSynth } from './engine/OrganicAudioSynth';
import { MISSIONS } from './engine/GameMissions';
import {
  BIODEX_ENTRIES,
  BioDexEntry,
  loadUnlockedBioDex,
  saveUnlockedBioDex,
  evaluateBioDex
} from './engine/BioDexRegistry';
import {
  getDailyScenario,
  loadDailyProgress,
  recordDailyCompletion,
  calculateChallengeScore,
  ActiveChallengeMetrics,
  DailyProgressStore
} from './engine/DailyChallengeEngine';
import { TelemetryRecorder } from './engine/TelemetryRecorder';

import { MicroscopeCanvas } from './components/MicroscopeCanvas';
import { TopControlBar, SimulationMode } from './components/TopControlBar';
import { PipetteToolbar } from './components/PipetteToolbar';
import { BioTelemetryHUD } from './components/BioTelemetryHUD';
import { CodonSequenceRibbon } from './components/CodonSequenceRibbon';
import { MissionModal } from './components/MissionModal';
import { BiologicalDiagramsModal } from './components/BiologicalDiagramsModal';
import { OrganelleInspectorModal, OrganelleId } from './components/OrganelleInspectorModal';
import { BioDexModal } from './components/BioDexModal';
import { DailyChallengeModal, DailyChallengeResultSummary } from './components/DailyChallengeModal';
import { TelemetryReplayModal } from './components/TelemetryReplayModal';
import { PaywallModal } from './components/PaywallModal';
import { AutopsyModal } from './components/AutopsyModal';
import { TissueCommandStrip } from './components/TissueCommandStrip';
import { ProteinFoldModal } from './components/ProteinFoldModal';
import { CrisprDesignerModal } from './components/CrisprDesignerModal';
import { ScenarioStudioModal } from './components/ScenarioStudioModal';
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
import { OpticalFilterMode, SliceAxis, GraphicsQualityMode } from './engine/Bio3DRenderer';
import { diagnoseCell, generateAutopsyReport, AutopsyReport } from './engine/BioPilotDiagnostics';
import { OnboardingTour, ONBOARDING_STORAGE_KEY } from './components/OnboardingTour';
import { useLanguage } from './context/LanguageContext';

export const App: React.FC = () => {
  const { hasProAccess, openPaywall } = useSubscription();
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

  const handleToggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('microcraft_theme', next);
      return next;
    });
  };

  // Graphics Quality Mode ('eco' default on mobile/touch/Capacitor Android, 'high' on desktop)
  const [qualityMode, setQualityMode] = useState<GraphicsQualityMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('biocraft_graphics_quality');
      if (saved === 'eco' || saved === 'high') return saved;
      const isTouchOrMobile =
        Capacitor.isNativePlatform() ||
        window.innerWidth < 768 ||
        'ontouchstart' in window;
      return isTouchOrMobile ? 'eco' : 'high';
    }
    return 'high';
  });

  const handleToggleQuality = () => {
    setQualityMode((prev) => {
      const next: GraphicsQualityMode = prev === 'eco' ? 'high' : 'eco';
      try {
        localStorage.setItem('biocraft_graphics_quality', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // 3-Step FTUE Onboarding Tour State
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return !localStorage.getItem(ONBOARDING_STORAGE_KEY);
      } catch {
        return false;
      }
    }
    return false;
  });

  // Biological Dynamic State (Synced from engines for React rendering)
  const [metabolicState, setMetabolicState] = useState<MetabolicState>(
    metabolicSimulatorRef.current.getState()
  );
  const [immuneState, setImmuneState] = useState<ImmuneState>(
    immuneEngineRef.current.state
  );
  const [isBurst, setIsBurst] = useState<boolean>(false);
  const [isApoptotic, setIsApoptotic] = useState<boolean>(false);

  // Phase 2: Bio-Dex Encyclopedia State
  const [isBioDexOpen, setIsBioDexOpen] = useState<boolean>(false);
  const [unlockedBioDex, setUnlockedBioDex] = useState<Record<string, string>>(() => loadUnlockedBioDex());
  const unlockedBioDexRef = useRef<Record<string, string>>(unlockedBioDex);
  const [discoveryToast, setDiscoveryToast] = useState<BioDexEntry | null>(null);
  const optimalHomeostasisSecRef = useRef<number>(0);
  const lowO2SecRef = useRef<number>(0);
  const crisprEditsCountRef = useRef<number>(0);

  // Phase 2: Daily Bio-Crisis Challenge State
  const [isDailyModalOpen, setIsDailyModalOpen] = useState<boolean>(false);
  const [dailyScenario] = useState(() => getDailyScenario());
  const [dailyProgress, setDailyProgress] = useState<DailyProgressStore>(() => loadDailyProgress());
  const [isDailyActive, setIsDailyActive] = useState<boolean>(false);
  const [dailyResult, setDailyResult] = useState<DailyChallengeResultSummary | null>(null);
  const dailyMetricsRef = useRef<ActiveChallengeMetrics>({
    elapsedSec: 0,
    atpSum: 0,
    atpSamples: 0,
    pipetteActionsUsed: 0,
    acidosisSeconds: 0,
    hypoxiaSeconds: 0,
  });
  const [dailyHud, setDailyHud] = useState<{ elapsedSec: number; pipettesUsed: number; liveScore: number }>({
    elapsedSec: 0,
    pipettesUsed: 0,
    liveScore: 0,
  });

  // Phase 2: Telemetry Replay Modal State
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(false);

  // Phase 3: Tissue Swarm, Protein Fold, CRISPR Workbench & Scenario Studio State
  const [tissueState, setTissueState] = useState<TissueState>(immuneEngineRef.current.tissueState);
  const [isProteinFoldOpen, setIsProteinFoldOpen] = useState<boolean>(false);
  const [isCrisprModalOpen, setIsCrisprModalOpen] = useState<boolean>(false);
  const [isScenarioStudioOpen, setIsScenarioStudioOpen] = useState<boolean>(false);
  const [cleavageFlashKey, setCleavageFlashKey] = useState<number>(0);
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

  // Responsive Drawer Coordination (Guarantees zero overlap on mobile/desktop)
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  });
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'pipettes' | 'telemetry'>('none');
  const [desktopPipettesCollapsed, setDesktopPipettesCollapsed] = useState<boolean>(false);
  const [desktopTelemetryCollapsed, setDesktopTelemetryCollapsed] = useState<boolean>(false);
  const [isCodonRibbonExpanded, setIsCodonRibbonExpanded] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth >= 768 : false;
  });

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

  const handleSelectSimulationMode = (mode: SimulationMode) => {
    if (mode === 'immune_defense' && !hasProAccess) {
      openPaywall('Unlock Immune Defense Warfare Mode with BioCraft Pro');
      return;
    }

    setActiveMode(mode);
    if (mode === 'dna_lab') {
      setZoomScale(1000);
      setIsCodonRibbonExpanded(true);
    } else if (mode === 'sandbox') {
      setZoomScale(100);
      if (isMobile) setIsCodonRibbonExpanded(false);
    } else if (mode === 'immune_defense') {
      setZoomScale(60);
      if (isMobile) setIsCodonRibbonExpanded(false);
      if (immuneEngineRef.current.state.virionsExtracellular.length === 0) {
        for (let i = 0; i < 15; i++) {
          immuneEngineRef.current.spawnVirion(i % 2 === 0 ? 'coronavirus' : 'bacteriophage');
        }
      }
    } else if (mode === 'tissue_swarm') {
      setZoomScale(100);
      if (isMobile) setIsCodonRibbonExpanded(false);
      if (immuneEngineRef.current.tissueState.virions.length === 0) {
        immuneEngineRef.current.dropPathogenOutbreak(35, -25, 8);
      }
      setTissueState({ ...immuneEngineRef.current.tissueState });
    }
  };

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
  const [isMissionCompleted, setIsMissionCompleted] = useState<boolean>(false);
  const [missionProgressPercent, setMissionProgressPercent] = useState<number>(0);
  const [missionStatusMessage, setMissionStatusMessage] = useState<string>('Initializing objective...');
  const missionElapsedSecRef = useRef<number>(0);

  // Initialize Genetics translation when mRNA changes
  const handleUpdateMRna = useCallback((newMRna: string) => {
    setMRnaSequence(newMRna);
    const result = GeneticsEngine.translateMRna(newMRna);
    setTranslationResult(result);
    crisprEditsCountRef.current += 1;
    telemetryRecorderRef.current.addEvent('CRISPR Cut', 'mRNA Codon Edited');
  }, []);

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
  }, [hasProAccess, openPaywall]);

  // Execute Custom CRISPR-Cas9 Cleavage & HDR Repair
  const handleExecuteCrisprCleavage = useCallback(
    (payload: {
      donor: DonorRepairTemplate;
      onTargetEfficiency: number;
      offTargetRisk: number;
      offTargetTriggered: boolean;
      gRnaSequence: string;
    }) => {
      crisprEditsCountRef.current += 1;
      setCleavageFlashKey((k) => k + 1);
      setActiveGeneId(payload.donor.geneId);
      const splicedMRna = GeneticsEngine.transcribeDnaToMRna(payload.donor.dnaTemplate);
      setMRnaSequence(splicedMRna);
      setTranslationResult(GeneticsEngine.translateMRna(splicedMRna));

      if (payload.offTargetTriggered) {
        metabolicSimulatorRef.current.injectToxin(12);
      }
    },
    []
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

    const liveDiagnosis = diagnoseCell(metabolicState, immuneState, isBurst);
  const isNativeBannerActive = !hasProAccess && Capacitor.isNativePlatform();
  const canvasBottomOffsetClass = isCodonRibbonExpanded
    ? !isNativeBannerActive
      ? 'bottom-[206px] sm:bottom-[184px]'
      : 'bottom-[252px] sm:bottom-[230px]'
    : !isNativeBannerActive
    ? 'bottom-[74px]'
    : 'bottom-[122px]';

  return () => {
      window.removeEventListener('pointerdown', handleFirstTouch);
      window.removeEventListener('keydown', handleFirstTouch);
      audioSynth.stopAmbientHum();
    };
  }, []);

  // Set audio mute & haptic preference
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioSynth.setMuted(nextMuted);
    hapticService.setEnabled(!nextMuted);
  };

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
    }, 600);
    const liveDiagnosis = diagnoseCell(metabolicState, immuneState, isBurst);
  const isNativeBannerActive = !hasProAccess && Capacitor.isNativePlatform();
  const canvasBottomOffsetClass = isCodonRibbonExpanded
    ? !isNativeBannerActive
      ? 'bottom-[206px] sm:bottom-[184px]'
      : 'bottom-[252px] sm:bottom-[230px]'
    : !isNativeBannerActive
    ? 'bottom-[74px]'
    : 'bottom-[122px]';

  return () => window.clearTimeout(timer);
  }, [isBurst]);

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
    optimalHomeostasisSecRef.current = 0;
    lowO2SecRef.current = 0;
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
    adManager.showInterstitialIfReady(hasProAccess);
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
    dailyMetricsRef.current = {
      elapsedSec: 0,
      atpSum: 0,
      atpSamples: 0,
      pipetteActionsUsed: 0,
      acidosisSeconds: 0,
      hypoxiaSeconds: 0,
    };
    setDailyHud({ elapsedSec: 0, pipettesUsed: 0, liveScore: 0 });
    setDailyResult(null);
    setIsDailyActive(true);
    setIsBurst(false);
    setIsApoptotic(false);
    setIsAutopsyOpen(false);
    setAutopsyReport(null);
    setIsPaused(false);
    setMetabolicState(metabolicSimulatorRef.current.getState());
    setImmuneState({ ...immuneEngineRef.current.state });
    audioSynth.playNucleotideClick('G');
  }, [dailyScenario]);

  const trackPipetteAction = useCallback(() => {
    if (isDailyActive) {
      dailyMetricsRef.current.pipetteActionsUsed += 1;
    }
  }, [isDailyActive]);

  // Switch Mission
  const handleSelectMission = useCallback((missionId: number) => {
    if (!FREE_TIER_LIMITS.FREE_MISSION_IDS.includes(missionId) && !hasProAccess) {
      openPaywall(`Unlock Mission ${missionId} & all 5 Bio-Engineering Challenges with BioCraft Pro`);
      return;
    }
    setActiveMissionId(missionId);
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

  // Main 60 FPS Biological Simulation Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let tickCount = 0;

    const simLoop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPaused) {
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

        if (metabolicResult.atpProduced > 1.2 && Math.random() < 0.08) {
          audioSynth.playAtpChime(1.0);
        }

        if (metabolicResult.didCompleteMitosis) {
          audioSynth.playMitosisCelebration();
          telemetryRecorderRef.current.addEvent('Mitosis', 'Cytokinesis Division Complete');
          try {
            confetti({ particleCount: 70, spread: 65, origin: { y: 0.55 } });
          } catch {
            // Ignore headless canvas confetti errors
          }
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

        // 4. Update Mission, Bio-Dex & Daily Challenge Evaluation every 10 frames
        tickCount++;
        if (tickCount % 10 === 0) {
          const stepSec = dt * 10 * speed;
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
              try {
                confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
              } catch {
                // Ignore headless confetti error
              }
            }
          }

          // Bio-Dex timers & live evaluation
          if (
            !physicsEngineRef.current.isBurst &&
            !physicsEngineRef.current.isApoptotic &&
            curMetabolic.atp >= 85 &&
            curMetabolic.intracellularPh >= 7.25 &&
            curMetabolic.intracellularPh <= 7.50
          ) {
            optimalHomeostasisSecRef.current += stepSec;
          } else {
            optimalHomeostasisSecRef.current = 0;
          }

          if (
            !physicsEngineRef.current.isBurst &&
            !physicsEngineRef.current.isApoptotic &&
            curMetabolic.oxygen < 15
          ) {
            lowO2SecRef.current += stepSec;
          } else {
            lowO2SecRef.current = 0;
          }

          const newlyUnlocked = evaluateBioDex(
            {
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
              optimalHomeostasisSeconds: optimalHomeostasisSecRef.current,
              lowO2Seconds: lowO2SecRef.current,
              crisprEditsCount: crisprEditsCountRef.current,
            },
            unlockedBioDexRef.current
          );

          if (newlyUnlocked.length > 0) {
            const nowIso = new Date().toISOString();
            const nextMap = { ...unlockedBioDexRef.current };
            for (const entry of newlyUnlocked) {
              nextMap[entry.id] = nowIso;
            }
            unlockedBioDexRef.current = nextMap;
            setUnlockedBioDex(nextMap);
            saveUnlockedBioDex(nextMap);
            setDiscoveryToast(newlyUnlocked[0]);
            audioSynth.playMitosisCelebration();
            try {
              confetti({ particleCount: 85, spread: 75, origin: { y: 0.7 } });
            } catch {
              // Ignore headless canvas confetti errors
            }
          }

          // Daily Bio-Crisis Challenge live grading
          if (isDailyActive) {
            const m = dailyMetricsRef.current;
            m.elapsedSec += stepSec;
            m.atpSum += curMetabolic.atp;
            m.atpSamples += 1;
            if (curMetabolic.intracellularPh < 7.12) m.acidosisSeconds += stepSec;
            if (curMetabolic.oxygen < 20) m.hypoxiaSeconds += stepSec;

            const cellDead = physicsEngineRef.current.isBurst || physicsEngineRef.current.isApoptotic;
            const liveEval = calculateChallengeScore(dailyScenario, m, !cellDead);
            setDailyHud({
              elapsedSec: m.elapsedSec,
              pipettesUsed: m.pipetteActionsUsed,
              liveScore: liveEval.score,
            });

            if (cellDead || m.elapsedSec >= dailyScenario.targetDurationSec) {
              const didSurvive = !cellDead;
              const finalEval = calculateChallengeScore(dailyScenario, m, didSurvive);
              setIsDailyActive(false);
              setDailyResult({
                score: finalEval.score,
                rank: finalEval.rank,
                avgAtp: finalEval.avgAtp,
                elapsedSec: m.elapsedSec,
                pipetteActionsUsed: m.pipetteActionsUsed,
                didSurvive,
              });
              if (didSurvive) {
                const updatedStore = recordDailyCompletion(
                  dailyScenario,
                  finalEval.score,
                  finalEval.rank
                );
                setDailyProgress(updatedStore);
                audioSynth.playMitosisCelebration();
                try {
                  confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
                } catch {
                  // Ignore headless canvas confetti errors
                }
              }
              setIsDailyModalOpen(true);
            }
          }

          // Mission checking
          const nextMissionElapsed = missionElapsedSecRef.current + dt * 10;
          missionElapsedSecRef.current = nextMissionElapsed;
          const currentMission = MISSIONS.find(m => m.id === activeMissionId);
          if (currentMission && !isMissionCompleted) {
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
            }
          }
        }
      }

      animId = requestAnimationFrame(simLoop);
    };

    animId = requestAnimationFrame(simLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [
    isPaused,
    speed,
    activeMode,
    translationResult,
    activeMissionId,
    isMissionCompleted,
    isDailyActive,
    dailyScenario,
    activeCustomScenario
  ]);


  const liveDiagnosis = diagnoseCell(metabolicState, immuneState, isBurst);
  const isNativeBannerActive = !hasProAccess && Capacitor.isNativePlatform();
  const canvasBottomOffsetClass = isCodonRibbonExpanded
    ? !isNativeBannerActive
      ? 'bottom-[206px] sm:bottom-[184px]'
      : 'bottom-[252px] sm:bottom-[230px]'
    : !isNativeBannerActive
    ? 'bottom-[74px]'
    : 'bottom-[122px]';

  return (
    <div className={`relative w-screen h-screen overflow-hidden font-sans transition-colors duration-300 ${
      theme === 'dark' ? 'bg-[#030712] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
    }`}>
      {/* Top Orchestrator Control Bar */}
      <TopControlBar
        activeMode={activeMode}
        onSelectMode={handleSelectSimulationMode}
        speed={speed}
        onSetSpeed={(nextSpeed) => {
          if (!FREE_TIER_LIMITS.FREE_SPEEDS.includes(nextSpeed) && !hasProAccess) {
            openPaywall('Unlock High-Speed 2× Simulation with BioCraft Pro');
            return;
          }
          setSpeed(nextSpeed);
        }}
        isPaused={isPaused}
        onTogglePause={() => setIsPaused(!isPaused)}
        zoomScale={zoomScale}
        onSetZoom={setZoomScale}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onReset={handleReset}
        onOpenMissions={() => setIsMissionModalOpen(true)}
        onOpenAtlas={() => {
          if (!hasProAccess) {
            openPaywall('Unlock the Complete Biological Diagrams & Anatomical Atlas with BioCraft Pro');
            return;
          }
          setIsAtlasModalOpen(true);
        }}
        onOpenOrganelles={() => handleOpenOrganelleInspector('mitochondria')}
        onOpenBioDex={() => setIsBioDexOpen(true)}
        onOpenDailyChallenge={() => setIsDailyModalOpen(true)}
        onOpenTelemetry={() => setIsTelemetryOpen(true)}
        onOpenProteinFold={() => setIsProteinFoldOpen(true)}
        onOpenCrispr={() => setIsCrisprModalOpen(true)}
        onOpenScenarioStudio={() => setIsScenarioStudioOpen(true)}
        bioDexCount={Object.keys(unlockedBioDex).length}
        bioDexTotal={BIODEX_ENTRIES.length}
        dailyStreak={dailyProgress.currentStreak}
        isDailyActive={isDailyActive}
        activeMissionTitle={MISSIONS.find(m => m.id === activeMissionId)?.title}
        missionProgress={missionProgressPercent}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenGuide={() => setIsOnboardingOpen(true)}
        qualityMode={qualityMode}
        onToggleQuality={handleToggleQuality}
      />

      {/* Daily Bio-Crisis Live Floating Objective Bar */}
      {isDailyActive && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-35 flex items-center gap-3 px-4 py-1.5 rounded-2xl border backdrop-blur-md shadow-xl text-xs font-mono ${
            theme === 'dark'
              ? 'bg-slate-950/90 border-amber-400/50 text-amber-200'
              : 'bg-white/95 border-amber-500 text-slate-900'
          }`}
        >
          <span className="font-extrabold text-amber-400">{dailyScenario.title}</span>
          <span className="text-slate-400">|</span>
          <span>
            {dailyHud.elapsedSec.toFixed(1)}s / {dailyScenario.targetDurationSec}s
          </span>
          <span className="text-slate-400">|</span>
          <span>
            Pipettes: {dailyHud.pipettesUsed}/{dailyScenario.pipettePar}
          </span>
          <span className="text-slate-400">|</span>
          <span className="font-bold text-cyan-400">{dailyHud.liveScore} pts</span>
        </div>
      )}

      {/* Multi-Cell Tissue & Macrophage Swarm HUD */}
      {activeMode === 'tissue_swarm' && (
        <TissueCommandStrip
          tissueState={tissueState}
          onDeployMacrophages={() => {
            immuneEngineRef.current.deployTissueMacrophages(2);
            setTissueState({ ...immuneEngineRef.current.tissueState });
          }}
          onTriggerInterferon={() => {
            immuneEngineRef.current.triggerInterferonWave();
            setTissueState({ ...immuneEngineRef.current.tissueState });
          }}
          onDropOutbreak={() => {
            immuneEngineRef.current.dropPathogenOutbreak(undefined, undefined, 12);
            setTissueState({ ...immuneEngineRef.current.tissueState });
          }}
          onResetTissue={() => {
            immuneEngineRef.current.resetTissue();
            setTissueState({ ...immuneEngineRef.current.tissueState });
          }}
          theme={theme}
        />
      )}

      {/* Custom Scenario Live Objective Pill */}
      {activeCustomScenario && customScenarioStatus && !isDailyActive && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-35 flex items-center gap-2.5 px-3.5 py-1 rounded-2xl border backdrop-blur-md shadow-xl text-xs font-mono ${
            customScenarioStatus.isCompleted
              ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
              : theme === 'dark'
              ? 'bg-slate-950/90 border-cyan-400/50 text-cyan-200'
              : 'bg-white/95 border-cyan-500 text-slate-900'
          }`}
        >
          <span className="font-extrabold">{activeCustomScenario.title}</span>
          <span>·</span>
          <span>{customScenarioStatus.statusMessage}</span>
          <span className="font-bold text-emerald-400">{customScenarioStatus.progressPercent}%</span>
          <button
            onClick={() => setActiveCustomScenario(null)}
            className="ml-1 text-slate-400 hover:text-white"
            title="Dismiss Custom Mission"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bio-Dex Discovery Toast */}
      {discoveryToast && (
        <div
          className={`fixed ${
            isOnboardingOpen ? 'top-20 right-4' : 'bottom-24 sm:bottom-28 right-4'
          } z-50 max-w-xs p-3.5 rounded-2xl border backdrop-blur-md shadow-2xl flex flex-col gap-2 animate-fade-in ${
            theme === 'dark'
              ? 'bg-slate-950/95 border-emerald-400/60 text-slate-100'
              : 'bg-white/95 border-emerald-500 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-emerald-400">
              New Strain Unlocked!
            </span>
            <button
              onClick={() => setDiscoveryToast(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              ✕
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
            View in Bio-Dex
          </button>
        </div>
      )}

      {/* Main Dual-Layer 3D WebGL & 2D Scientific Canvas Viewport */}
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
        qualityMode={qualityMode}
      />

      {/* Left Pipette & Environmental Toolbar */}
      <PipetteToolbar
        onInjectGlucose={() => {
          metabolicSimulatorRef.current.injectGlucose(30);
          telemetryRecorderRef.current.addEvent('Glucose Drop', '+30 mg/dL Glucose');
          trackPipetteAction();
        }}
        onInjectOxygen={() => {
          metabolicSimulatorRef.current.injectOxygen(25);
          trackPipetteAction();
        }}
        onInjectToxin={() => {
          metabolicSimulatorRef.current.injectToxin(20);
          trackPipetteAction();
        }}
        onInjectAntibiotic={() => {
          immuneEngineRef.current.emitAntibodies(6);
          immuneEngineRef.current.boostAntibodyProduction(1.5);
          trackPipetteAction();
        }}
        onDropVirion={(type) => {
          for (let i = 0; i < 5; i++) {
            immuneEngineRef.current.spawnVirion(type);
          }
          telemetryRecorderRef.current.addEvent('Virus Spawn', `5× ${type}`);
          trackPipetteAction();
        }}
        onActivateCrispr={() => {
          handleSelectSimulationMode('dna_lab');
        }}
        onSetTonicity={(tonicity) => {
          metabolicSimulatorRef.current.setEnvironmentalTonicity(tonicity);
          trackPipetteAction();
        }}
        onUpgradePumps={() => {
          metabolicSimulatorRef.current.upgradeIonPumps(5);
          trackPipetteAction();
        }}
        onSetHeatVent={() => {
          metabolicSimulatorRef.current.setTemperature(95);
          trackPipetteAction();
        }}
        activePumps={metabolicState.activePumps}
        theme={theme}
        isCollapsed={isMobile ? mobileDrawer !== 'pipettes' : desktopPipettesCollapsed}
        onToggleCollapse={(col) => {
          if (isMobile) {
            setMobileDrawer(col ? 'none' : 'pipettes');
          } else {
            setDesktopPipettesCollapsed(col);
          }
        }}
        isMobile={isMobile}
      />

      {/* Right Bio-Telemetry HUD */}
      <BioTelemetryHUD
        metabolicState={metabolicState}
        immuneState={immuneState}
        geneticsInfo={{
          gfpActive: translationResult.mutationEffects.gfpActive,
          flagellinActive: translationResult.mutationEffects.flagellinActive,
          isSickleCell: translationResult.mutationEffects.isSickleCell,
          isThermostable: translationResult.mutationEffects.isThermostable,
          polypeptideLength: translationResult.polypeptide.length,
          foldingStabilityScore: translationResult.foldingStabilityScore
        }}
        isBurst={isBurst}
        isApoptotic={isApoptotic}
        onInduceMitosis={() => metabolicSimulatorRef.current.induceMitosis()}
        onToggleCyclePause={() => metabolicSimulatorRef.current.toggleCyclePaused()}
        theme={theme}
        isCollapsed={isMobile ? mobileDrawer !== 'telemetry' : desktopTelemetryCollapsed}
        onToggleCollapse={(col) => {
          if (isMobile) {
            setMobileDrawer(col ? 'none' : 'telemetry');
          } else {
            setDesktopTelemetryCollapsed(col);
          }
        }}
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

      {/* Gamified Challenges Selector & Victory Modal */}
      <MissionModal
        isOpen={isMissionModalOpen}
        onClose={() => {
          setIsMissionModalOpen(false);
          if (isMissionCompleted && activeMissionId >= 2) {
            adManager.showInterstitialIfReady(hasProAccess);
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
        onClose={() => setIsOrganelleModalOpen(false)}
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

      {/* 3-Step Interactive Onboarding Walkthrough */}
      <OnboardingTour
        isOpen={isOnboardingOpen}
        onComplete={() => setIsOnboardingOpen(false)}
        theme={theme}
        dir={dir}
        labels={t.onboarding}
      />

      {/* Post-Mortem Forensic Autopsy Modal */}
      <AutopsyModal
        isOpen={isAutopsyOpen}
        report={autopsyReport}
        onRevive={handleReset}
        onClose={() => setIsAutopsyOpen(false)}
        theme={theme}
      />

      {/* Bio-Dex Strain Encyclopedia Modal */}
      <BioDexModal
        isOpen={isBioDexOpen}
        onClose={() => setIsBioDexOpen(false)}
        unlockedMap={unlockedBioDex}
        theme={theme}
      />

      {/* Daily Bio-Crisis Challenge Modal */}
      <DailyChallengeModal
        isOpen={isDailyModalOpen}
        onClose={() => setIsDailyModalOpen(false)}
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
        onClose={() => setIsTelemetryOpen(false)}
        recorder={telemetryRecorderRef.current}
        theme={theme}
      />

      {/* Phase 3: 3D Protein Folding & Misfolding Studio */}
      <ProteinFoldModal
        isOpen={isProteinFoldOpen}
        onClose={() => setIsProteinFoldOpen(false)}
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
        onClose={() => setIsCrisprModalOpen(false)}
        mRnaSequence={mRnaSequence}
        onExecuteCleavage={handleExecuteCrisprCleavage}
        theme={theme}
      />

      {/* Phase 3: Custom Scenario Studio, Lab Codes & Printable Report Export */}
      <ScenarioStudioModal
        isOpen={isScenarioStudioOpen}
        onClose={() => setIsScenarioStudioOpen(false)}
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
    </div>
  );
};
