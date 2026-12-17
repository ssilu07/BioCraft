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
    const navLang = (navigator.language || 'en').toLowerCase();
    if (navLang.startsWith('ar')) return 'ar';
    if (navLang.startsWith('hi')) return 'hi';
  } catch {
    // Ignore storage/navigator errors
  }
  return 'en';
}
