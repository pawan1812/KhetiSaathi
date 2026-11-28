// ============================================================================
// KHETISAATHI MOBILE — VERIFIED AGRI SERVICES DATA ENGINE
// Complete Parity with Web Application
// ============================================================================

export interface WarehouseItem {
  id: string;
  name: string;
  district: string;
  taluka: string;
  address: string;
  totalCapacityMT: number;
  availableCapacityMT: number;
  type: "Dry Warehouse" | "Cold Storage" | "Grain Silo";
  contactPerson: string;
  phone: string;
  accreditedBy: "WDRA" | "MSWC" | "CWC" | "Private";
  ratesPerQuintalPerMonth: number;
  amenities: string[];
}

export const WAREHOUSE_DIRECTORY: WarehouseItem[] = [
  {
    id: "wh-nsk-01",
    name: "Maharashtra State Warehousing Corp (MSWC) Lasalgaon",
    district: "Nashik",
    taluka: "Niphad",
    address: "Station Road, Near APMC Market Yard, Lasalgaon, Nashik - 422306",
    totalCapacityMT: 25000,
    availableCapacityMT: 6200,
    type: "Dry Warehouse",
    contactPerson: "Shri. Ramesh Jadhav (Manager)",
    phone: "1800-233-0244",
    accreditedBy: "MSWC",
    ratesPerQuintalPerMonth: 8.5,
    amenities: ["Electronic Weighbridge", "WDRA e-NWR Loan Eligible", "Scientific Fumigation", "24/7 Security"],
  },
  {
    id: "wh-nsk-02",
    name: "National Cold Storage & Pre-Cooling Hub Pimpalgaon",
    district: "Nashik",
    taluka: "Niphad",
    address: "NH-3, Pimpalgaon Baswant, Nashik - 422209",
    totalCapacityMT: 15000,
    availableCapacityMT: 3400,
    type: "Cold Storage",
    contactPerson: "Dr. S. K. Wagh (Facility Head)",
    phone: "1800-180-1551",
    accreditedBy: "WDRA",
    ratesPerQuintalPerMonth: 120.0,
    amenities: ["Multi-Chamber Temperature Control", "Pre-cooling Tunnel", "DG Backup 24/7", "CA Storage for Grapes"],
  },
  {
    id: "wh-ngp-01",
    name: "Central Warehousing Corporation (CWC) Kalamna Hub",
    district: "Nagpur",
    taluka: "Nagpur Urban",
    address: "Kalamna Market Yard Complex, Kamptee Road, Nagpur - 440026",
    totalCapacityMT: 50000,
    availableCapacityMT: 14200,
    type: "Dry Warehouse",
    contactPerson: "Shri. V. K. Mishra (DGM Operations)",
    phone: "1800-233-0244",
    accreditedBy: "CWC",
    ratesPerQuintalPerMonth: 9.0,
    amenities: ["Rail Siding Connectivity", "WDRA e-NWR Electronic Pledge", "Moisture-proof Flooring", "Fire Hydrant System"],
  },
  {
    id: "wh-ngp-02",
    name: "Vidarbha Agro Silos & Bulk Grain Terminal",
    district: "Nagpur",
    taluka: "Hingna",
    address: "MIDC Hingna Industrial Area, Phase II, Nagpur - 440028",
    totalCapacityMT: 40000,
    availableCapacityMT: 18500,
    type: "Grain Silo",
    contactPerson: "Er. Amit Bhalerao",
    phone: "1800-180-1551",
    accreditedBy: "WDRA",
    ratesPerQuintalPerMonth: 7.5,
    amenities: ["Automated Temperature Monitoring", "Grain Aeration Silos", "High Speed Intake 100 TPH", "Zero Rodent Loss"],
  },
  {
    id: "wh-wrd-01",
    name: "MSWC Wardha Cotton Belt Warehouse",
    district: "Wardha",
    taluka: "Wardha Rural",
    address: "Near Goods Shed, Railway Station Road, Wardha - 442001",
    totalCapacityMT: 30000,
    availableCapacityMT: 9100,
    type: "Dry Warehouse",
    contactPerson: "Shri. Prakashrao Deshmukh",
    phone: "1800-233-0244",
    accreditedBy: "MSWC",
    ratesPerQuintalPerMonth: 8.0,
    amenities: ["Cotton Bale Stacking Platform", "Insurance Included", "WDRA e-NWR Registered", "CCTV Surveillance"],
  },
  {
    id: "wh-pne-01",
    name: "Baramati Mega Agri Terminal & MSWC Logistics Park",
    district: "Pune",
    taluka: "Baramati",
    address: "MIDC Baramati, Patas Road, Baramati, Pune - 413133",
    totalCapacityMT: 35000,
    availableCapacityMT: 11000,
    type: "Cold Storage",
    contactPerson: "Shri. Nilesh Taware",
    phone: "1800-180-1551",
    accreditedBy: "MSWC",
    ratesPerQuintalPerMonth: 110.0,
    amenities: ["Ripening Chambers", "Cold Chain Fleet Support", "Solar Powered Grid", "WDRA Accreditation"],
  }
];

export interface VideoTutorial {
  id: string;
  title: { en: string; mr: string; hi: string };
  category: "Digital Shetishala" | "Fertilizer Management" | "Pest Control" | "Farmer Story";
  duration: string;
  youtubeId: string;
  speaker: string;
  views: string;
  url: string;
}

export const SHETISHALA_VIDEOS: VideoTutorial[] = [
  {
    id: "vid-01",
    title: {
      en: "Scientific Nano Urea Dosing & Foliar Spray Guide",
      mr: "नॅनो युरिया व नॅनो डीएपी फवारणीचे योग्य प्रमाण व पद्धत",
      hi: "नैनो यूरिया एवं नैनो डीएपी छिड़काव की वैज्ञानिक विधि"
    },
    category: "Digital Shetishala",
    duration: "14:20 min",
    youtubeId: "nano_urea_guide",
    speaker: "Dr. Rameshwar Shinde (IFFCO Scientist)",
    views: "1.2 Lakh",
    url: "https://www.youtube.com/results?search_query=nano+urea+spraying+technique+marathi",
  },
  {
    id: "vid-02",
    title: {
      en: "Live Pest Management: Controlling Pink Bollworm in Bt Cotton",
      mr: "कापसावरील गुलाबी बोंडअळीचा बंदोबस्त व कामगंध सापळे वापर",
      hi: "गुलाबी सुंडी नियंत्रण एवं फेरोमोन ट्रैप लगाने की सही विधि"
    },
    category: "Pest Control",
    duration: "18:45 min",
    youtubeId: "pink_bollworm_mgmt",
    speaker: "CICR Entomologist Team",
    views: "89K",
    url: "https://www.youtube.com/results?search_query=cotton+pink+bollworm+management+cicr",
  },
  {
    id: "vid-03",
    title: {
      en: "Onion Storage Management: Preventing Rot in Bamboo Chawl",
      mr: "कांदा साठवणूक तंत्रज्ञान: चाळीत कांदा सडण्यापासून कसा वाचवावा?",
      hi: "प्याज भंडारण तकनीक: चाली में सड़न से बचाव का तरीका"
    },
    category: "Digital Shetishala",
    duration: "12:10 min",
    youtubeId: "onion_storage_chawl",
    speaker: "DOGR Pune Post-Harvest Experts",
    views: "2.4 Lakh",
    url: "https://www.youtube.com/results?search_query=onion+chawl+storage+management+marathi",
  },
  {
    id: "vid-04",
    title: {
      en: "Farmer Success Story: Saving ₹25,000 per Acre with Drip Fertigation",
      mr: "शेतकरी यशोगाथा: ठिबक सिंचन व पोक्रा योजनेतून एकरी २५ हजार रुपयांची बचत",
      hi: "सफल किसान: ड्रिप फर्टिगेशन से लागत में 40% कमी और बंपर पैदावार"
    },
    category: "Farmer Story",
    duration: "09:30 min",
    youtubeId: "farmer_success_drip",
    speaker: "Balasaheb Patil (Progressive Farmer)",
    views: "1.8 Lakh",
    url: "https://www.youtube.com/results?search_query=drip+irrigation+farmer+success+story+maharashtra",
  },
  {
    id: "vid-05",
    title: {
      en: "Drip Automation & Venturi Calibration: Avoiding Dripper Clogging",
      mr: "ठिबक सिंचन व व्हेंचुरी खते सोडण्याचे गणित: चोकअप रोखण्याचे सोपे उपाय",
      hi: "ड्रिप और वेंचुरी से खाद देने की सटीक विधि"
    },
    category: "Digital Shetishala",
    duration: "16:15 min",
    youtubeId: "drip_venturi_calibration",
    speaker: "Er. Sachin Jadhav (Micro-Irrigation Specialist)",
    views: "94K",
    url: "https://www.youtube.com/results?search_query=venturi+fertigation+drip+cleaning+hcl",
  },
  {
    id: "vid-06",
    title: {
      en: "Natural Farming: Dashaparni Ark & Neem Extract Masterclass",
      mr: "नैसर्गिक शेती: घरच्या घरी दशपर्णी अर्क व निंबोळी अर्क बनवण्याची प्रात्यक्षिक कृती",
      hi: "घर पर दशपर्णी अर्क और नीम तेल कीटनाशक तैयार करने की पूरी विधि"
    },
    category: "Pest Control",
    duration: "21:30 min",
    youtubeId: "dashaparni_ark_prep",
    speaker: "Subhash Sharma (Natural Farming Guru)",
    views: "3.1 Lakh",
    url: "https://www.youtube.com/results?search_query=dashaparni+ark+preparation+marathi",
  }
];

export interface AgriMagazine {
  id: string;
  title: { en: string; mr: string; hi: string };
  issue: string;
  publisher: string;
  publishDate: string;
  pdfUrl: string;
  pages: number;
  topics: string[];
}

export const AGRI_MAGAZINES: AgriMagazine[] = [
  {
    id: "mag-01",
    title: {
      en: "Shetkari Magazine (शेतकरी मासिक) — Special Kharif Planning Issue",
      mr: "शेतकरी मासिक — खरीप हंगाम नियोजन विशेषांक",
      hi: "शेतकरी पत्रिका — खरीफ फसल नियोजन विशेषांक"
    },
    issue: "October 2026 Edition",
    publisher: "Directorate of Agriculture, Govt of Maharashtra, Pune",
    publishDate: "2026-10-01",
    pdfUrl: "https://krishi.maharashtra.gov.in/",
    pages: 48,
    topics: ["Kharif Crop Selection", "Biofertilizers", "MahaDBT Schemes", "Agro-Weather Radar"]
  },
  {
    id: "mag-02",
    title: {
      en: "MahaPashudhan Magazine (महापशुधन मासिक) — Dairy & Fodder Management",
      mr: "महापशुधन मासिक — दुग्ध व्यवसाय व हिरवा चारा नियोजन",
      hi: "महापशुधन पत्रिका — डेयरी एवं हरा चारा प्रबंधन"
    },
    issue: "February 2026 Edition",
    publisher: "Animal Husbandry Commissionerate, Maharashtra",
    publishDate: "2026-02-15",
    pdfUrl: "https://ahd.maharashtra.gov.in/",
    pages: 36,
    topics: ["Silage Making (मुरघास)", "Fodder Scarcity", "Cattle Vaccination", "KCC Animal Husbandry Loan"]
  },
  {
    id: "mag-03",
    title: {
      en: "Krishi Samvad Bulletin (कृषी संवाद) — Climate Resilient Technologies",
      mr: "कृषी संवाद — हवामान अनुकूल शेती तंत्रज्ञान विशेषांक",
      hi: "कृषि संवाद — जलवायु अनुकूल तकनीक विशेषांक"
    },
    issue: "January 2026 Edition",
    publisher: "MahaPoCRA & WOTR Research Cell",
    publishDate: "2026-01-20",
    pdfUrl: "https://mahapocra.gov.in/",
    pages: 40,
    topics: ["PoCRA Impact", "Water Budgeting", "Solar Micro-Pumps", "Soil Health Rehabilitation"]
  },
  {
    id: "mag-04",
    title: {
      en: "Baliraja Magazine (बळीराजा मासिक) — Modern Drip & Micro-Nutrient Special",
      mr: "बळीराजा मासिक — आधुनिक ठिबक व सूक्ष्म अन्नद्रव्य विशेषांक",
      hi: "बलिराजा पत्रिका — आधुनिक ड्रिप सिंचाई विशेषांक"
    },
    issue: "November 2026 Edition",
    publisher: "Baliraja Publications, Pune",
    publishDate: "2026-11-01",
    pdfUrl: "https://baliraja.com/",
    pages: 52,
    topics: ["Drip Automation", "Zinc & Boron Deficiency", "Cotton Pest Cycle", "Solar Pumps"]
  },
  {
    id: "mag-05",
    title: {
      en: "Agrowon Special (अ‍ॅग्रोवन विशेषांक) — Export Quality Horticulture",
      mr: "अ‍ॅग्रोवन विशेषांक — निर्यातक्षम फलोत्पादन व कांदा साठवणूक तंत्र",
      hi: "एग्रोवन विशेषांक — निर्यात योग्य बागवानी तकनीक"
    },
    issue: "December 2026 Edition",
    publisher: "Sakal Media Agrowon Division",
    publishDate: "2026-12-01",
    pdfUrl: "https://agrowon.esakal.com/",
    pages: 64,
    topics: ["Pomegranate Blight", "APMC Modernization", "WDRA Warehouse Receipts", "Cold Chains"]
  }
];

export interface CropStageGuide {
  crop: string;
  name: { en: string; mr: string; hi: string };
  duration: string;
  stages: {
    stageName: { en: string; mr: string; hi: string };
    das: string;
    description: { en: string; mr: string; hi: string };
    fertilizer: { en: string; mr: string; hi: string };
    irrigation: { en: string; mr: string; hi: string };
    pestAlert: { en: string; mr: string; hi: string };
  }[];
}

export const CROP_STAGES_GUIDES: CropStageGuide[] = [
  {
    crop: "Cotton",
    name: { en: "Cotton (कापूस)", mr: "कापूस (बीटी कॉटन)", hi: "कपास (बीटी कॉटन)" },
    duration: "150 - 165 Days",
    stages: [
      {
        stageName: { en: "Germination & Seedling", mr: "उगवण व रोप अवस्था", hi: "अंकुरण एवं पौधा अवस्था" },
        das: "0 - 20 DAS",
        description: { en: "Root establishment and true leaf emergence", mr: "नांग्या भरणे व मुळे खोल जाणे", hi: "जड़ों का विकास एवं पहली पत्ती" },
        fertilizer: { en: "Basal dose: DAP or 10:26:26 with Neem cake", mr: "डीएपी किंवा १०:२६:२६ + निंबोळी पेंड बेसल डोस", hi: "बुवाई के समय डीएपी या 10:26:26 खाद" },
        irrigation: { en: "Light life-saving irrigation, no stagnation", mr: "हलके पाणी द्यावे, पाणी साचू देऊ नये", hi: "हल्की सिंचाई, जलभराव न होने दें" },
        pestAlert: { en: "Thrips & Aphids: monitor lower leaf curling", mr: "रसशोषक किडी: पाने चुरगळणे तपासा", hi: "थ्रिप्स व माहू से पत्तियों का मुड़ना" }
      },
      {
        stageName: { en: "Squaring & Vegetative", mr: "पाते लागणे व शाकीय वाढ", hi: "कली बनना एवं बढ़वार" },
        das: "21 - 50 DAS",
        description: { en: "Branching and square (patya) formation", mr: "फांद्या फुटणे व पात्या धरणे", hi: "शाखाओं का विस्तार व कलियां आना" },
        fertilizer: { en: "Top-dress urea or spray IFFCO Nano Urea (4ml/L)", mr: "नॅनो युरिया (४ मि.ली./लिटर) फवारणी + १९:१९:१९", hi: "नैनो यूरिया स्प्रे 4 मिली/ली + 19:19:19" },
        irrigation: { en: "Irrigate every 10-12 days based on soil moisture", mr: "जमिनीच्या मगदूरानुसार १०-१२ दिवसांनी पाणी", hi: "10-12 दिन के अंतराल पर सिंचाई" },
        pestAlert: { en: "Install 5 pheromone traps/acre for Pink Bollworm", mr: "गुलाबी बोंडअळीसाठी एकरी ५ कामगंध सापळे लावा", hi: "गुलाबी सुंडी हेतु 5 फेरोमोन ट्रैप लगाएं" }
      },
      {
        stageName: { en: "Flowering & Boll Development", mr: "फुलोरा व बोंड विकास", hi: "फूल एवं गूलर विकास" },
        das: "51 - 100 DAS",
        description: { en: "Peak boll formation and weight gain", mr: "बोंडांची संख्या वाढणे व वजन भरणे", hi: "गूलर का आकार एवं वजन बढ़ना" },
        fertilizer: { en: "Foliar 00:52:34 (5g/L) + Boron (1g/L)", mr: "००:५२:३४ (५ ग्रॅम) + बोरॉन (१ ग्रॅम/लिटर) फवारणी", hi: "00:52:34 और बोरॉन का छिड़काव" },
        irrigation: { en: "Critical stage: avoid any water stress", mr: "अतिसंवेदनशील टप्पा: पाण्याचा ताण पडू देऊ नये", hi: "अति संवेदनशील अवस्था: सिंचाई नियमित रखें" },
        pestAlert: { en: "Inspect green bolls for bollworm entry rosette flowers", mr: "कमळासारखी फुले (Rosette flower) दिसल्यास लगेच नष्ट करा", hi: "गुलाब जैसे फूल तुरंत तोड़कर नष्ट करें" }
      },
      {
        stageName: { en: "Boll Bursting & Picking", mr: "बोंडे फुटणे व वेचणी", hi: "गूलर खिलना व चुनाई" },
        das: "101 - 160 DAS",
        description: { en: "Fluffy clean cotton picking and drying", mr: "स्वच्छ व कोरडी वेचणी", hi: "सूखे व साफ मौसम में कपास चुनाई" },
        fertilizer: { en: "Potassium Nitrate 13:00:45 (10g/L) to prevent leaf reddening", mr: "पाने लाल पडू नयेत म्हणून १३:००:४५ फवारणी", hi: "पत्तियां लाल होने से रोकने 13:00:45 स्प्रे" },
        irrigation: { en: "Stop irrigation 15 days before major picking", mr: "वेचणीच्या १५ दिवस आधी पाणी देणे थांबवावे", hi: "चुनाई से 15 दिन पूर्व सिंचाई बंद करें" },
        pestAlert: { en: "Store picked cotton in moisture-free shed to avoid yellow staining", mr: "कापूस ओल्या जागेत ठेवू नका, पिवळा पडू देऊ नका", hi: "कपास सूखी जगह पर ही भंडारित करें" }
      }
    ]
  },
  {
    crop: "Soybean",
    name: { en: "Soybean (सोयाबीन)", mr: "सोयाबीन (जेएस ३३५ / ९३०५)", hi: "सोयाबीन" },
    duration: "95 - 105 Days",
    stages: [
      {
        stageName: { en: "Emergence & Trifoliate", mr: "उगवण व तीन पानी अवस्था", hi: "अंकुरण एवं तीन पत्ती" },
        das: "0 - 20 DAS",
        description: { en: "Nodule formation by Rhizobium bacteria", mr: "मुळांवर रायझोबियमच्या गाठी तयार होणे", hi: "जड़ों में जीवाणु ग्रंथियों का विकास" },
        fertilizer: { en: "Single Super Phosphate (SSP) 150kg/acre + Rhizobium seed treatment", mr: "सिंगल सुपर फॉस्फेट (SSP) + गंधक बेसल डोस", hi: "सिंगल सुपर फास्फेट एवं सल्फर बेसल डोस" },
        irrigation: { en: "Moisture required at germination", mr: "उगवणीच्या वेळी पुरेसा ओलावा असावा", hi: "अंकुरण के समय उचित नमी" },
        pestAlert: { en: "Stem fly & Girdle beetle monitoring", mr: "खोडमाशी व चक्रभुंगा या किडींचे निरीक्षण", hi: "तना मक्खी एवं चक्र भृंग से बचाव" }
      },
      {
        stageName: { en: "Branching & Flowering", mr: "शाकीय वाढ व फुलोरा", hi: "शाखा एवं फूल अवस्था" },
        das: "21 - 50 DAS",
        description: { en: "Rapid foliage canopy and flower clusters", mr: "फुले लागणे व खोडाचा विस्तार", hi: "फूलों का गुच्छा एवं वानस्पतिक फैलाव" },
        fertilizer: { en: "Foliar 19:19:19 (5g/L) + Micronutrients", mr: "१९:१९:१९ व सूक्ष्म अन्नद्रव्य फवारणी", hi: "19:19:19 एवं सूक्ष्म पोषक स्प्रे" },
        irrigation: { en: "Flowering is critical: ensure moisture", mr: "फुलोरा अवस्थेत पाण्याचा ताण टाळावा", hi: "फूल आते समय पानी की कमी न होने दें" },
        pestAlert: { en: "Spodoptera / Tobacco caterpillar defoliation watch", mr: "तंबाखूची लष्करी अळी पाने खात असल्यास नियंत्रण", hi: "तम्बाकू की इल्ली से पत्तियों की रक्षा करें" }
      },
      {
        stageName: { en: "Pod Development & Grain Filling", mr: "शेंगा धरणे व दाणे भरणे", hi: "फली बनना एवं दाना भराव" },
        das: "51 - 85 DAS",
        description: { en: "Pod elongation and bean size swelling", mr: "शेंगांमध्ये दाणे टपोरे होणे", hi: "फलियों में दानों का पुष्ट होना" },
        fertilizer: { en: "Foliar 00:52:34 (5g/L) + 00:00:50 at late stage", mr: "००:५२:३४ व ००:००:५० फवारल्याने दाणे वजनदार होतात", hi: "00:52:34 स्प्रे से दानों में चमक व वजन" },
        irrigation: { en: "Protect against late dry spells", mr: "पावसाचा खंड पडल्यास संरक्षक पाणी द्यावे", hi: "सूखे की स्थिति में रक्षात्मक सिंचाई करें" },
        pestAlert: { en: "Pod borer (Helicoverpa) damage prevention", mr: "शेंगा पोखरणाऱ्या अळीचा बंदोबस्त", hi: "फली छेदक इल्ली की रोकथाम करें" }
      }
    ]
  }
];

export interface SoilHealthCardData {
  farmerName: string;
  sampleNo: string;
  surveyNo: string;
  village: string;
  testDate: string;
  parameters: {
    name: string;
    value: string;
    unit: string;
    status: "Low" | "Medium" | "High" | "Normal" | "Alkaline" | "Acidic" | "Deficient";
    ideal: string;
  }[];
  recommendations: {
    mr: string;
    hi: string;
    en: string;
  }[];
}

export const DEMO_SOIL_CARD: SoilHealthCardData = {
  farmerName: "Rajesh Kumar (राजेश कुमार)",
  sampleNo: "SHC-MH-WRD-2026-4821",
  surveyNo: "142/A (North Plot)",
  village: "Deoli, Wardha",
  testDate: "2026-02-14",
  parameters: [
    { name: "सामू (pH)", value: "8.1", unit: "pH", status: "Alkaline", ideal: "6.5 - 7.5" },
    { name: "क्षारता (EC)", value: "0.45", unit: "dS/m", status: "Normal", ideal: "< 1.0" },
    { name: "सेंद्रिय कर्ब (OC)", value: "0.42%", unit: "%", status: "Low", ideal: "> 0.75%" },
    { name: "उपलब्ध नत्र (N)", value: "185", unit: "kg/ha", status: "Low", ideal: "280 - 560" },
    { name: "उपलब्ध स्फुरद (P)", value: "18.4", unit: "kg/ha", status: "Medium", ideal: "14 - 28" },
    { name: "उपलब्ध पालाश (K)", value: "340", unit: "kg/ha", status: "High", ideal: "145 - 335" },
    { name: "जस्त (Zinc)", value: "0.48", unit: "ppm", status: "Deficient", ideal: "> 0.60" },
    { name: "गंधक (Sulphur)", value: "8.2", unit: "ppm", status: "Low", ideal: "> 10.0" }
  ],
  recommendations: [
    {
      mr: "मातीचा सामू ८.१ (चोपण/क्षारयुक्त) असल्याने एकरी ५०० किलो कृषी जिप्सम पेरणीपूर्वी जमिनीत मिसळावे.",
      hi: "मिट्टी का पीएच 8.1 (क्षारीय) होने के कारण बुवाई से पहले 500 किग्रा प्रति एकड़ कृषि जिप्सम डालें।",
      en: "Soil pH is 8.1 (alkaline): Apply 500 kg agricultural gypsum per acre before sowing."
    },
    {
      mr: "सेंद्रिय कर्ब वाढवण्यासाठी एकरी ३-४ ट्रॉली चांगले कुजलेले शेणखत किंवा ताग/धैंचाचे हिरवळीचे खत घ्यावे.",
      hi: "जैविक कार्बन बढ़ाने हेतु प्रति एकड़ 3-4 ट्रॉली सड़ी गोबर खाद या ढैंचा हरी खाद का उपयोग करें।",
      en: "To boost organic carbon, incorporate 3-4 trolleys well-decomposed FYM or green manuring."
    },
    {
      mr: "जस्त (झिंक) ची कमतरता भरून काढण्यासाठी एकरी १० किलो झिंक सल्फेट (२१%) बेसल खतासोबत द्यावे.",
      hi: "जिंक की कमी दूर करने के लिए 10 किग्रा जिंक सल्फेट (21%) बुवाई के समय मिट्टी में दें।",
      en: "Correct zinc deficiency by applying 10 kg Zinc Sulphate (21%) per acre with basal fertilizer."
    }
  ]
};
