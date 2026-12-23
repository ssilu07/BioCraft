/**
 * translations.ts
 * Multi-language dictionary for English (en), Arabic (ar, RTL), and Hindi (hi).
 */

export type LanguageCode = 'en' | 'ar' | 'hi';

export interface TranslationBundle {
  code: LanguageCode;
  name: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  nav: {
    cell: string;
    dna: string;
    immune: string;
    tissue: string;
    organelles: string;
    atlas: string;
    missions: string;
    biodex: string;
    daily: string;
    labSuite: string;
    guide: string;
    eco: string;
    high: string;
    pro: string;
    free: string;
    menu: string;
  };
  onboarding: {
    stepLabel: string;
    skip: string;
    back: string;
    next: string;
    startLab: string;
    steps: [
      { title: string; body: string; highlight: string },
      { title: string; body: string; highlight: string },
      { title: string; body: string; highlight: string }
    ];
  };
  pipette: {
    toolsButton: string;
    title: string;
    nutrients: string;
    glucose: string;
    oxygen: string;
    stressors: string;
    toxin: string;
    virus: string;
    defenseTonicity: string;
    antibodies: string;
    ionPumps: string;
    isotonic: string;
    hypotonic: string;
    hypertonic: string;
    heatVent: string;
  };
  telemetry: {
    telemetryButton: string;
    title: string;
    atpEnergy: string;
    cellPh: string;
    oxygen: string;
    glucose: string;
    temperature: string;
    osmolarity: string;
    cellCycle: string;
    induceMitosis: string;
    pauseCycle: string;
    resumeCycle: string;
  };
  bioPilot: {
    header: string;
    whatThisMeans: string;
    actionLabel: string;
    tipsByShortLabel: Record<string, string>;
  };
  missions: {
    modalTitle: string;
    modalSubtitle: string;
    activeLabel: string;
    completedLabel: string;
    items: Record<number, { title: string; description: string }>;
  };
  paywall: {
    allAccess: string;
    defaultReason: string;
    watchAdPass: string;
    watchingAd: string;
    buyLifetime: string;
    subscribeMonthly: string;
    connectingPlay: string;
    restorePurchases: string;
    features: string[];
  };
  autopsy: {
    badge: string;
    vitalsHeading: string;
    copied: string;
    closeLabel: string;
    reviveLabel: string;
    shareLabel: string;
  };
  biodex: {
    title: string;
    discoveredLabel: string;
    subtitle: string;
    closeLabel: string;
  };
  atlas: {
    title: string;
    subtitle: string;
    closeLabel: string;
    tabs: {
      cell: string;
      respiration: string;
      genetics: string;
      pathogens: string;
      osmosis: string;
    };
  };
  codon: {
    tapeShort: string;
    tapeFull: string;
    wildType: string;
    minimizeLabel: string;
    expandLabel: string;
  };
  crispr: {
    title: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    targetPam: string;
    closeLabel: string;
  };
  daily: {
    title: string;
    subtitle: string;
    streak: string;
    bestStreak: string;
    closeLabel: string;
  };
  organelleInspector: {
    title: string;
    closeLabel: string;
    simpleTitle: string;
    advancedTitle: string;
    simpleExplanations: Record<string, string>;
  };
  proteinFold: {
    title: string;
    activePolypeptide: string;
    residues: string;
    wildtypeGhost: string;
    hydrophobic: string;
    polar: string;
    charged: string;
    closeLabel: string;
    canvasLabel: string;
  };
  scenarioStudio: {
    title: string;
    subtitle: string;
    studioTab: string;
    reportTab: string;
    closeLabel: string;
  };
  telemetryReplay: {
    title: string;
    exportCsv: string;
    closeLabel: string;
  };
  tissue: {
    title: string;
    healthy: string;
    infected: string;
    cleared: string;
    macro: string;
    integrity: string;
    deployMacrophages: string;
    interferonWave: string;
    outbreak: string;
    resetTissue: string;
  };
  hub: {
    tagline: string;
    howToPlay: string;
    quickResume: string;
    rememberMode: string;
    completeLabel: string;
    unlockedLabel: string;
    streakLabel: string;
    bestLabel: string;
    nextLabel: string;
    modes: {
      missionsTitle: string;
      missionsDesc: string;
      sandboxTitle: string;
      sandboxDesc: string;
      dnaTitle: string;
      dnaDesc: string;
      dailyTitle: string;
      dailyDesc: string;
      biodexTitle: string;
      biodexDesc: string;
    };
    secondary: {
      studio: string;
      diagrams: string;
      pro: string;
      settings: string;
      immuneWarfare: string;
      tissueSwarm: string;
    };
    settingsTitle: string;
  };
  hud: {
    home: string;
    more: string;
    stats: string;
    optimal: string;
    warning: string;
    critical: string;
    zoom: string;
    speed: string;
    theme: string;
    light: string;
    dark: string;
    quality: string;
    audio: string;
    muted: string;
    reset: string;
    language: string;
    dismiss: string;
    viewMissions: string;
    proteinFold: string;
    crisprWorkbench: string;
    telemetryReplay: string;
    scenarioStudio: string;
    organelles: string;
    diagrams: string;
    upgradePro: string;
    proActive: string;
    close: string;
    allLabels: string;
    labelsOn: string;
    labelsOff: string;
    bioPilot: string;
    newStrain: string;
    viewInBioDex: string;
    pipettesLabel: string;
    modeSwitchLabel: string;
    resetView: string;
    metricSublabels: {
      atp: string;
      oxygen: string;
      ph: string;
      osmotic: string;
      deltaPsi: string;
    };
  };
  callouts: {
    nucTitle: string;
    nucSub: string;
    mitoTitle: string;
    mitoSub: string; // contains {rpm}
    golgiTitle: string;
    golgiSub: string;
    lysoTitle: string;
    lysoSub: string;
    erTitle: string;
    erSub: string;
    flagTitle: string;
    flagSub: string;
    dnaHelixTitle: string;
    dnaHelixSub: string;
    mrnaTitle: string;
    mrnaSub: string;
    ribosomeTitle: string;
    ribosomeSub: string;
    proteinTitle: string;
    proteinSub: string;
  };
  objectiveHints: {
    sandbox: string;
    dna_lab: string;
    tissue_swarm: string;
    immune_defense: string;
  };
  view: {
    viewButton: string;
    opticalMode: string;
    slicer: string;
    sliceCell: string;
    reset: string;
    bright: string;
    fluoro: string;
    phase: string;
    sem: string;
  };
  hints: {
    lowGlucose: string;
    lowOxygen: string;
    highToxin: string;
    lowPh: string;
    viralAlert: string;
    actionNeeded: string;
  };
  feedback: {
    glucose: string;
    oxygen: string;
    toxin: string;
    antibodies: string;
    virions: string;
    pumps: string;
    hypotonic: string;
    hypertonic: string;
    isotonic: string;
    heatVent: string;
    crispr: string;
    crisprCut: string;
    geneGfp: string;
    geneFla: string;
    geneHbb: string;
    geneSox: string;
    codonTemplate: string; // {old} {new} {aa1} {aa2} {stab}
    lowO2Tip: string;
    lowGlucoseTip: string;
    lowPhTip: string;
    viralTip: string;
    heatTip: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    code: 'en',
    name: 'English',
    nativeLabel: 'EN',
    dir: 'ltr',
    nav: {
      cell: 'Cell',
      dna: 'DNA',
      immune: 'Immune',
      tissue: 'Tissue',
      organelles: 'Organelles',
      atlas: 'Atlas',
      missions: 'Missions',
      biodex: 'Bio-Dex',
      daily: 'Daily',
      labSuite: 'Lab Suite',
      guide: 'Guide',
      eco: 'Eco',
      high: 'High',
      pro: 'Pro',
      free: 'Free',
      menu: 'Menu',
    },
    onboarding: {
      stepLabel: 'Quick Guide',
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      startLab: 'Start Lab',
      steps: [
        {
          title: 'Explore the 3D Cell',
          body: 'Drag to rotate, pinch/scroll or use 10× / 100× / 1000× zoom, and tap any organelle badge to inspect it.',
          highlight: '3D Viewport & Zoom',
        },
        {
          title: 'Use the Pipette Tools',
          body: 'Open Tools (left) to inject Glucose & Oxygen, or test Toxins & Tonicity, and watch Telemetry (right) react in real time.',
          highlight: 'Tools & Live Telemetry',
        },
        {
          title: 'Complete Missions & Unlock Bio-Dex',
          body: 'Open Missions to complete Mission 1 (Achieve Mitosis) and discover new strains in Bio-Dex.',
          highlight: 'Missions & Bio-Dex',
        },
      ],
    },
    pipette: {
      toolsButton: 'Tools',
      title: 'Pipette & Lab Tools',
      nutrients: 'Nutrients & Fuel',
      glucose: 'Glucose (+30)',
      oxygen: 'Oxygen (+25%)',
      stressors: 'Stressors & Pathogens',
      toxin: 'Toxin',
      virus: 'Virus',
      defenseTonicity: 'Defense & Tonicity',
      antibodies: 'Antibodies',
      ionPumps: 'Ion Pumps',
      isotonic: 'Isotonic',
      hypotonic: 'Hypotonic',
      hypertonic: 'Hypertonic',
      heatVent: '95°C Vent',
    },
    telemetry: {
      telemetryButton: 'Telemetry',
      title: 'Bio-Telemetry',
      atpEnergy: 'ATP Energy',
      cellPh: 'Intracellular pH',
      oxygen: 'Oxygen (O₂)',
      glucose: 'Glucose',
      temperature: 'Temperature',
      osmolarity: 'Osmolarity',
      cellCycle: 'Cell Cycle',
      induceMitosis: 'Induce Mitosis',
      pauseCycle: 'Pause Cycle',
      resumeCycle: 'Resume Cycle',
    },
    bioPilot: {
      header: 'BioPilot Diagnostics',
      whatThisMeans: 'What this means:',
      actionLabel: 'Action:',
      tipsByShortLabel: {},
    },
    missions: {
      modalTitle: 'BIOLOGICAL CHALLENGES & MISSIONS',
      modalSubtitle: 'Select a clinical or genetic engineering scenario to test your skills',
      activeLabel: 'ACTIVE',
      completedLabel: 'COMPLETED',
      items: {
        1: {
          title: 'Mission 1: Achieve Mitosis',
          description: 'Fuel the cell with Glucose & Oxygen to reach 100+ ATP and complete a healthy cell division.',
        },
        2: {
          title: 'Mission 2: Repair Sickle Cell Mutation',
          description: 'Inspect the HBB mRNA strand in DNA Lab and correct the E6V point mutation back to wild-type.',
        },
        3: {
          title: 'Mission 3: Survive Viral Outbreak',
          description: 'Defend the cell against incoming virions using Antibodies and Macrophage phagocytosis.',
        },
        4: {
          title: 'Mission 4: Survive Hypotonic Shock',
          description: 'Prevent osmotic membrane rupture by upgrading Ion Pumps or restoring Isotonic balance.',
        },
        5: {
          title: 'Mission 5: Engineer Thermophile',
          description: 'Activate the SOX thermostable gene and survive the 95°C hydrothermal vent environment.',
        },
      },
    },
    paywall: {
      allAccess: 'ALL ACCESS',
      defaultReason: 'Unlock the full cellular & genetics engineering lab',
      watchAdPass: 'Watch Ad · Free 15m Pro Pass',
      watchingAd: 'Loading Rewarded Ad...',
      buyLifetime: 'Buy Lifetime Pro · Unlock Everything',
      subscribeMonthly: 'Subscribe Monthly · Cancel Anytime',
      connectingPlay: 'Connecting to Google Play...',
      restorePurchases: 'Restore Purchases',
      features: [
        'All Pro Genes (HBB Sickle-Cell & SOX Extremophile) in DNA Lab',
        'Immune Defense Warfare Mode (Virions & Macrophages)',
        'Missions 3–5 Bio-Engineering Challenges (Missions 1–2 Free)',
        'All 8 Organelles in Deep-Dive Inspector (4 Free Included)',
        'Complete Anatomical & Cellular Diagrams Atlas',
        'High-Speed 2x & 5x Simulation + Extremophile 95°C Vent',
        '100% Ad-Free Experience (No Banners or Interstitials)',
      ],
    },
    autopsy: {
      badge: 'Forensic Autopsy',
      vitalsHeading: 'Final Vitals Snapshot at Cytolysis',
      copied: 'Autopsy Card Copied!',
      closeLabel: 'Close Autopsy Modal',
      reviveLabel: 'Revive & Retry',
      shareLabel: 'Share Report',
    },
    biodex: {
      title: 'Bio-Dex Encyclopedia',
      discoveredLabel: 'Discovered',
      subtitle: 'Discover rare phenotypes & extremophile strains in live simulation',
      closeLabel: 'Close Bio-Dex',
    },
    atlas: {
      title: 'Cellular Biology & Genetics Atlas',
      subtitle: 'Scientific Anatomical Diagrams & Biochemical Reaction Pathways',
      closeLabel: 'Close Biological Atlas',
      tabs: {
        cell: '1. Eukaryotic Cell',
        respiration: '2. Respiration & ATP',
        genetics: '3. Central Dogma',
        pathogens: '4. Viral Anatomy',
        osmosis: '5. Osmotic Tonicity',
      },
    },
    codon: {
      tapeShort: 'DNA:',
      tapeFull: 'DNA / mRNA Tape:',
      wildType: 'Wild-Type',
      minimizeLabel: 'Minimize Ribbon',
      expandLabel: 'Expand Ribbon',
    },
    crispr: {
      title: 'CRISPR-Cas9 gRNA Workbench & Off-Target Analyzer',
      subtitlePrefix: 'Scan',
      subtitleSuffix: 'PAM sites, tune 20-nt guide RNA, and splice Donor Repair Templates',
      targetPam: 'Target PAM Locus:',
      closeLabel: 'Close CRISPR Designer',
    },
    daily: {
      title: 'Daily Bio-Crisis',
      subtitle: 'Deterministic global daily scenario · Ranked efficiency grading',
      streak: 'Streak',
      bestStreak: 'Best Streak',
      closeLabel: 'Close Daily Challenge',
    },
    organelleInspector: {
      title: 'Organelle Deep-Dive Inspector',
      closeLabel: 'Close Organelle Inspector',
      simpleTitle: 'Simple Explanation (In 1 Line)',
      advancedTitle: 'Advanced Science Details',
      simpleExplanations: {
        mitochondria: "Think of it like the cell's power charger — it turns food & oxygen into ATP energy.",
        nucleus: "The cell's brain and DNA library — it stores genetic instructions and directs what the cell builds.",
        golgi: "The cell's post office — it packs proteins into tiny bubbles (vesicles) and ships them where needed.",
        er: "The cell's protein factory — ribosomes on its surface read DNA copies to build new proteins.",
        lysosome: "The cell's recycling & cleanup crew — acidic enzymes break down waste and worn-out parts.",
        membrane: "The cell's smart security gate — it controls what enters and leaves to keep water balanced.",
        virus: "A tiny hijacker — it sneaks into a cell and uses the cell's machines to make more viruses.",
        macrophage: "The immune system's patrol guard — it hunts, swallows, and digests invading viruses.",
      },
    },
    proteinFold: {
      title: '3D Protein Folding & Misfolding Studio',
      activePolypeptide: 'Active Polypeptide:',
      residues: 'residues',
      wildtypeGhost: 'Wildtype Ghost:',
      hydrophobic: 'Hydrophobic',
      polar: 'Polar',
      charged: 'Charged',
      closeLabel: 'Close Protein Folding Studio',
      canvasLabel: 'Interactive 3D protein folding viewport',
    },
    scenarioStudio: {
      title: 'Scenario Studio & Lab Report Suite',
      subtitle: 'Design custom missions, share BC1 Lab Codes, or export clinical experiment reports',
      studioTab: 'Scenario Studio',
      reportTab: 'Lab Report',
      closeLabel: 'Close Scenario Studio',
    },
    telemetryReplay: {
      title: 'Telemetry Time-Lapse & Replay',
      exportCsv: 'Export CSV',
      closeLabel: 'Close Telemetry Replay',
    },
    tissue: {
      title: 'Tissue Swarm',
      healthy: 'Healthy',
      infected: 'Infected',
      cleared: 'Cleared',
      macro: 'Macro',
      integrity: 'Integrity',
      deployMacrophages: 'Deploy Macrophages',
      interferonWave: 'Interferon Wave',
      outbreak: 'Outbreak',
      resetTissue: 'Reset Tissue',
    },
    hub: {
      tagline: 'Living 3D Cell & Genetics Lab',
      howToPlay: 'How to Play',
      quickResume: 'Resume',
      rememberMode: 'Remember last mode',
      completeLabel: 'Complete',
      unlockedLabel: 'Unlocked',
      streakLabel: 'Streak',
      bestLabel: 'Best',
      nextLabel: 'Next',
      modes: {
        missionsTitle: 'Play Missions',
        missionsDesc: 'Guided bio-engineering challenges',
        sandboxTitle: 'Free Sandbox',
        sandboxDesc: 'Build & experiment freely',
        dnaTitle: 'DNA / CRISPR Lab',
        dnaDesc: 'Gene editing & protein folding',
        dailyTitle: 'Daily Crisis',
        dailyDesc: 'Today’s ranked scenario',
        biodexTitle: 'Bio-Dex',
        biodexDesc: 'Strains & phenotypes',
      },
      secondary: {
        studio: 'Scenario Studio',
        diagrams: 'Diagrams',
        pro: 'Pro',
        settings: 'Settings',
        immuneWarfare: 'Immune Defense',
        tissueSwarm: 'Tissue Swarm',
      },
      settingsTitle: 'Lab Settings',
    },
    hud: {
      home: 'Home',
      more: 'Menu',
      stats: 'Stats',
      optimal: 'OK',
      warning: 'Warn',
      critical: 'Risk',
      zoom: 'Zoom',
      speed: 'Speed',
      theme: 'Theme',
      light: 'Light',
      dark: 'Dark',
      quality: 'Graphics',
      audio: 'Audio',
      muted: 'Muted',
      reset: 'Reset',
      language: 'Language',
      dismiss: 'Dismiss',
      viewMissions: 'Open Missions',
      proteinFold: '3D Protein Fold',
      crisprWorkbench: 'CRISPR Workbench',
      telemetryReplay: 'Telemetry Replay',
      scenarioStudio: 'Scenario Studio',
      organelles: 'Organelles Inspector',
      diagrams: 'Diagrams & Atlas',
      upgradePro: 'Upgrade to Pro',
      proActive: 'Pro Active',
      close: 'Close',
      allLabels: 'All Labels',
      labelsOn: 'Labels ON',
      labelsOff: 'Labels OFF',
      bioPilot: 'BioPilot Diagnostics',
      newStrain: 'Bio-Dex Unlocked!',
      viewInBioDex: 'View in Bio-Dex',
      pipettesLabel: 'Pipettes',
      modeSwitchLabel: 'Mode',
      resetView: 'Reset View',
      metricSublabels: {
        atp: 'Energy',
        oxygen: 'Oxygen',
        ph: 'Acid/Base',
        osmotic: 'Water Balance',
        deltaPsi: 'Battery Charge',
      },
    },
    callouts: {
      nucTitle: 'Nucleus',
      nucSub: 'DNA Control Center',
      mitoTitle: 'Mitochondria',
      mitoSub: 'ATP: {rpm} RPM',
      golgiTitle: 'Golgi',
      golgiSub: 'Protein Packing',
      lysoTitle: 'Lysosome',
      lysoSub: 'Cell Cleanup (pH 4.8)',
      erTitle: 'ER',
      erSub: 'Protein Factory',
      flagTitle: 'Flagellum',
      flagSub: 'Movement Active',
      dnaHelixTitle: 'DNA Double Helix',
      dnaHelixSub: 'Genetic Blueprint',
      mrnaTitle: 'mRNA Strand',
      mrnaSub: 'Message Copy',
      ribosomeTitle: 'Ribosome',
      ribosomeSub: 'Protein Builder',
      proteinTitle: 'Protein Chain',
      proteinSub: 'Amino Acids',
    },
    objectiveHints: {
      sandbox: 'Drag to rotate 3D cell • Tap any organelle to learn • Open TOOLS to experiment',
      dna_lab: 'Tap a DNA letter (A/U/C/G) below to mutate a gene and watch how the protein changes',
      tissue_swarm: 'Deploy Macrophages or Interferon Wave to protect healthy cells from viruses',
      immune_defense: 'Watch viruses attack — activate antibodies & macrophages to save the cell',
    },
    view: {
      viewButton: 'View',
      opticalMode: 'Optical Filter',
      slicer: '3D Cross-Section',
      sliceCell: 'Slice Cell',
      reset: 'Reset',
      bright: 'Bright',
      fluoro: 'Fluoro',
      phase: 'Phase',
      sem: 'SEM',
    },
    hints: {
      lowGlucose: 'Low Glucose',
      lowOxygen: 'Low O₂',
      highToxin: 'High Stress',
      lowPh: 'Low pH',
      viralAlert: 'Viral Alert',
      actionNeeded: 'Action needed',
    },
    feedback: {
      glucose: 'Glucose added → Mitochondria make more ATP energy',
      oxygen: 'Oxygen added → Cell respiration boosts ATP power',
      toxin: 'Toxin added → Stress rises & cell acidifies!',
      antibodies: 'Antibodies deployed → Tagging viruses for cleanup',
      virions: 'Virus injected → Viral load rises, immune defenders react',
      pumps: 'Ion Pumps upgraded → Pushing extra water out to stabilize cell',
      hypotonic: 'Too much water → Cell swells up! Risk of bursting (lysis)',
      hypertonic: 'Salty environment → Water leaves the cell, membrane shrinks',
      isotonic: 'Balanced water → Cell pressure returns to normal',
      heatVent: 'Heat rising → Proteins start losing shape (denaturation)',
      crispr: 'DNA Lab ready → Edit letters to mutate genes',
      crisprCut: 'CRISPR scissors cut target DNA sequence — edit repaired!',
      geneGfp: 'GFP ON → Cell glows green using jellyfish fluorescence protein',
      geneFla: 'Flagellin ON → Tail (flagellum) grows so the cell can swim',
      geneHbb: 'Sickle-Cell gene ON → Hemoglobin mutates into rigid sickle shape',
      geneSox: 'Thermostable gene ON → Heat-shield proteins help cell survive high temp',
      codonTemplate: 'Codon {old} → {new}: Amino acid {aa1} → {aa2} (Stability: {stab}%)',
      lowO2Tip: 'Low O₂ — add oxygen in Tools',
      lowGlucoseTip: 'Low fuel — add glucose in Tools',
      lowPhTip: 'Too acidic — add oxygen to clear waste',
      viralTip: 'Viruses attacking — deploy Antibodies in Tools',
      heatTip: 'Overheating — proteins may unfold',
    },
  },

  ar: {
    code: 'ar',
    name: 'العربية',
    nativeLabel: 'AR',
    dir: 'rtl',
    nav: {
      cell: 'الخلية',
      dna: 'DNA',
      immune: 'المناعة',
      tissue: 'الأنسجة',
      organelles: 'العضيات',
      atlas: 'الأطلس',
      missions: 'المهام',
      biodex: 'موسوعة',
      daily: 'اليومي',
      labSuite: 'المختبر',
      guide: 'الدليل',
      eco: 'اقتصادي',
      high: 'عالي',
      pro: 'برو',
      free: 'مجاني',
      menu: 'القائمة',
    },
    onboarding: {
      stepLabel: 'دليل سريع',
      skip: 'تخطي',
      back: 'السابق',
      next: 'التالي',
      startLab: 'ابدأ المختبر',
      steps: [
        {
          title: 'استكشف الخلية ثلاثية الأبعاد',
          body: 'اسحب للتدوير، واستخدم التكبير 10× / 100× / 1000×، واضغط على أي شارة عضية لفحصها.',
          highlight: 'العرض ثلاثي الأبعاد',
        },
        {
          title: 'استخدم أدوات الماصة',
          body: 'افتح الأدوات (يسار) لحقن الجلوكوز والأكسجين أو اختبار السموم والتوتر، وشاهد القياسات (يمين) تتفاعل فوراً.',
          highlight: 'الأدوات والقياسات الحية',
        },
        {
          title: 'أكمل المهام وافتح الموسوعة',
          body: 'افتح المهام لإكمال المهمة 1 (تحقيق الانقسام) واكتشف سلالات جديدة في الموسوعة الحيوية.',
          highlight: 'المهام والموسوعة',
        },
      ],
    },
    pipette: {
      toolsButton: 'الأدوات',
      title: 'الماصة وأدوات المختبر',
      nutrients: 'المغذيات والوقود',
      glucose: 'جلوكوز (+30)',
      oxygen: 'أكسجين (+25%)',
      stressors: 'السموم والفيروسات',
      toxin: 'سموم',
      virus: 'فيروس',
      defenseTonicity: 'الدفاع والضغط الأسموزي',
      antibodies: 'أجسام مضادة',
      ionPumps: 'مضخات الأيونات',
      isotonic: 'متساوي التوتر',
      hypotonic: 'ناقص التوتر',
      hypertonic: 'مفرط التوتر',
      heatVent: 'حرارة 95°م',
    },
    telemetry: {
      telemetryButton: 'القياسات',
      title: 'القياسات الحيوية',
      atpEnergy: 'طاقة ATP',
      cellPh: 'الأس الهيدروجيني pH',
      oxygen: 'الأكسجين (O₂)',
      glucose: 'الجلوكوز',
      temperature: 'درجة الحرارة',
      osmolarity: 'الأسموزية',
      cellCycle: 'دورة الخلية',
      induceMitosis: 'تحفيز الانقسام',
      pauseCycle: 'إيقاف الدورة',
      resumeCycle: 'استئناف الدورة',
    },
    bioPilot: {
      header: 'تشخيص BioPilot',
      whatThisMeans: 'ماذا يعني هذا:',
      actionLabel: 'الإجراء:',
      tipsByShortLabel: {
        'Critical: Cellular Lysis': 'تمزق غشاء الخلية بسبب الإجهاد الشديد — اضغط على إحياء وإعادة المحاولة.',
        'Critical: Osmotic Lysis Risk': 'الماء يتدفق داخل الخلية بسرعة؛ انتقل إلى متساوي التوتر أو قم بترقية مضخات الأيونات.',
        'Critical: Viral Overload': 'الفيروسات تتكاثر داخل الخلية؛ احقن الأجسام المضادة فوراً.',
        'Critical: Lactic Acidosis': 'الخلية شديدة الحموضة؛ احقن الأكسجين أو قلل السموم.',
        'Critical: Thermal Shock': 'حرارة الخلية مرتفعة جداً؛ برّد البيئة أو فعّل جين SOX المقاوم للحرارة.',
        'Critical: ATP Starvation': 'نفدت طاقة الخلية (ATP)؛ احقن الجلوكوز والأكسجين فوراً.',
        'Critical: Toxin Blockade': 'السموم تعيق إنتاج الطاقة؛ احقن الأكسجين والجلوكوز للتعافي.',
        'Warning: Hypoxia': 'نقص الأكسجين في الخلية؛ احقن O₂ لإنتاج الطاقة بشكل سليم.',
        'Warning: Crenation': 'الخلية تنكمش بسبب فقدان الماء؛ عد إلى الوسط متساوي التوتر.',
        'Warning: Hypoglycemia': 'وقود السكر منخفض؛ احقن الجلوكوز.',
        'Warning: Mild Acidosis': 'الخلية تميل للحموضة؛ احقن الأكسجين لتقليل الحمض.',
        'Warning: Pathogen Alert': 'فيروسات قريبة؛ أطلق الأجسام المضادة لحماية الخلية.',
        'Warning: Hyperthermia': 'حرارة الخلية ترتفع؛ راقب ATP أو فعّل جين SOX.',
        'Optimal Homeostasis': 'الخلية سليمة ومتوازنة! جرّب حقن المغذيات أو تعديل DNA.',
      },
    },
    missions: {
      modalTitle: 'التحديات والمهام البيولوجية',
      modalSubtitle: 'اختر سيناريو سريري أو هندسة وراثية لاختبار مهاراتك',
      activeLabel: 'نشط',
      completedLabel: 'مكتمل',
      items: {
        1: {
          title: 'المهمة 1: تحقيق الانقسام المتساوي',
          description: 'زوّد الخلية بالجلوكوز والأكسجين للوصول إلى 100+ ATP وإتمام انقسام خلوي سليم.',
        },
        2: {
          title: 'المهمة 2: إصلاح طفرة الخلايا المنجلية',
          description: 'افحص شريط HBB mRNA في مختبر DNA وصحح طفرة E6V إلى الحالة الطبيعية.',
        },
        3: {
          title: 'المهمة 3: النجاة من التفشي الفيروسي',
          description: 'دافع عن الخلية ضد الفيروسات باستخدام الأجسام المضادة والبلعميات.',
        },
        4: {
          title: 'المهمة 4: النجاة من الصدمة الأسموزية',
          description: 'امنع تمزق الغشاء عبر ترقية مضخات الأيونات أو استعادة التوازن المتساوي.',
        },
        5: {
          title: 'المهمة 5: هندسة كائن محب للحرارة',
          description: 'فعّل جين SOX المقاوم للحرارة وابقَ حياً عند درجة 95°م.',
        },
      },
    },
    paywall: {
      allAccess: 'وصول كامل',
      defaultReason: 'افتح مختبر الهندسة الخلوية والوراثية بالكامل',
      watchAdPass: 'شاهد إعلاناً · تذكرة برو مجانية 15 دقيقة',
      watchingAd: 'جاري تحميل الإعلان...',
      buyLifetime: 'شراء برو مدى الحياة · فتح الكل',
      subscribeMonthly: 'اشتراك شهري · إلغاء في أي وقت',
      connectingPlay: 'جاري الاتصال بمتجر Google Play...',
      restorePurchases: 'استعادة المشتريات',
      features: [
        'جميع الجينات الاحترافية (HBB و SOX) في مختبر DNA',
        'وضع الدفاع المناعي (الفيروسات والبلعميات)',
        'المهام 3–5 لتحديات الهندسة الحيوية (المهام 1–2 مجانية)',
        'جميع العضيات الثماني في الفاحص المتعمق (4 مجانية)',
        'الأطلس الكامل للرسوم التشريحية والخلوية',
        'محاكاة فائقة السرعة 2x و 5x + حرارة 95°م',
        'تجربة خالية من الإعلانات 100%',
      ],
    },
    autopsy: {
      badge: 'تشريح جنائي',
      vitalsHeading: 'آخر القراءات الحيوية عند تحلل الخلية',
      copied: 'تم نسخ بطاقة التشريح!',
      closeLabel: 'إغلاق نافذة التشريح',
      reviveLabel: 'إحياء وإعادة المحاولة',
      shareLabel: 'مشاركة التقرير',
    },
    biodex: {
      title: 'موسوعة Bio-Dex',
      discoveredLabel: 'مكتشفة',
      subtitle: 'اكتشف الطفرات النادرة والسلالات المتطرفة في المحاكاة الحية',
      closeLabel: 'إغلاق الموسوعة',
    },
    atlas: {
      title: 'أطلس علم الأحياء الخلوي والوراثة',
      subtitle: 'رسوم تشريحية علمية ومسارات التفاعلات الكيميائية الحيوية',
      closeLabel: 'إغلاق الأطلس البيولوجي',
      tabs: {
        cell: '1. الخلية حقيقية النواة',
        respiration: '2. التنفس وإنتاج ATP',
        genetics: '3. المبدأ المركزي DNA/RNA',
        pathogens: '4. تشريح الفيروسات',
        osmosis: '5. الضغط الأسموزي',
      },
    },
    codon: {
      tapeShort: 'DNA:',
      tapeFull: 'شريط DNA / mRNA:',
      wildType: 'النمط البري',
      minimizeLabel: 'تصغير الشريط',
      expandLabel: 'توسيع الشريط',
    },
    crispr: {
      title: 'منصة CRISPR-Cas9 gRNA ومحلل الأهداف الخارجة',
      subtitlePrefix: 'افحص مواقع PAM',
      subtitleSuffix: 'وعدّل RNA الدليل (20 نيوكليوتيد) وأدمج قوالب الإصلاح',
      targetPam: 'موقع PAM المستهدف:',
      closeLabel: 'إغلاق مصمم CRISPR',
    },
    daily: {
      title: 'الأزمة الحيوية اليومية',
      subtitle: 'سيناريو يومي موحّد · تقييم كفاءة مصنّف',
      streak: 'السلسلة',
      bestStreak: 'أفضل سلسلة',
      closeLabel: 'إغلاق التحدي اليومي',
    },
    organelleInspector: {
      title: 'فاحص العضيات المتعمق',
      closeLabel: 'إغلاق فاحص العضيات',
      simpleTitle: 'شرح بسيط (في سطر واحد)',
      advancedTitle: 'تفاصيل علمية متقدمة',
      simpleExplanations: {
        mitochondria: 'تخيّلها كشاحن طاقة الخلية — تحوّل الغذاء والأكسجين إلى طاقة ATP.',
        nucleus: 'عقل الخلية ومكتبة DNA — تحفظ التعليمات الوراثية وتوجّه عمل الخلية.',
        golgi: 'مكتب بريد الخلية — يغلّف البروتينات في حويصلات صغيرة ويرسلها حيث تُحتاج.',
        er: 'مصنع البروتين — الريبوسومات على سطحه تقرأ نسخ DNA لبناء بروتينات جديدة.',
        lysosome: 'فريق التنظيف وإعادة التدوير — إنزيمات حمضية تفكك الفضلات والأجزاء التالفة.',
        membrane: 'بوابة الأمان الذكية للخلية — تتحكم بما يدخل ويخرج للحفاظ على توازن الماء.',
        virus: 'مختطف دقيق — يتسلل للخلية ويستخدم آلاتها لصنع المزيد من الفيروسات.',
        macrophage: 'حارس الدوريات في جهاز المناعة — يطارد الفيروسات الغازية ويبتلعها ويهضمها.',
      },
    },
    proteinFold: {
      title: 'استوديو طيّ البروتين ثلاثي الأبعاد',
      activePolypeptide: 'عديد الببتيد النشط:',
      residues: 'حمض أميني',
      wildtypeGhost: 'شبح النمط البري:',
      hydrophobic: 'كاره للماء',
      polar: 'قطبي',
      charged: 'مشحون',
      closeLabel: 'إغلاق استوديو طيّ البروتين',
      canvasLabel: 'عرض تفاعلي ثلاثي الأبعاد لطي البروتين',
    },
    scenarioStudio: {
      title: 'استوديو السيناريوهات وتقارير المختبر',
      subtitle: 'صمّم مهاماً مخصصة وشارك رموز BC1 أو صدّر تقارير التجارب',
      studioTab: 'استوديو السيناريو',
      reportTab: 'تقرير المختبر',
      closeLabel: 'إغلاق استوديو السيناريو',
    },
    telemetryReplay: {
      title: 'إعادة عرض القياسات الحيوية',
      exportCsv: 'تصدير CSV',
      closeLabel: 'إغلاق إعادة العرض',
    },
    tissue: {
      title: 'سرب الأنسجة',
      healthy: 'سليمة',
      infected: 'مصابة',
      cleared: 'تم تطهيرها',
      macro: 'بلعميات',
      integrity: 'السلامة',
      deployMacrophages: 'نشر البلعميات',
      interferonWave: 'موجة الإنترفيرون',
      outbreak: 'تفشي فيروسي',
      resetTissue: 'إعادة ضبط النسيج',
    },
    hub: {
      tagline: 'مختبر الخلية ثلاثية الأبعاد والوراثة',
      howToPlay: 'طريقة اللعب',
      quickResume: 'استئناف',
      rememberMode: 'تذكّر آخر وضع',
      completeLabel: 'مكتمل',
      unlockedLabel: 'مفتوح',
      streakLabel: 'السلسلة',
      bestLabel: 'الأفضل',
      nextLabel: 'التالي',
      modes: {
        missionsTitle: 'العب المهام',
        missionsDesc: 'تحديات هندسة حيوية موجّهة',
        sandboxTitle: 'وضع التجربة الحرة',
        sandboxDesc: 'ابنِ وجرّب بحرية تامة',
        dnaTitle: 'مختبر DNA / CRISPR',
        dnaDesc: 'تعديل الجينات وطيّ البروتين',
        dailyTitle: 'أزمة اليوم',
        dailyDesc: 'سيناريو اليوم المصنّف',
        biodexTitle: 'موسوعة Bio-Dex',
        biodexDesc: 'السلالات والصفات المكتشفة',
      },
      secondary: {
        studio: 'استوديو السيناريو',
        diagrams: 'المخططات',
        pro: 'Pro',
        settings: 'الإعدادات',
        immuneWarfare: 'الدفاع المناعي',
        tissueSwarm: 'سرب الأنسجة',
      },
      settingsTitle: 'إعدادات المختبر',
    },
    hud: {
      home: 'الرئيسية',
      more: 'القائمة',
      stats: 'الإحصاءات',
      optimal: 'جيد',
      warning: 'تنبيه',
      critical: 'خطر',
      zoom: 'التكبير',
      speed: 'السرعة',
      theme: 'المظهر',
      light: 'فاتح',
      dark: 'داكن',
      quality: 'الرسومات',
      audio: 'الصوت',
      muted: 'مكتوم',
      reset: 'إعادة ضبط',
      language: 'اللغة',
      dismiss: 'إغلاق',
      viewMissions: 'فتح المهام',
      proteinFold: 'طيّ البروتين 3D',
      crisprWorkbench: 'منصة CRISPR',
      telemetryReplay: 'إعادة عرض القياسات',
      scenarioStudio: 'استوديو السيناريو',
      organelles: 'فاحص العضيات',
      diagrams: 'المخططات والأطلس',
      upgradePro: 'الترقية إلى Pro',
      proActive: 'Pro مفعّل',
      close: 'إغلاق',
      allLabels: 'كل التسميات',
      labelsOn: 'التسميات: تشغيل',
      labelsOff: 'التسميات: إيقاف',
      bioPilot: 'تشخيص BioPilot',
      newStrain: 'تم فتح سلالة جديدة!',
      viewInBioDex: 'عرض في Bio-Dex',
      pipettesLabel: 'الماصّات',
      modeSwitchLabel: 'الوضع',
      resetView: 'إعادة ضبط المنظور',
      metricSublabels: {
        atp: 'طاقة',
        oxygen: 'أكسجين',
        ph: 'حموضة/قلوية',
        osmotic: 'توازن الماء',
        deltaPsi: 'شحنة البطارية',
      },
    },
    callouts: {
      nucTitle: 'النواة',
      nucSub: 'مركز التحكم بـ DNA',
      mitoTitle: 'الميتوكوندريا',
      mitoSub: 'ATP: {rpm} دورة',
      golgiTitle: 'جهاز غولجي',
      golgiSub: 'تغليف البروتين',
      lysoTitle: 'الليسوسوم',
      lysoSub: 'تنظيف الخلية (pH 4.8)',
      erTitle: 'الشبكة الإندوبلازمية',
      erSub: 'مصنع البروتين',
      flagTitle: 'السوط',
      flagSub: 'الحركة نشطة',
      dnaHelixTitle: 'حلزون DNA المزدوج',
      dnaHelixSub: 'المخطط الجيني',
      mrnaTitle: 'شريط mRNA',
      mrnaSub: 'نسخة الرسالة',
      ribosomeTitle: 'الريبوسوم',
      ribosomeSub: 'صانع البروتين',
      proteinTitle: 'سلسلة البروتين',
      proteinSub: 'أحماض أمينية',
    },
    objectiveHints: {
      sandbox: 'اسحب لتدوير الخلية 3D • اضغط على أي عضيّة للتعلم • افتح الأدوات للتجربة',
      dna_lab: 'اضغط على حرف DNA (A/U/C/G) بالأسفل لتعديل الجين ومشاهدة تغيّر البروتين',
      tissue_swarm: 'أطلق البلاعم أو موجة الإنترفيرون لحماية الخلايا السليمة من الفيروسات',
      immune_defense: 'راقب هجوم الفيروسات — فعّل الأجسام المضادة والبلاعم لإنقاذ الخلية',
    },
    view: {
      viewButton: 'عرض',
      opticalMode: 'المرشّح البصري',
      slicer: 'مقطع عرضي 3D',
      sliceCell: 'شريحة الخلية',
      reset: 'إعادة ضبط',
      bright: 'ساطع',
      fluoro: 'فلوري',
      phase: 'طوري',
      sem: 'SEM',
    },
    hints: {
      lowGlucose: 'نقص الغلوكوز',
      lowOxygen: 'نقص الأكسجين',
      highToxin: 'إجهاد مرتفع',
      lowPh: 'انخفاض pH',
      viralAlert: 'خطر فيروسي',
      actionNeeded: 'إجراء مطلوب',
    },
    feedback: {
      glucose: 'تمت إضافة الغلوكوز ← الميتوكوندريا تنتج طاقة ATP أكثر',
      oxygen: 'تمت إضافة الأكسجين ← التنفس الخلوي يرفع طاقة ATP',
      toxin: 'تمت إضافة سمّ ← يرتفع الإجهاد وتزداد الحموضة!',
      antibodies: 'تم إطلاق الأجسام المضادة ← تم تمييز الفيروسات للتنظيف',
      virions: 'تم حقن فيروس ← يرتفع الحمل الفيروسي وتستجيب المناعة',
      pumps: 'تمت ترقية مضخات الأيونات ← ضخ الماء الزائد لاستقرار الخلية',
      hypotonic: 'ماء زائد ← تنتفخ الخلية! خطر الانفجار (التحلل)',
      hypertonic: 'بيئة مالحة ← يخرج الماء من الخلية وينكمش الغشاء',
      isotonic: 'ماء متوازن ← يعود ضغط الخلية إلى الطبيعي',
      heatVent: 'حرارة مرتفعة ← تبدأ البروتينات بفقدان شكلها',
      crispr: 'مختبر DNA جاهز ← عدّل الحروف لإحداث طفرات',
      crisprCut: 'مقص CRISPR قطع تسلسل DNA المستهدف — تم الإصلاح!',
      geneGfp: 'GFP مفعّل ← تتوهج الخلية بالأخضر ببروتين قنديل البحر',
      geneFla: 'السوط مفعّل ← ينمو ذيل (سوط) لتمكين الخلية من السباحة',
      geneHbb: 'جين فقر الدم المنجلي مفعّل ← يتحول الهيموغلوبين لشكل منجلي صلب',
      geneSox: 'الجين المقاوم للحرارة مفعّل ← بروتينات واقية تساعد الخلية على البقاء',
      codonTemplate: 'الكودون {old} ← {new}: الحمض الأميني {aa1} ← {aa2} (الاستقرار: {stab}%)',
      lowO2Tip: 'نقص O₂ — أضف أكسجين من الأدوات',
      lowGlucoseTip: 'نقص الوقود — أضف غلوكوز من الأدوات',
      lowPhTip: 'حموضة مرتفعة — أضف أكسجين لتنقية الفضلات',
      viralTip: 'هجوم فيروسي — فعّل الأجسام المضادة من الأدوات',
      heatTip: 'حرارة عالية — قد تتلف البروتينات',
    },
  },

  hi: {
    code: 'hi',
    name: 'हिन्दी',
    nativeLabel: 'HI',
    dir: 'ltr',
    nav: {
      cell: 'कोशिका',
      dna: 'DNA',
      immune: 'प्रतिरक्षा',
      tissue: 'ऊतक',
      organelles: 'कोशिकांग',
      atlas: 'एटलस',
      missions: 'मिशन',
      biodex: 'बायो-डेक्स',
      daily: 'दैनिक',
      labSuite: 'लैब सूट',
      guide: 'गाइड',
      eco: 'इको',
      high: 'हाई',
      pro: 'प्रो',
      free: 'मुफ़्त',
      menu: 'मेनू',
    },
    onboarding: {
      stepLabel: 'त्वरित गाइड',
      skip: 'छोड़ें',
      back: 'पीछे',
      next: 'आगे',
      startLab: 'लैब शुरू करें',
      steps: [
        {
          title: '3D कोशिका का अन्वेषण करें',
          body: 'घुमाने के लिए ड्रैग करें, 10× / 100× / 1000× ज़ूम करें, और किसी भी कोशिकांग बैज पर टैप करके जांचें।',
          highlight: '3D व्यू और ज़ूम',
        },
        {
          title: 'पिपेट टूल का उपयोग करें',
          body: 'ग्लूकोज़ और ऑक्सीजन डालने के लिए टूल्स (बाएँ) खोलें, या टॉक्सिन और टोनिसिटी आज़माएँ, और टेलीमेट्री (दाएँ) को लाइव देखें।',
          highlight: 'टूल्स और लाइव टेलीमेट्री',
        },
        {
          title: 'मिशन पूरे करें और बायो-डेक्स खोलें',
          body: 'मिशन 1 (माइटोसिस) पूरा करने के लिए मिशन खोलें और बायो-डेक्स में नए स्ट्रेन खोजें।',
          highlight: 'मिशन और बायो-डेक्स',
        },
      ],
    },
    pipette: {
      toolsButton: 'टूल्स',
      title: 'पिपेट और लैब टूल्स',
      nutrients: 'पोषक तत्व और ईंधन',
      glucose: 'ग्लूकोज़ (+30)',
      oxygen: 'ऑक्सीजन (+25%)',
      stressors: 'विषाक्त पदार्थ और वायरस',
      toxin: 'टॉक्सिन',
      virus: 'वायरस',
      defenseTonicity: 'सुरक्षा और टोनिसिटी',
      antibodies: 'एंटीबॉडी',
      ionPumps: 'आयन पंप',
      isotonic: 'आइसोटोनिक',
      hypotonic: 'हाइपोटोनिक',
      hypertonic: 'हाइपरटोनिक',
      heatVent: '95°C वेंट',
    },
    telemetry: {
      telemetryButton: 'टेलीमेट्री',
      title: 'बायो-टेलीमेट्री',
      atpEnergy: 'ATP ऊर्जा',
      cellPh: 'कोशिकीय pH',
      oxygen: 'ऑक्सीजन (O₂)',
      glucose: 'ग्लूकोज़',
      temperature: 'तापमान',
      osmolarity: 'ऑस्मोलेरिटी',
      cellCycle: 'कोशिका चक्र',
      induceMitosis: 'माइटोसिस शुरू करें',
      pauseCycle: 'चक्र रोकें',
      resumeCycle: 'चक्र फिर शुरू करें',
    },
    bioPilot: {
      header: 'BioPilot निदान',
      whatThisMeans: 'इसका क्या मतलब है:',
      actionLabel: 'कार्रवाई:',
      tipsByShortLabel: {
        'Critical: Cellular Lysis': 'अत्यधिक तनाव से झिल्ली फट गई — फिर शुरू करने के लिए Revive & Retry दबाएँ।',
        'Critical: Osmotic Lysis Risk': 'पानी तेज़ी से अंदर आ रहा है; आइसोटोनिक चुनें या आयन पंप अपग्रेड करें।',
        'Critical: Viral Overload': 'कोशिका के अंदर वायरस बढ़ रहे हैं; तुरंत एंटीबॉडी डालें।',
        'Critical: Lactic Acidosis': 'कोशिका बहुत अम्लीय हो गई है; ऑक्सीजन डालें या टॉक्सिन कम करें।',
        'Critical: Thermal Shock': 'कोशिका अत्यधिक गर्म हो रही है; ठंडा करें या SOX जीन सक्रिय करें।',
        'Critical: ATP Starvation': 'कोशिका की ऊर्जा (ATP) खत्म हो गई है; तुरंत ग्लूकोज़ और ऑक्सीजन डालें।',
        'Critical: Toxin Blockade': 'टॉक्सिन ऊर्जा उत्पादन रोक रहे हैं; रिकवर करने के लिए ऑक्सीजन और ग्लूकोज़ डालें।',
        'Warning: Hypoxia': 'कोशिका में ऑक्सीजन कम है; ऊर्जा के लिए O₂ डालें।',
        'Warning: Crenation': 'पानी निकलने से कोशिका सिकुड़ रही है; आइसोटोनिक पर वापस जाएँ।',
        'Warning: Hypoglycemia': 'शुगर ईंधन कम है; ग्लूकोज़ डालें।',
        'Warning: Mild Acidosis': 'कोशिका हल्की अम्लीय हो रही है; एसिड साफ करने के लिए ऑक्सीजन डालें।',
        'Warning: Pathogen Alert': 'आसपास वायरस हैं; सुरक्षा के लिए एंटीबॉडी भेजें।',
        'Warning: Hyperthermia': 'कोशिका गर्म हो रही है; ATP पर नज़र रखें या SOX जीन चालू करें।',
        'Optimal Homeostasis': 'कोशिका स्वस्थ और संतुलित है! पोषक तत्व डालें या DNA का परीक्षण करें।',
      },
    },
    missions: {
      modalTitle: 'जैविक चुनौतियाँ और मिशन',
      modalSubtitle: 'अपने कौशल का परीक्षण करने के लिए एक क्लिनिकल या जेनेटिक परिदृश्य चुनें',
      activeLabel: 'सक्रिय',
      completedLabel: 'पूर्ण',
      items: {
        1: {
          title: 'मिशन 1: माइटोसिस पूरा करें',
          description: '100+ ATP तक पहुँचने और स्वस्थ कोशिका विभाजन पूरा करने के लिए ग्लूकोज़ और ऑक्सीजन डालें।',
        },
        2: {
          title: 'मिशन 2: सिकल सेल उत्परिवर्तन सुधारें',
          description: 'DNA लैब में HBB mRNA की जाँच करें और E6V उत्परिवर्तन को ठीक करें।',
        },
        3: {
          title: 'मिशन 3: वायरल प्रकोप से बचें',
          description: 'एंटीबॉडी और मैक्रोफेज की मदद से कोशिका को वायरस से बचाएँ।',
        },
        4: {
          title: 'मिशन 4: हाइपोटोनिक शॉक से बचें',
          description: 'आयन पंप अपग्रेड करके या आइसोटोनिक संतुलन बहाल करके झिल्ली को फटने से बचाएँ।',
        },
        5: {
          title: 'मिशन 5: थर्मोफाइल इंजीनियर करें',
          description: 'SOX थर्मोस्टेबल जीन सक्रिय करें और 95°C वेंट में जीवित रहें।',
        },
      },
    },
    paywall: {
      allAccess: 'पूर्ण एक्सेस',
      defaultReason: 'पूर्ण सेलुलर और जेनेटिक्स इंजीनियरिंग लैब अनलॉक करें',
      watchAdPass: 'विज्ञापन देखें · 15 मिनट मुफ़्त प्रो पास',
      watchingAd: 'विज्ञापन लोड हो रहा है...',
      buyLifetime: 'लाइफटाइम प्रो खरीदें · सब अनलॉक करें',
      subscribeMonthly: 'मासिक सदस्यता · कभी भी रद्द करें',
      connectingPlay: 'Google Play से जुड़ रहा है...',
      restorePurchases: 'खरीदारी बहाल करें',
      features: [
        'DNA लैब में सभी प्रो जीन (HBB सिकल-सेल और SOX)',
        'इम्यून डिफेंस वॉरफेयर मोड (वायरस और मैक्रोफेज)',
        'मिशन 3–5 बायो-इंजीनियरिंग चुनौतियाँ (मिशन 1–2 मुफ़्त)',
        'डीप-डाइव इंस्पेक्टर में सभी 8 कोशिकांग (4 मुफ़्त शामिल)',
        'पूर्ण एनाटॉमिकल और सेलुलर डायग्राम एटलस',
        'हाई-स्पीड 2x और 5x सिमुलेशन + 95°C वेंट',
        '100% विज्ञापन-मुक्त अनुभव',
      ],
    },
    autopsy: {
      badge: 'फ़ॉरेंसिक ऑटोप्सी',
      vitalsHeading: 'कोशिका फटने के समय अंतिम वाइटल्स',
      copied: 'ऑटोप्सी कार्ड कॉपी हो गया!',
      closeLabel: 'ऑटोप्सी विंडो बंद करें',
      reviveLabel: 'पुनर्जीवित करें',
      shareLabel: 'रिपोर्ट साझा करें',
    },
    biodex: {
      title: 'बायो-डेक्स विश्वकोश',
      discoveredLabel: 'खोजे गए',
      subtitle: 'लाइव सिमुलेशन में दुर्लभ फेनोटाइप और स्ट्रेन खोजें',
      closeLabel: 'बायो-डेक्स बंद करें',
    },
    atlas: {
      title: 'कोशिका विज्ञान और आनुवंशिकी एटलस',
      subtitle: 'वैज्ञानिक आरेख और जैव-रासायनिक अभिक्रिया पथ',
      closeLabel: 'बायोलॉजिकल एटलस बंद करें',
      tabs: {
        cell: '1. यूकेरियोटिक कोशिका',
        respiration: '2. श्वसन और ATP',
        genetics: '3. सेंट्रल डोग्मा DNA/RNA',
        pathogens: '4. वायरल संरचना',
        osmosis: '5. ऑस्मोटिक टोनिसिटी',
      },
    },
    codon: {
      tapeShort: 'DNA:',
      tapeFull: 'DNA / mRNA टेप:',
      wildType: 'वाइल्ड-टाइप',
      minimizeLabel: 'रिबन छोटा करें',
      expandLabel: 'रिबन बड़ा करें',
    },
    crispr: {
      title: 'CRISPR-Cas9 gRNA वर्कबेंच और ऑफ-टारगेट विश्लेषक',
      subtitlePrefix: 'स्कैन करें',
      subtitleSuffix: 'PAM साइट्स, 20-nt गाइड RNA ट्यून करें और डोनर टेम्पलेट जोड़ें',
      targetPam: 'लक्ष्य PAM लोकेस:',
      closeLabel: 'CRISPR डिज़ाइनर बंद करें',
    },
    daily: {
      title: 'दैनिक बायो-क्राइसिस',
      subtitle: 'दैनिक वैश्विक परिदृश्य · रैंक की गई दक्षता ग्रेडिंग',
      streak: 'स्ट्रीक',
      bestStreak: 'सर्वश्रेष्ठ स्ट्रीक',
      closeLabel: 'दैनिक चुनौती बंद करें',
    },
    organelleInspector: {
      title: 'कोशिकांग डीप-डाइव इंस्पेक्टर',
      closeLabel: 'कोशिकांग इंस्पेक्टर बंद करें',
      simpleTitle: 'आसान व्याख्या (1 लाइन में)',
      advancedTitle: 'उन्नत विज्ञान विवरण',
      simpleExplanations: {
        mitochondria: 'इसे कोशिका का पावर चार्जर समझें — यह भोजन और ऑक्सीजन को ATP ऊर्जा में बदलता है।',
        nucleus: 'कोशिका का मस्तिष्क और DNA लाइब्रेरी — यह आनुवंशिक निर्देश सहेजता है और काम नियंत्रित करता है।',
        golgi: 'कोशिका का डाकघर — यह प्रोटीन को छोटे बुलबुलों (वेसिकल) में पैक करके सही जगह भेजता है।',
        er: 'कोशिका की प्रोटीन फैक्ट्री — इसकी सतह पर मौजूद राइबोसोम नए प्रोटीन बनाते हैं।',
        lysosome: 'कोशिका का सफ़ाई और रीसाइक्लिंग दल — अम्लीय एंजाइम कचरे और पुराने हिस्सों को तोड़ते हैं।',
        membrane: 'कोशिका का स्मार्ट सुरक्षा गेट — यह पानी का संतुलन बनाए रखते हुए आने-जाने वाली चीज़ें नियंत्रित करता है।',
        virus: 'एक छोटा हाईजैकर — यह कोशिका में घुसकर उसकी मशीनों से और वायरस बनाता है।',
        macrophage: 'प्रतिरक्षा प्रणाली का गश्ती रक्षक — यह हमलावर वायरस को ढूँढकर निगलता और नष्ट करता है।',
      },
    },
    proteinFold: {
      title: '3D प्रोटीन फ़ोल्डिंग और मिसफ़ोल्डिंग स्टूडियो',
      activePolypeptide: 'सक्रिय पॉलीपेप्टाइड:',
      residues: 'अमीनो अम्ल',
      wildtypeGhost: 'वाइल्ड-टाइप घोस्ट:',
      hydrophobic: 'हाइड्रोफोबिक',
      polar: 'पोलर',
      charged: 'आवेशित',
      closeLabel: 'प्रोटीन फ़ोल्डिंग स्टूडियो बंद करें',
      canvasLabel: 'इंटरैक्टिव 3D प्रोटीन फ़ोल्डिंग व्यूपोर्ट',
    },
    scenarioStudio: {
      title: 'सिनेरियो स्टूडियो और लैब रिपोर्ट सूट',
      subtitle: 'कस्टम मिशन बनाएँ, BC1 कोड साझा करें, या लैब रिपोर्ट एक्सपोर्ट करें',
      studioTab: 'सिनेरियो स्टूडियो',
      reportTab: 'लैब रिपोर्ट',
      closeLabel: 'सिनेरियो स्टूडियो बंद करें',
    },
    telemetryReplay: {
      title: 'टेलीमेट्री टाइम-लैप्स और रीप्ले',
      exportCsv: 'CSV एक्सपोर्ट',
      closeLabel: 'टेलीमेट्री रीप्ले बंद करें',
    },
    tissue: {
      title: 'ऊतक स्वॉर्म',
      healthy: 'स्वस्थ',
      infected: 'संक्रमित',
      cleared: 'साफ़ किए गए',
      macro: 'मैक्रोफेज',
      integrity: 'अखंडता',
      deployMacrophages: 'मैक्रोफेज तैनात करें',
      interferonWave: 'इंटरफेरॉन वेव',
      outbreak: 'वायरस प्रकोप',
      resetTissue: 'ऊतक रीसेट करें',
    },
    hub: {
      tagline: 'जीवित 3D कोशिका और आनुवंशिकी लैब',
      howToPlay: 'कैसे खेलें',
      quickResume: 'जारी रखें',
      rememberMode: 'पिछला मोड याद रखें',
      completeLabel: 'पूर्ण',
      unlockedLabel: 'अनलॉक',
      streakLabel: 'स्ट्रीक',
      bestLabel: 'सर्वश्रेष्ठ',
      nextLabel: 'अगला',
      modes: {
        missionsTitle: 'मिशन खेलें',
        missionsDesc: 'गाइडेड बायो-इंजीनियरिंग चुनौतियाँ',
        sandboxTitle: 'फ्री सैंडबॉक्स',
        sandboxDesc: 'खुलकर बनाएँ और प्रयोग करें',
        dnaTitle: 'DNA / CRISPR लैब',
        dnaDesc: 'जीन एडिटिंग और प्रोटीन फ़ोल्डिंग',
        dailyTitle: 'डेली क्राइसिस',
        dailyDesc: 'आज की रैंक की गई चुनौती',
        biodexTitle: 'बायो-डेक्स',
        biodexDesc: 'खोजी गई प्रजातियाँ और गुण',
      },
      secondary: {
        studio: 'सिनेरियो स्टूडियो',
        diagrams: 'आरेख',
        pro: 'Pro',
        settings: 'सेटिंग्स',
        immuneWarfare: 'प्रतिरक्षा रक्षा',
        tissueSwarm: 'ऊतक स्वॉर्म',
      },
      settingsTitle: 'लैब सेटिंग्स',
    },
    hud: {
      home: 'होम',
      more: 'मेनू',
      stats: 'आँकड़े',
      optimal: 'ठीक',
      warning: 'चेतावनी',
      critical: 'ख़तरा',
      zoom: 'ज़ूम',
      speed: 'गति',
      theme: 'थीम',
      light: 'लाइट',
      dark: 'डार्क',
      quality: 'ग्राफ़िक्स',
      audio: 'ऑडियो',
      muted: 'म्यूट',
      reset: 'रीसेट',
      language: 'भाषा',
      dismiss: 'बंद करें',
      viewMissions: 'मिशन खोलें',
      proteinFold: '3D प्रोटीन फ़ोल्ड',
      crisprWorkbench: 'CRISPR वर्कबेंच',
      telemetryReplay: 'टेलीमेट्री रीप्ले',
      scenarioStudio: 'सिनेरियो स्टूडियो',
      organelles: 'कोशिकांग इंस्पेक्टर',
      diagrams: 'आरेख और एटलस',
      upgradePro: 'Pro पर अपग्रेड करें',
      proActive: 'Pro सक्रिय',
      close: 'बंद करें',
      allLabels: 'सभी लेबल',
      labelsOn: 'लेबल चालू',
      labelsOff: 'लेबल बंद',
      bioPilot: 'BioPilot निदान',
      newStrain: 'नया स्ट्रेन अनलॉक!',
      viewInBioDex: 'Bio-Dex में देखें',
      pipettesLabel: 'पिपेट',
      modeSwitchLabel: 'मोड',
      resetView: 'व्यू रीसेट',
      metricSublabels: {
        atp: 'ऊर्जा',
        oxygen: 'ऑक्सीजन',
        ph: 'अम्ल/क्षार',
        osmotic: 'जल संतुलन',
        deltaPsi: 'बैटरी चार्ज',
      },
    },
    callouts: {
      nucTitle: 'केंद्रक (Nucleus)',
      nucSub: 'DNA कंट्रोल सेंटर',
      mitoTitle: 'माइटोकॉन्ड्रिया',
      mitoSub: 'ATP: {rpm} RPM',
      golgiTitle: 'गॉल्जी बॉडी',
      golgiSub: 'प्रोटीन पैकिंग',
      lysoTitle: 'लाइसोसोम',
      lysoSub: 'कोशिका सफ़ाई (pH 4.8)',
      erTitle: 'ER',
      erSub: 'प्रोटीन फैक्ट्री',
      flagTitle: 'फ्लैजेलम',
      flagSub: 'गति सक्रिय',
      dnaHelixTitle: 'DNA डबल हेलिक्स',
      dnaHelixSub: 'आनुवंशिक ब्लूप्रिंट',
      mrnaTitle: 'mRNA स्ट्रैंड',
      mrnaSub: 'संदेश कॉपी',
      ribosomeTitle: 'राइबोसोम',
      ribosomeSub: 'प्रोटीन निर्माता',
      proteinTitle: 'प्रोटीन चेन',
      proteinSub: 'अमीनो एसिड',
    },
    objectiveHints: {
      sandbox: '3D कोशिका घुमाने के लिए ड्रैग करें • सीखने के लिए किसी भी अंग पर टैप करें • प्रयोग के लिए TOOLS खोलें',
      dna_lab: 'जीन बदलने और प्रोटीन का बदलाव देखने के लिए नीचे DNA अक्षर (A/U/C/G) पर टैप करें',
      tissue_swarm: 'स्वस्थ कोशिकाओं को वायरस से बचाने के लिए मैक्रोफेज या इंटरफेरॉन वेव तैनात करें',
      immune_defense: 'वायरस हमले देखें — कोशिका बचाने के लिए एंटीबॉडी और मैक्रोफेज सक्रिय करें',
    },
    view: {
      viewButton: 'व्यू',
      opticalMode: 'ऑप्टिकल फ़िल्टर',
      slicer: '3D क्रॉस-सेक्शन',
      sliceCell: 'सेल काटें',
      reset: 'रीसेट',
      bright: 'ब्राइट',
      fluoro: 'फ़्लोरो',
      phase: 'फ़ेज़',
      sem: 'SEM',
    },
    hints: {
      lowGlucose: 'कम ग्लूकोज़',
      lowOxygen: 'कम O₂',
      highToxin: 'उच्च तनाव',
      lowPh: 'कम pH',
      viralAlert: 'वायरल चेतावनी',
      actionNeeded: 'कार्रवाई ज़रूरी',
    },
    feedback: {
      glucose: 'ग्लूकोज़ जोड़ा गया → माइटोकॉन्ड्रिया अधिक ATP ऊर्जा बना रहे हैं',
      oxygen: 'ऑक्सीजन जोड़ी गई → श्वसन से ATP ऊर्जा बढ़ी',
      toxin: 'टॉक्सिन जोड़ा गया → तनाव बढ़ा और कोशिका अम्लीय हुई!',
      antibodies: 'एंटीबॉडी तैनात → वायरस सफ़ाई के लिए टैग हो रहे हैं',
      virions: 'वायरस डाला गया → वायरल लोड बढ़ा, प्रतिरक्षा रक्षक सक्रिय',
      pumps: 'आयन पंप अपग्रेड → अतिरिक्त पानी बाहर निकालकर कोशिका स्थिर',
      hypotonic: 'अधिक पानी → कोशिका फूल रही है! फटने (लाइसिस) का ख़तरा',
      hypertonic: 'नमकीन माहौल → पानी कोशिका से बाहर निकलता है, झिल्ली सिकुड़ती है',
      isotonic: 'संतुलित पानी → कोशिका का दबाव सामान्य हो गया',
      heatVent: 'गर्मी बढ़ रही है → प्रोटीन अपना आकार खोने लगते हैं',
      crispr: 'DNA लैब तैयार → जीन बदलने के लिए अक्षर एडिट करें',
      crisprCut: 'CRISPR कैंची ने लक्ष्य DNA काटा — एडिट रिपेयर हो गया!',
      geneGfp: 'GFP चालू → जेलिफ़िश प्रोटीन से कोशिका हरी चमकती है',
      geneFla: 'फ्लैजेलिन चालू → कोशिका के तैरने के लिए पूँछ (फ्लैजेलम) उगती है',
      geneHbb: 'सिकल-सेल जीन चालू → हीमोग्लोबिन कठोर सिकल आकार में बदलता है',
      geneSox: 'थर्मोस्टेबल जीन चालू → हीट-शील्ड प्रोटीन उच्च तापमान से बचाते हैं',
      codonTemplate: 'कोडॉन {old} → {new}: अमीनो एसिड {aa1} → {aa2} (स्थिरता: {stab}%)',
      lowO2Tip: 'कम O₂ — टूल्स में ऑक्सीजन जोड़ें',
      lowGlucoseTip: 'कम ईंधन — टूल्स में ग्लूकोज़ जोड़ें',
      lowPhTip: 'अधिक अम्लीय — ऑक्सीजन जोड़कर साफ़ करें',
      viralTip: 'वायरस हमला — टूल्स में एंटीबॉडी तैनात करें',
      heatTip: 'अधिक गर्मी — प्रोटीन खुल सकते हैं',
    },
  },
};

export const LANGUAGE_STORAGE_KEY = 'biocraft_language';

export function detectInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar' || saved === 'hi') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}
