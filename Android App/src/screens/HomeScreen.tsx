import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Modal,
  Linking,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { TRANSLATIONS, Language } from "../constants/translations";
import { APMC_MANDIS } from "../constants/mandiData";
import { ACTIVE_CRISIS_ALERTS } from "../services/weatherService";
import {
  fetchMobileFarmAction,
  sendMobileActionFeedback,
  type MobileFarmAction,
} from "../services/farmActionService";

export interface MobileCropItem {
  id: string;
  name: { mr: string; hi: string; en: string };
  variety: string;
  acres: number;
  sowingDate: string;
  daysAfterSowing: number;
  stage: { mr: string; hi: string; en: string };
  progress: number;
  icon: string;
}

const DEFAULT_CROPS: MobileCropItem[] = [
  {
    id: "crop-1",
    name: { mr: "कापूस", hi: "कपास", en: "Cotton" },
    variety: "Bt BG-II",
    acres: 5,
    sowingDate: "2025-11-20",
    daysAfterSowing: 50,
    stage: { mr: "पाते व फुलोरा अवस्था", hi: "कली एवं फूल अवस्था", en: "Squaring & Flowering" },
    progress: 45,
    icon: "🌱"
  },
  {
    id: "crop-2",
    name: { mr: "सोयाबीन", hi: "सोयाबीन", en: "Soybean" },
    variety: "JS-335",
    acres: 3,
    sowingDate: "2025-12-05",
    daysAfterSowing: 35,
    stage: { mr: "शाकीय वाढ अवस्था", hi: "वानस्पतिक बढ़वार", en: "Vegetative Branching" },
    progress: 35,
    icon: "🌿"
  }
];

const PRESET_CROPS = [
  { id: "cotton", name: { mr: "कापूस", hi: "कपास", en: "Cotton" }, variety: "Bt BG-II", icon: "🌱", stage: { mr: "फुलोरा अवस्था", hi: "फूल अवस्था", en: "Flowering" } },
  { id: "soybean", name: { mr: "सोयाबीन", hi: "सोयाबीन", en: "Soybean" }, variety: "JS-335", icon: "🌿", stage: { mr: "शेंगा भरणे", hi: "फली विकास", en: "Pod Development" } },
  { id: "onion", name: { mr: "कांदा", hi: "प्याज", en: "Onion" }, variety: "Bhima Kiran", icon: "🧅", stage: { mr: "कंद फुगवण", hi: "कंद वृद्धि", en: "Bulb Enlargement" } },
  { id: "wheat", name: { mr: "गहू", hi: "गेहूं", en: "Wheat" }, variety: "HD-2967", icon: "🌾", stage: { mr: "ओंबी भरणे", hi: "बाली भराव", en: "Heading & Grain" } },
  { id: "sugarcane", name: { mr: "ऊस", hi: "गन्ना", en: "Sugarcane" }, variety: "Co-0238", icon: "🎋", stage: { mr: "कांड्या वाढ", hi: "बढ़वार", en: "Grand Growth" } },
  { id: "tomato", name: { mr: "टोमॅटो", hi: "टमाटर", en: "Tomato" }, variety: "Abhinav Hybrid", icon: "🍅", stage: { mr: "फळ धारणा", hi: "फल विकास", en: "Fruit Setting" } },
];

interface SmartAgriService {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
  title: { mr: string; hi: string; en: string };
  badge: { mr: string; hi: string; en: string };
  desc: { mr: string; hi: string; en: string };
  details: {
    mr: { heading: string; body: string; bullets: string[]; helpline?: string };
    hi: { heading: string; body: string; bullets: string[]; helpline?: string };
    en: { heading: string; body: string; bullets: string[]; helpline?: string };
  };
}

const SMART_AGRI_SERVICES: SmartAgriService[] = [
  {
    id: "cropStages",
    icon: "calendar-outline",
    color: "#22c55e",
    bgColor: "rgba(34, 197, 94, 0.15)",
    title: { mr: "पीक वाढीचे टप्पे", hi: "फसल विकास अवस्थाएं", en: "Crop Stages & SOPs" },
    badge: { mr: "सल्ला", hi: "गाइड", en: "Advisory" },
    desc: {
      mr: "पेरणीपासून काढणीपर्यंतचे खत, पाणी व कीड वेळापत्रक",
      hi: "बुवाई से कटाई तक खाद, पानी व कीट नियंत्रण समय",
      en: "Stage-wise fertilizer, irrigation, and pest forecast"
    },
    details: {
      mr: {
        heading: "पिकांचे वाढीचे टप्पे व शास्त्रोक्त सल्ला",
        body: "महाराष्ट्र कृषी विद्यापीठांच्या (MPKV/PDKV) शिफारशीनुसार कापूस, सोयाबीन, कांदा व गव्हाचे टप्प्यानुसार नियोजन:",
        bullets: [
          "उगवण टप्पा (०-१५ दिवस): नांग्या भरणे व हलके पाणी",
          "शाकीय वाढ (१६-४५ दिवस): नॅनो युरिया फवारणी व खुरपणी",
          "फुलोरा टप्पा (४६-७५ दिवस): १९:१९:१९ व सूक्ष्म अन्नद्रव्ये",
          "दाणे भरणे (७६-११० दिवस): ००:५२:३४ व संरक्षित पाणी"
        ]
      },
      hi: {
        heading: "फसल की विकास अवस्थाएं एवं वैज्ञानिक सलाह",
        body: "विश्वविद्यालय द्वारा अनुशंसित अवस्था अनुसार प्रबंधन:",
        bullets: [
          "अंकुरण (0-15 दिन): गैप फिलिंग व हल्का पानी",
          "वानस्पतिक बढ़वार (16-45 दिन): नैनो यूरिया स्प्रे",
          "फूल अवस्था (46-75 दिन): 19:19:19 सूक्ष्म पोषक",
          "दाना भराव (76-110 दिन): 00:52:34 का स्प्रे"
        ]
      },
      en: {
        heading: "Crop Growth Stages & University SOPs",
        body: "Standard package of practices from sowing to harvest:",
        bullets: [
          "Germination (0-15 DAS): Gap filling & soil moisture",
          "Vegetative (16-45 DAS): Foliar Nano Urea spray",
          "Flowering (46-75 DAS): 19:19:19 soluble feed",
          "Pod/Grain Filling (76-110 DAS): 00:52:34 foliar"
        ]
      }
    }
  },
  {
    id: "soilHealth",
    icon: "flask-outline",
    color: "#06b6d4",
    bgColor: "rgba(6, 182, 212, 0.15)",
    title: { mr: "मृदा आरोग्य पत्रिका", hi: "मृदा स्वास्थ्य कार्ड", en: "Soil Health Card" },
    badge: { mr: "माती तपासणी", hi: "जांच कार्ड", en: "Soil Test" },
    desc: {
      mr: "सामू (pH), सेंद्रिय कर्ब व अन्नद्रव्यांचे अचूक विश्लेषण",
      hi: "पीएच मान, जैविक कार्बन और पोषक तत्वों की जांच",
      en: "Digital soil rating (pH, OC, NPK) & amendments"
    },
    details: {
      mr: {
        heading: "डिजिटल मृदा आरोग्य पत्रिका व सुधारणा",
        body: "माती परीक्षणावर आधारित प्रमुख निष्कर्ष व उपाय:",
        bullets: [
          "सामू (pH) ७.८ पेक्षा जास्त असल्यास: एकरी २.५ क्विंटल जिप्सम",
          "सेंद्रिय कर्ब ०.५% पेक्षा कमी असल्यास: ३-४ ट्रॉली कुजलेले शेणखत",
          "जस्त (Zinc) कमतरता असल्यास: ८-१० किलो झिंक सल्फेट (२१%)"
        ],
        helpline: "KVK Soil Helpline: 1800-180-1551"
      },
      hi: {
        heading: "मृदा स्वास्थ्य कार्ड रिपोर्ट एवं समाधान",
        body: "मिट्टी जांच के आधार पर आवश्यक सुधार:",
        bullets: [
          "पीएच 7.8 से अधिक: 2.5 क्विंटल/एकड़ जिप्सम डालें",
          "जैविक कार्बन < 0.5%: 3-4 ट्रॉली सड़ी गोबर खाद",
          "जिंक की कमी: 8-10 किग्रा जिंक सल्फेट डालें"
        ],
        helpline: "मृदा हेल्पलाइन: 1800-180-1551"
      },
      en: {
        heading: "Digital Soil Health Card Diagnostics",
        body: "Essential corrective amendments based on test values:",
        bullets: [
          "Alkaline pH > 7.8: Apply 2.5 quintals Gypsum/acre",
          "Low Organic Carbon < 0.5%: 3-4 trolleys FYM/acre",
          "Zinc Deficient < 0.6 ppm: 8-10 kg Zinc Sulphate (21%)"
        ],
        helpline: "Toll-Free Kisan Call Centre: 1800-180-1551"
      }
    }
  },
  {
    id: "chcMachinery",
    icon: "construct-outline",
    color: "#f97316",
    bgColor: "rgba(249, 115, 22, 0.15)",
    title: { mr: "अवजारे सेवा केंद्र", hi: "कस्टम हायरिंग सेंटर", en: "CHC Machinery Bank" },
    badge: { mr: "यंत्र बँक", hi: "किराया", en: "Rental" },
    desc: {
      mr: "ट्रॅक्टर, रोटाव्हेटर व ड्रोन वाजवी भाड्याने मिळवा",
      hi: "ट्रैक्टर, रोटावेटर एवं स्प्रे ड्रोन उचित किराए पर",
      en: "Rent tractors, rotavators, spray drones nearby"
    },
    details: {
      mr: {
        heading: "कृषी अवजारे बँक (CHC) शासकीय भाडे दर",
        body: "पोक्रा व महाडीबीटी योजनेअंतर्गत अधिकृत अवजारे भाडे दर:",
        bullets: [
          "ट्रॅक्टर (४५ HP): ₹५०० - ₹६०० / तास",
          "रोटाव्हेटर मशागत: ₹७५० - ₹८५० / एकर",
          "अत्याधुनिक फवारणी ड्रोन: ₹४०० - ₹५०० / एकर",
          "मळणी यंत्र (थ्रेशर): ₹९०० - ₹१,१०० / तास"
        ]
      },
      hi: {
        heading: "कस्टम हायरिंग सेंटर (यंत्र बैंक) सरकारी किराया दर",
        body: "उपकरण एवं किराये की प्रामाणिक सूची:",
        bullets: [
          "ट्रैक्टर (45 HP): ₹500 - ₹600 / घंटा",
          "रोटावेटर जुताई: ₹750 - ₹850 / एकड़",
          "कृषि स्प्रे ड्रोन: ₹400 - ₹500 / एकड़",
          "थ्रेशर कटाई: ₹900 - ₹1,100 / घंटा"
        ]
      },
      en: {
        heading: "Custom Hiring Centre Machinery Bank Rates",
        body: "Subsidized farm mechanization hourly/acre rentals:",
        bullets: [
          "Tractor (45 HP): ₹500 - ₹600 / hr",
          "Rotavator tillage: ₹750 - ₹850 / acre",
          "Agricultural Spray Drone: ₹400 - ₹500 / acre",
          "Multi-crop Thresher: ₹900 - ₹1,100 / hr"
        ]
      }
    }
  },
  {
    id: "warehouses",
    icon: "business-outline",
    color: "#3b82f6",
    bgColor: "rgba(59, 130, 246, 0.15)",
    title: { mr: "गोदामे व शीतगृह", hi: "गोदाम एवं कोल्ड स्टोरेज", en: "Warehouse Directory" },
    badge: { mr: "MSWC", hi: "WDRA", en: "Storage" },
    desc: {
      mr: "MSWC शासकीय गोदामे व ई-एनडब्ल्यूआर ७०% तारण कर्ज",
      hi: "सरकारी अनाज गोदाम व ई-एनडब्ल्यूआर बंधक लोन",
      en: "Locate dry/cold storage & e-NWR pledge loans"
    },
    details: {
      mr: {
        heading: "महाराष्ट्र वखार महामंडळ (MSWC) गोदामे",
        body: "शेतमाल सुरक्षित साठवण्यासाठी शासकीय सुविधा:",
        bullets: [
          "अनाज साठवणूक दर: ₹०.२० ते ₹०.२५ प्रति पोते / महिना",
          "शीतगृह (Cold Storage): ₹१२० - ₹१६० प्रति क्विंटल / महिना",
          "e-NWR पावतीवर ७०% पर्यंत तत्काळ बँक तारण कर्ज",
          "विमा संरक्षण व कीड नियंत्रण सुविधा मोफत"
        ]
      },
      hi: {
        heading: "एमएसडब्ल्यूसी एवं डब्ल्यूडीआरए प्रमाणित गोदाम",
        body: "अनाज सुरक्षित रखने हेतु सरकारी सुविधाएं:",
        bullets: [
          "अनाज भंडारण दर: ₹0.20 से ₹0.25 प्रति बोरी / महीना",
          "कोल्ड स्टोरेज दर: ₹120 - ₹160 प्रति क्विंटल / महीना",
          "e-NWR रसीद पर 70% तक बैंक बंधक लोन",
          "बीमा एवं कीट सुरक्षा सुविधा उपलब्ध"
        ]
      },
      en: {
        heading: "State Warehousing Corporation (MSWC) Facilities",
        body: "Certified storage infrastructure and pledge loans:",
        bullets: [
          "Grain Storage Rent: ₹0.20 to ₹0.25 / bag / month",
          "Cold Storage Rent: ₹120 to ₹160 / qtl / month",
          "Instant 70% bank pledge loans against e-NWR receipts",
          "100% comprehensive transit & pest insurance included"
        ]
      }
    }
  },
  {
    id: "shetishala",
    icon: "play-circle-outline",
    color: "#ef4444",
    bgColor: "rgba(239, 68, 68, 0.15)",
    title: { mr: "डिजिटल शेतीशाळा", hi: "डिजिटल खेतीशाला", en: "Digital Shetishala" },
    badge: { mr: "व्हिडिओ", hi: "प्रशिक्षण", en: "Video" },
    desc: {
      mr: "कृषी विद्यापीठ व्याख्याने व प्रयोगशील शेतकरी यशोगाथा",
      hi: "कृषि वैज्ञानिक व्याख्यान एवं किसान सफलता की कहानियां",
      en: "Scientist video masterclasses & success stories"
    },
    details: {
      mr: {
        heading: "डिजिटल शेतीशाळा व्हिडिओ प्रशिक्षण वर्ग",
        body: "शेतकऱ्यांसाठी मोफत थेट प्रशिक्षण वर्ग:",
        bullets: [
          "नॅनो खतांचा प्रभावी वापर: डॉ. रामेश्वर शिंदे (IFFCO)",
          "कापसावरील गुलाबी बोंडअळी नियंत्रण: सीआयसीआर नागपूर",
          "ठिबक सिंचनातून ४०% पाण्याची बचत: प्रयोगशील शेतकरी यशोगाथा"
        ]
      },
      hi: {
        heading: "डिजिटल खेतीशाला वीडियो प्रशिक्षण",
        body: "किसानों के लिए निःशुल्क ऑनलाइन प्रशिक्षण:",
        bullets: [
          "नैनो उर्वरक छिड़काव विधि: डॉ. रामेश्वर शिंदे",
          "कपास में गुलाबी सुंडी नियंत्रण: सीआईसीआर नागपुर",
          "ड्रिप सिंचाई से लागत में 40% कमी: किसान अनुभव"
        ]
      },
      en: {
        heading: "Digital Shetishala Video Academy",
        body: "Free scientist video training for modern farming:",
        bullets: [
          "Nano-fertilizer foliar dosing: Dr. Shinde (IFFCO)",
          "Pink bollworm pheromone trapping: CICR Nagpur",
          "Drip irrigation 40% input savings: Farmer Case Study"
        ]
      }
    }
  },
  {
    id: "magazines",
    icon: "newspaper-outline",
    color: "#10b981",
    bgColor: "rgba(16, 185, 129, 0.15)",
    title: { mr: "शेतकरी मासिक", hi: "शेतकरी पत्रिका", en: "Shetkari Magazine" },
    badge: { mr: "ई-मासिक", hi: "पत्रिका", en: "Magazine" },
    desc: {
      mr: "अधिकृत शासकीय शेतकरी मासिक व महापशुधन अंक",
      hi: "आधिकारिक शासकीय शेतकरी मासिक एवं महापशुधन अंक",
      en: "Official Govt Shetkari & MahaPashudhan bulletins"
    },
    details: {
      mr: {
        heading: "अधिकृत शासकीय कृषी मासिके (PDF आवृत्ती)",
        body: "कृषी आयुक्तालय, महाराष्ट्र शासन प्रकाशित अधिकृत अंक:",
        bullets: [
          "शेतकरी मासिक — खरीप हंगाम नियोजन विशेषांक (४८ पृष्ठे)",
          "महापशुधन मासिक — दुग्ध व्यवसाय व मुरघास निर्मिती (३६ पृष्ठे)",
          "कृषी संवाद — हवामान अनुकूल शेती तंत्रज्ञान (पोक्रा)"
        ]
      },
      hi: {
        heading: "आधिकारिक सरकारी कृषि पत्रिकाएं (PDF)",
        body: "महाराष्ट्र शासन कृषि विभाग द्वारा प्रकाशित अंक:",
        bullets: [
          "शेतकरी मासिक — खरीफ फसल नियोजन विशेषांक",
          "महापशुधन पत्रिका — डेयरी एवं साइलेज प्रबंधन",
          "कृषि संवाद — जलवायु अनुकूल तकनीक बुलेटिन"
        ]
      },
      en: {
        heading: "Official Agricultural E-Magazines (PDF)",
        body: "Published monthly by Maharashtra Agriculture Directorate:",
        bullets: [
          "Shetkari Monthly — Kharif Season Planning Edition",
          "MahaPashudhan — Dairy & Silage Making Handbook",
          "Krishi Samvad — Climate Resilient Agriculture (PoCRA)"
        ]
      }
    }
  },
  {
    id: "loans",
    icon: "cash-outline",
    color: "#22c55e",
    bgColor: "rgba(34, 197, 94, 0.15)",
    title: { mr: "पीक कर्ज व वित्त (KCC)", hi: "फसल ऋण एवं केसीसी", en: "Kisan Loans & Credit" },
    badge: { mr: "०% व्याज", hi: "0% ब्याज", en: "0% Interest" },
    desc: {
      mr: "डॉ. पंजाबराव देशमुख ०% व्याज योजना व पीकनिहाय मर्यादा",
      hi: "डॉ. पंजाबराव देशमुख 0% ब्याज योजना व फसल ऋण",
      en: "0% interest crop loan subvention & dynamic scale of finance"
    },
    details: {
      mr: {
        heading: "डॉ. पंजाबराव देशमुख व्याज सवलत योजना",
        body: "वेळेत पीककर्ज भरणाऱ्या शेतकऱ्यांना ३ लाख रुपयांपर्यंत ०% व्याज.",
        bullets: [
          "विनातारण कर्ज मर्यादा: ₹१,६०,०००",
          "३ लाख रुपयांपर्यंत १००% व्याज परतावा",
          "पीकनिहाय स्केल ऑफ फायनान्स मर्यादा"
        ]
      },
      hi: {
        heading: "डॉ. पंजाबराव देशमुख ब्याज रियायत योजना",
        body: "समय पर ऋण चुकाने वाले किसानों को 3 लाख तक 0% ब्याज।",
        bullets: [
          "बिना बंधक ऋण सीमा: ₹1,60,000",
          "3 लाख रुपये तक 100% ब्याज छूट"
        ]
      },
      en: {
        heading: "Dr. Punjabrao Deshmukh Crop Loan Scheme",
        body: "0% net interest up to ₹3,00,000 for prompt repayment.",
        bullets: [
          "Collateral-free limit: ₹1,60,000",
          "100% interest subvention up to ₹3 Lakhs"
        ]
      }
    }
  }
];

interface Props {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigateTab: (tab: any) => void;
}

export default function HomeScreen({ language, onLanguageChange, onNavigateTab }: Props) {
  const t = TRANSLATIONS[language];
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeMahaModal, setActiveMahaModal] = useState<SmartAgriService | null>(null);

  // Proactive Farm Action State
  const [farmAction, setFarmAction] = useState<MobileFarmAction | null>(null);
  const [loadingAction, setLoadingAction] = useState(true);
  const [actionHelpful, setActionHelpful] = useState<boolean | null>(null);
  const [actionActed, setActionActed] = useState<boolean | null>(null);
  const [speakingAction, setSpeakingAction] = useState(false);

  // Registered Crops State
  const [cropsList, setCropsList] = useState<MobileCropItem[]>(DEFAULT_CROPS);
  const [showAddCropModal, setShowAddCropModal] = useState(false);
  const [selectedCropIndex, setSelectedCropIndex] = useState(0);
  const [selectedAcres, setSelectedAcres] = useState(3);
  const [selectedDas, setSelectedDas] = useState(30);

  const handleSaveNewCrop = () => {
    const preset = PRESET_CROPS[selectedCropIndex];
    const newCrop: MobileCropItem = {
      id: `crop-${Date.now()}`,
      name: preset.name,
      variety: preset.variety,
      acres: selectedAcres,
      sowingDate: new Date(Date.now() - selectedDas * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      daysAfterSowing: selectedDas,
      stage: preset.stage,
      progress: Math.min(100, Math.round((selectedDas / 120) * 100)),
      icon: preset.icon,
    };
    setCropsList([newCrop, ...cropsList]);
    setShowAddCropModal(false);
  };

  useEffect(() => {
    setLoadingAction(true);
    fetchMobileFarmAction("user-001", language)
      .then((act) => {
        setFarmAction(act);
        setLoadingAction(false);
      })
      .catch(() => setLoadingAction(false));
  }, [language]);

  const handleSpeakFarmAction = () => {
    if (!farmAction) return;
    if (speakingAction) {
      Speech.stop();
      setSpeakingAction(false);
      return;
    }
    setSpeakingAction(true);
    const speechLang = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
    const textToSpeak = `${farmAction.message}. कारण: ${farmAction.reason}`;
    Speech.speak(textToSpeak, {
      language: speechLang,
      rate: 0.9,
      pitch: 1.0,
      onDone: () => setSpeakingAction(false),
      onError: () => setSpeakingAction(false),
    });
  };

  // Daily AI advice content per language
  const dailyTip = {
    mr: {
      title: "आजचा कृषी सल्ला (AI Expert Tip)",
      tip: "सध्या आंतरराष्ट्रीय खत टंचाईमुळे डीएपी व पोटाशच्या उपलब्धतेवर परिणाम झाला आहे. कपाशी व सोयाबीनसाठी पारंपारिक युरिया ऐवजी नॅनो युरिया (२-४ मि.ली./लिटर) आणि जिवाणू खतांचा (Bio-NPK) वापर करा. यामुळे एकरी ₹१,४०० पर्यंत बचत होईल.",
    },
    hi: {
      title: "आज की विशेष कृषि सलाह (AI Expert Tip)",
      tip: "वर्तमान में अंतरराष्ट्रीय स्तर पर डीएपी और पोटाश की सीमित आपूर्ति को देखते हुए, यूरिया के स्थान पर नैनो यूरिया (2-4 मिली/लीटर) और बायो-एनपीके का उपयोग करें। इससे प्रति एकड़ ₹1,400 तक की बचत होगी और उत्पादन भी बढ़ेगा।",
    },
    en: {
      title: "Today's AI Advisory (Expert Tip)",
      tip: "Due to global fertilizer transit bottlenecks, substitute bulk urea with Nano Urea (2-4 ml/L) & Bio-NPK consortia. This cuts input costs by up to ₹1,400/acre while enhancing nitrogen uptake efficiency to 80%.",
    },
  }[language];

  const handleToggleVoice = async () => {
    if (isPlayingAudio) {
      Speech.stop();
      setIsPlayingAudio(false);
      return;
    }

    setIsPlayingAudio(true);
    const speechLang = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
    Speech.speak(dailyTip.tip, {
      language: speechLang,
      rate: 0.9,
      pitch: 1.0,
      onDone: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false),
    });
  };

  // Preview mandis
  const defaultMandi = APMC_MANDIS[0]; // Kalamna / Nagpur

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Ionicons name="leaf" size={20} color="#16a34a" />
          </View>
          <View>
            <Text style={styles.appName}>{t.appName}</Text>
            <Text style={styles.appSub}>{t.appSub}</Text>
          </View>
        </View>

        {/* Language selector chips */}
        <View style={styles.langSelector}>
          {(["mr", "hi", "en"] as Language[]).map((lng) => {
            const label = lng === "mr" ? "मराठी" : lng === "hi" ? "हिंदी" : "EN";
            const isActive = language === lng;
            return (
              <TouchableOpacity
                key={lng}
                style={[styles.langBtn, isActive && styles.langBtnActive]}
                onPress={() => onLanguageChange(lng)}
              >
                <Text style={[styles.langBtnText, isActive && styles.langBtnTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTextCol}>
          <View style={styles.heroPillRow}>
            <View style={styles.heroPill}>
              <Ionicons name="sparkles" size={13} color="#22c55e" />
              <Text style={styles.heroPillText}>
                {language === "mr" ? "सक्रिय AI कृषी प्रणाली" : language === "hi" ? "सक्रिय AI कृषि सिस्टम" : "Active AI Farming Engine"}
              </Text>
            </View>
            <View style={styles.liveSyncBadge}>
              <View style={styles.greenDot} />
              <Text style={styles.liveSyncBadgeText}>
                {language === "mr" ? "२४ तास थेट अपडेट" : language === "hi" ? "24h लाइव सिंक" : "24h Live"}
              </Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>
            {language === "mr"
              ? "स्मार्ट शेती, हमीभाव व अचूक हवामान"
              : language === "hi"
              ? "स्मार्ट खेती, हमीभाव और मौसम"
              : "Smart Farming, Live Mandi & Radar"}
          </Text>
          <Text style={styles.heroSub}>
            {language === "mr"
              ? "विदर्भ व महाराष्ट्र शेतकरी विशेष आवृत्ती"
              : language === "hi"
              ? "महाराष्ट्र एवं मध्य भारत विशेष संस्करण"
              : "Precision Agricultural Advisory Suite"}
          </Text>
        </View>
      </View>

      {/* ── TODAY'S FARM ACTION PROACTIVE AGENT CARD ── */}
      <View
        style={[
          styles.farmActionCard,
          farmAction?.urgency === "high"
            ? styles.urgentBorder
            : farmAction?.urgency === "low"
            ? styles.lowBorder
            : styles.mediumBorder,
        ]}
      >
        <View style={styles.farmActionHeader}>
          <View style={styles.farmActionBadgeRow}>
            <View
              style={[
                styles.urgencyPill,
                farmAction?.urgency === "high"
                  ? styles.urgentPill
                  : farmAction?.urgency === "low"
                  ? styles.lowPill
                  : styles.mediumPill,
              ]}
            >
              <Text style={styles.urgencyPillText}>
                {farmAction?.urgency === "high"
                  ? language === "mr"
                    ? "🚨 तातडीची कृती आवश्यक"
                    : language === "hi"
                    ? "🚨 तत्काल कार्रवाई आवश्यक"
                    : "🚨 URGENT ACTION"
                  : farmAction?.urgency === "low"
                  ? language === "mr"
                    ? "🌿 नियमित शेती सल्ला"
                    : language === "hi"
                    ? "🌿 नियमित कृषि सलाह"
                    : "🌿 ROUTINE"
                  : language === "mr"
                  ? "⚡ आजचा महत्त्वाचा सल्ला"
                  : language === "hi"
                  ? "⚡ आज की महत्वपूर्ण सलाह"
                  : "⚡ ADVISORY"}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.actionVoiceBtn, speakingAction && styles.actionVoiceBtnActive]}
              onPress={handleSpeakFarmAction}
              activeOpacity={0.8}
            >
              <Ionicons
                name={speakingAction ? "stop-circle" : "volume-high"}
                size={16}
                color={speakingAction ? "#ffffff" : "#22c55e"}
              />
              <Text
                style={[
                  styles.actionVoiceBtnText,
                  speakingAction && styles.actionVoiceBtnTextActive,
                ]}
              >
                {speakingAction
                  ? language === "mr" ? "थांबवा" : language === "hi" ? "बंद" : "Stop"
                  : language === "mr" ? "सल्ला ऐका" : language === "hi" ? "सलाह सुनें" : "Listen"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.farmActionTitle}>
          {language === "mr"
            ? "🌾 आजचा शेती सल्ला (Today's Action)"
            : language === "hi"
            ? "🌾 आज की कृषि सलाह (Today's Action)"
            : "🌾 Today's Farm Action"}
        </Text>

        {loadingAction ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12 }}>
            <ActivityIndicator size="small" color="#22c55e" />
            <Text style={{ color: "#94a3b8", fontSize: 13 }}>
              {language === "mr" ? "AI शेती सल्ला तपासत आहे..." : "Loading today's advice..."}
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.farmActionMessage}>
              {farmAction?.message ||
                (language === "mr"
                  ? "शेतातील पिकांची पाहणी करा व कीड नियंत्रणासाठी सजग राहा."
                  : "Inspect crops today.")}
            </Text>

            {farmAction?.reason && (
              <View style={styles.farmActionReasonBox}>
                <Ionicons name="information-circle" size={15} color="#4ade80" style={{ marginTop: 2 }} />
                <Text style={styles.farmActionReasonText}>{farmAction.reason}</Text>
              </View>
            )}

            {/* Helpful Feedback Loop Buttons */}
            <View style={styles.actionFeedbackRow}>
              <Text style={styles.feedbackPrompt}>
                {language === "mr" ? "सल्ला उपयोगी ठरला का?" : language === "hi" ? "क्या सलाह उपयोगी थी?" : "Was this helpful?"}
              </Text>
              <View style={styles.feedbackButtonsGroup}>
                <TouchableOpacity
                  style={[styles.feedbackChip, actionHelpful === true && styles.feedbackChipActive]}
                  onPress={() => {
                    setActionHelpful(true);
                    sendMobileActionFeedback(true, actionActed);
                  }}
                >
                  <Text style={styles.feedbackChipText}>
                    👍 {language === "mr" ? "हो" : language === "hi" ? "हाँ" : "Yes"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.feedbackChip, actionHelpful === false && styles.feedbackChipInactive]}
                  onPress={() => {
                    setActionHelpful(false);
                    sendMobileActionFeedback(false, actionActed);
                  }}
                >
                  <Text style={styles.feedbackChipText}>
                    👎 {language === "mr" ? "नाही" : language === "hi" ? "नहीं" : "No"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </View>

      {/* ── MY REGISTERED CROPS & PLOTS SECTION ── */}
      <View style={styles.cropsCard}>
        <View style={styles.cropsHeader}>
          <View style={styles.cropsHeaderTitleRow}>
            <View style={styles.cropsIconBadge}>
              <Ionicons name="leaf" size={16} color="#22c55e" />
            </View>
            <View>
              <Text style={styles.cropsTitle}>
                {language === "mr" ? "माझी नोंदणीकृत पिके" : language === "hi" ? "मेरी पंजीकृत फसलें" : "My Cultivated Crops"}
              </Text>
              <Text style={styles.cropsSubtitle}>
                {cropsList.length} {language === "mr" ? "पिके शेतात सक्रिय" : language === "hi" ? "फसलें सक्रिय" : "Crops Active"}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.addCropBtn}
            onPress={() => setShowAddCropModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={16} color="#ffffff" />
            <Text style={styles.addCropBtnText}>
              {language === "mr" ? "नवीन पीक" : language === "hi" ? "फसल जोड़ें" : "Add Crop"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Crops Horizontal Scroll */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cropsScroll}>
          {cropsList.map((crop) => (
            <View key={crop.id} style={styles.cropCardItem}>
              <View style={styles.cropCardTop}>
                <Text style={styles.cropEmoji}>{crop.icon}</Text>
                <View style={styles.cropInfoCol}>
                  <Text style={styles.cropItemName}>{crop.name[language]}</Text>
                  <Text style={styles.cropItemVariety}>
                    {crop.variety} · {crop.acres} {language === "mr" ? "एकर" : language === "hi" ? "एकड़" : "Acres"}
                  </Text>
                </View>
              </View>

              <View style={styles.cropStageRow}>
                <View style={styles.cropStageBadge}>
                  <Text style={styles.cropStageBadgeText}>{crop.stage[language]}</Text>
                </View>
                <Text style={styles.cropDasText}>{crop.daysAfterSowing} DAS</Text>
              </View>

              {/* Progress bar */}
              <View style={styles.cropProgressTrack}>
                <View style={[styles.cropProgressFill, { width: `${crop.progress}%` }]} />
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* ── 1-TAP EMERGENCY CALL CENTER HELPLINE STRIP ── */}
      <View style={styles.hotlineStrip}>
        <Text style={styles.hotlineHeading}>
          📞 {language === "mr" ? "मोफत शासकीय शेतकरी हेल्पलाइन (एका टॅपने कॉल करा):" : language === "hi" ? "निःशुल्क किसान हेल्पलाइन (एक टैप में कॉल करें):" : "Toll-Free Farmer Helplines (Tap to Call):"}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hotlineScroll}>
          <TouchableOpacity
            style={styles.hotlineBtn}
            onPress={() => Linking.openURL("tel:18001801551")}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={15} color="#ffffff" />
            <Text style={styles.hotlineBtnText}>
              {language === "mr" ? "किसान कॉल सेंटर (1800-180-1551)" : language === "hi" ? "किसान कॉल सेंटर (1800-180-1551)" : "Kisan Call Center (1800-180-1551)"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.hotlineBtn, { backgroundColor: "#0284c7" }]}
            onPress={() => Linking.openURL("tel:18001208040")}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={15} color="#ffffff" />
            <Text style={styles.hotlineBtnText}>
              {language === "mr" ? "पोक्रा शेती हेल्पलाइन (1800-120-8040)" : language === "hi" ? "पोक्रा हेल्पलाइन" : "PoCRA Agriculture Help"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Urgent Crisis Alert Banner */}
      <TouchableOpacity
        style={styles.crisisBanner}
        onPress={() => onNavigateTab("schemes")}
        activeOpacity={0.85}
      >
        <View style={styles.crisisIconBox}>
          <Ionicons name="warning" size={24} color="#dc2626" />
        </View>
        <View style={styles.crisisTextBox}>
          <View style={styles.crisisBadgeRow}>
            <Text style={styles.crisisTag}>CRISIS MONITOR</Text>
            <Text style={styles.crisisArrowText}>
              {language === "mr" ? "खत मदत योजना पहा →" : language === "hi" ? "उर्वरक राहत देखें →" : "View Relief →"}
            </Text>
          </View>
          <Text style={styles.crisisTitle}>
            {ACTIVE_CRISIS_ALERTS[0].title[language]}
          </Text>
          <Text style={styles.crisisSummary} numberOfLines={2}>
            {ACTIVE_CRISIS_ALERTS[0].impact[language]}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Core Features 6-Tool Quick Action Grid */}
      <Text style={styles.sectionHeading}>
        {language === "mr" ? "महत्त्वाची साधने" : language === "hi" ? "मुख्य सुविधाएं" : "Core Agricultural Tools"}
      </Text>

      <View style={styles.grid}>
        {/* 1. Mandi Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#22c55e" }]}
          onPress={() => onNavigateTab("mandi")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#dcfce7" }]}>
              <Ionicons name="trending-up" size={22} color="#16a34a" />
            </View>
            <View style={styles.livePulse}>
              <View style={styles.greenDot} />
              <Text style={styles.liveText}>LIVE GPS</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>{t.tabs.mandi}</Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "जवळची बाजार समिती (लासलगाव/कलमना) व थेट भाव"
              : language === "hi"
              ? "निकटतम मंडी (लासलगांव/कलमना) व ताज़ा भाव"
              : "Nearest APMC yards & live daily modal rates"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={styles.actionLink}>
              {language === "mr" ? "भाव तपासा" : language === "hi" ? "भाव देखें" : "View Rates"} →
            </Text>
          </View>
        </TouchableOpacity>

        {/* 2. AI Scanner Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#0284c7" }]}
          onPress={() => onNavigateTab("scanner")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#e0f2fe" }]}>
              <Ionicons name="camera" size={22} color="#0284c7" />
            </View>
            <View style={[styles.livePulse, { backgroundColor: "#f0f9ff" }]}>
              <Text style={[styles.liveText, { color: "#0284c7" }]}>ICAR 98%</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>{t.tabs.scanner}</Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "पानाचा फोटो काढा व रोग नियंत्रण उपाय मिळवा"
              : language === "hi"
              ? "पत्ती का फोटो लें और रोग नियंत्रण उपाय जानें"
              : "Leaf pathology scan & active ingredient dosage"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={[styles.actionLink, { color: "#0284c7" }]}>
              {language === "mr" ? "स्कॅन करा" : language === "hi" ? "स्कैन करें" : "Scan Leaf"} →
            </Text>
          </View>
        </TouchableOpacity>

        {/* 3. Government Schemes Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#dc2626" }]}
          onPress={() => onNavigateTab("schemes")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#fee2e2" }]}>
              <Ionicons name="document-text" size={22} color="#dc2626" />
            </View>
            <View style={[styles.livePulse, { backgroundColor: "#fef2f2" }]}>
              <Text style={[styles.liveText, { color: "#dc2626" }]}>₹5,000 RELIEF</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>
            {language === "mr" ? "सरकारी योजना" : language === "hi" ? "सरकारी योजनाएं" : "Govt Schemes"}
          </Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "खत अनुदान, ०% KCC पीक कर्ज व पीएम-किसान पोर्टल"
              : language === "hi"
              ? "खाद सब्सिडी, 0% KCC फसल ऋण व सम्मान निधि"
              : "₹5,000 fertilizer relief, 0% KCC & solar pumps"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={[styles.actionLink, { color: "#dc2626" }]}>
              {language === "mr" ? "योजना पहा" : language === "hi" ? "योजनाएं देखें" : "Explore"} →
            </Text>
          </View>
        </TouchableOpacity>

        {/* 4. Weather Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#f59e0b" }]}
          onPress={() => onNavigateTab("weather")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#fef3c7" }]}>
              <Ionicons name="cloud-outline" size={22} color="#d97706" />
            </View>
            <View style={[styles.livePulse, { backgroundColor: "#fffbeb" }]}>
              <Text style={[styles.liveText, { color: "#d97706" }]}>7 DAYS</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>{t.tabs.weather}</Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "७ दिवसांचा हवामान अंदाज व पावसाची शक्यता"
              : language === "hi"
              ? "7-दिवसीय मौसम पूर्वानुमान और बारिश अलर्ट"
              : "Hyper-local forecast & unseasonal rain alerts"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={[styles.actionLink, { color: "#d97706" }]}>
              {language === "mr" ? "अंदाज पहा" : language === "hi" ? "पूर्वानुमान देखें" : "View Radar"} →
            </Text>
          </View>
        </TouchableOpacity>

        {/* 5. Apna Kisan AI Doctor Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#16a34a" }]}
          onPress={() => onNavigateTab("chat")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#dcfce7" }]}>
              <Ionicons name="chatbubbles" size={22} color="#16a34a" />
            </View>
            <View style={[styles.livePulse, { backgroundColor: "#f0fdf4" }]}>
              <Text style={[styles.liveText, { color: "#16a34a" }]}>24x7 VOICE</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>
            {language === "mr" ? "आपला किसान AI" : language === "hi" ? "किसान AI डॉक्टर" : "Kisan AI Doctor"}
          </Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "पिकावरील कीड, खत व भावाबद्दल थेट प्रश्न विचारा"
              : language === "hi"
              ? "कीट, खाद व भाव पर बोलकर या लिखकर प्रश्न पूछें"
              : "Chat with AI crop doctor & get answers in voice"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={[styles.actionLink, { color: "#16a34a" }]}>
              {language === "mr" ? "सल्ला विचारा" : language === "hi" ? "सलाह पूछें" : "Ask Doctor"} →
            </Text>
          </View>
        </TouchableOpacity>

        {/* 6. Fertilizer & Economics Calculator Card */}
        <TouchableOpacity
          style={[styles.actionCard, { borderLeftColor: "#8b5cf6" }]}
          onPress={() => onNavigateTab("calculator")}
          activeOpacity={0.85}
        >
          <View style={styles.actionCardHeader}>
            <View style={[styles.actionIconBox, { backgroundColor: "#ede9fe" }]}>
              <Ionicons name="calculator-outline" size={22} color="#7c3aed" />
            </View>
            <View style={[styles.livePulse, { backgroundColor: "#f5f3ff" }]}>
              <Text style={[styles.liveText, { color: "#7c3aed" }]}>NPK + NANO</Text>
            </View>
          </View>
          <Text style={styles.actionTitle}>
            {language === "mr" ? "खत व नफा गणित" : language === "hi" ? "खाद एवं मुनाफा" : "Fertilizer Calc"}
          </Text>
          <Text style={styles.actionDesc}>
            {language === "mr"
              ? "युरिया-डीएपी गोण्यांचे गणित व तुटवडा असताना पर्याय"
              : language === "hi"
              ? "यूरिया-डीएपी का हिसाब व कमी होने पर विकल्प"
              : "Exact bags of Urea, DAP, MOP & DAP shortage formula"}
          </Text>
          <View style={styles.actionFooter}>
            <Text style={[styles.actionLink, { color: "#7c3aed" }]}>
              {language === "mr" ? "हिशोब करा" : language === "hi" ? "गणना करें" : "Calculate"} →
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Live Mandi Preview Card */}
      <View style={styles.previewBox}>
        <View style={styles.previewHeader}>
          <View>
            <Text style={styles.previewLabel}>
              {language === "mr" ? "आजचे मुख्य बाजारभाव" : language === "hi" ? "आज के प्रमुख मंडी भाव" : "Today's Mandi Highlight"}
            </Text>
            <Text style={styles.previewMandiName}>
              📍 {defaultMandi.name[language]} ({defaultMandi.district})
            </Text>
          </View>
          <TouchableOpacity
            style={styles.viewAllBtn}
            onPress={() => onNavigateTab("mandi")}
          >
            <Text style={styles.viewAllBtnText}>
              {language === "mr" ? "सर्व मंड्या" : language === "hi" ? "सभी मंडियां" : "All Mandis"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mandiChipsRow}>
          {defaultMandi.commodities.slice(0, 4).map((c) => (
            <View key={c.id} style={styles.miniMandiChip}>
              <Text style={styles.miniCropName}>{c.name[language]}</Text>
              <Text style={styles.miniModalPrice}>₹{c.modalPrice.toLocaleString("en-IN")}</Text>
              <View style={styles.trendRow}>
                <Ionicons
                  name={c.trend === "up" ? "arrow-up" : c.trend === "down" ? "arrow-down" : "remove"}
                  size={12}
                  color={c.trend === "up" ? "#16a34a" : c.trend === "down" ? "#dc2626" : "#64748b"}
                />
                <Text
                  style={[
                    styles.miniTrendText,
                    { color: c.trend === "up" ? "#16a34a" : c.trend === "down" ? "#dc2626" : "#64748b" },
                  ]}
                >
                  {c.trend === "up" ? "+₹50" : c.trend === "down" ? "-₹30" : "0"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Daily AI Advisory with TTS Audio Playback */}
      <View style={styles.tipCard}>
        <View style={styles.tipHeader}>
          <View style={styles.tipTitleRow}>
            <Ionicons name="bulb" size={20} color="#eab308" />
            <Text style={styles.tipTitle}>{dailyTip.title}</Text>
          </View>
          <TouchableOpacity
            style={[styles.audioBtn, isPlayingAudio && styles.audioBtnPlaying]}
            onPress={handleToggleVoice}
          >
            <Ionicons
              name={isPlayingAudio ? "stop-circle" : "volume-high"}
              size={18}
              color={isPlayingAudio ? "#ffffff" : "#16a34a"}
            />
            <Text style={[styles.audioBtnText, isPlayingAudio && styles.audioBtnTextPlaying]}>
              {isPlayingAudio
                ? language === "mr" ? "थांबवा" : language === "hi" ? "बंद करें" : "Stop"
                : language === "mr" ? "ऐका" : language === "hi" ? "सुनें" : "Listen"}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.tipBody}>{dailyTip.tip}</Text>
      </View>

      {/* Smart Agricultural Services Hub */}
      <View style={styles.mahaSectionHeader}>
        <View style={styles.mahaTitleRow}>
          <Ionicons name="sparkles" size={18} color="#22c55e" />
          <Text style={styles.mahaHeading}>
            {language === "mr" ? "स्मार्ट कृषी सेवा केंद्र" : language === "hi" ? "स्मार्ट कृषि सेवाएं" : "Smart Agri Services"}
          </Text>
        </View>
        <Text style={styles.mahaSubHeading}>
          {language === "mr"
            ? "पोक्रा व कृषी विद्यापीठ मान्यताप्राप्त १७ आधुनिक सुविधा"
            : language === "hi"
            ? "पोक्रा एवं कृषि विश्वविद्यालय प्रमाणित 17 सुविधाएं"
            : "17 Verified Services (PoCRA & State Agri Universities)"}
        </Text>
      </View>

      <View style={styles.mahaGrid}>
        {SMART_AGRI_SERVICES.map((serv) => (
          <TouchableOpacity
            key={serv.id}
            style={styles.mahaCard}
            onPress={() => {
              if (serv.id === "warehouses") onNavigateTab("warehouses");
              else if (serv.id === "soilHealth") onNavigateTab("soilHealth");
              else if (serv.id === "cropStages") onNavigateTab("cropStages");
              else if (serv.id === "shetishala") onNavigateTab("shetishala");
              else if (serv.id === "magazines") onNavigateTab("magazines");
              else if (serv.id === "chcMachinery") onNavigateTab("chc");
              else if (serv.id === "loans") onNavigateTab("loans");
              else setActiveMahaModal(serv);
            }}
            activeOpacity={0.85}
          >
            <View style={styles.mahaCardTop}>
              <View style={[styles.mahaIconBox, { backgroundColor: serv.bgColor }]}>
                <Ionicons name={serv.icon} size={20} color={serv.color} />
              </View>
              <View style={[styles.mahaBadge, { borderColor: serv.color }]}>
                <Text style={[styles.mahaBadgeText, { color: serv.color }]}>
                  {serv.badge[language]}
                </Text>
              </View>
            </View>
            <Text style={styles.mahaCardTitle}>{serv.title[language]}</Text>
            <Text style={styles.mahaCardDesc} numberOfLines={2}>
              {serv.desc[language]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Smart Agri Service Modal Details */}
      <Modal
        visible={!!activeMahaModal}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveMahaModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {activeMahaModal && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderTitleRow}>
                    <View style={[styles.mahaIconBox, { backgroundColor: activeMahaModal.bgColor }]}>
                      <Ionicons name={activeMahaModal.icon} size={22} color={activeMahaModal.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>
                        {activeMahaModal.title[language]}
                      </Text>
                      <Text style={styles.modalSubTitle}>
                        {activeMahaModal.badge[language]} • KhetiSaathi Verified
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <TouchableOpacity
                      style={styles.modalListenBtn}
                      onPress={() => {
                        if (isPlayingAudio) {
                          Speech.stop();
                          setIsPlayingAudio(false);
                        } else {
                          setIsPlayingAudio(true);
                          const textToSpeak = `${activeMahaModal.title[language]}. ${activeMahaModal.details[language].heading}. ${activeMahaModal.details[language].body}`;
                          const speechLang = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
                          Speech.speak(textToSpeak, {
                            language: speechLang,
                            rate: 0.9,
                            onDone: () => setIsPlayingAudio(false),
                            onError: () => setIsPlayingAudio(false),
                          });
                        }
                      }}
                    >
                      <Ionicons
                        name={isPlayingAudio ? "stop-circle" : "volume-high"}
                        size={18}
                        color="#22c55e"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalCloseBtn}
                      onPress={() => setActiveMahaModal(null)}
                    >
                      <Ionicons name="close" size={20} color="#cbd5e1" />
                    </TouchableOpacity>
                  </View>
                </View>

                <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                  <Text style={styles.modalHeadingText}>
                    {activeMahaModal.details[language].heading}
                  </Text>
                  <Text style={styles.modalBodyText}>
                    {activeMahaModal.details[language].body}
                  </Text>

                  <View style={styles.modalBulletsContainer}>
                    {activeMahaModal.details[language].bullets.map((b, idx) => (
                      <View key={idx} style={styles.modalBulletItem}>
                        <Ionicons name="checkmark-circle" size={16} color="#22c55e" style={{ marginTop: 2 }} />
                        <Text style={styles.modalBulletText}>{b}</Text>
                      </View>
                    ))}
                  </View>

                  {activeMahaModal.details[language].helpline && (
                    <View style={styles.modalHelplineBox}>
                      <Ionicons name="call" size={16} color="#06b6d4" />
                      <Text style={styles.modalHelplineText}>
                        {activeMahaModal.details[language].helpline}
                      </Text>
                    </View>
                  )}
                </ScrollView>

                <TouchableOpacity
                  style={styles.modalActionBtn}
                  onPress={() => setActiveMahaModal(null)}
                >
                  <Text style={styles.modalActionBtnText}>
                    {language === "mr" ? "समजले (Close)" : language === "hi" ? "समझ गए (Close)" : "Understood"}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── ADD NEW CROP MODAL ── */}
      <Modal
        visible={showAddCropModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddCropModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.addCropModalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={styles.cropsIconBadge}>
                  <Ionicons name="leaf" size={18} color="#22c55e" />
                </View>
                <Text style={styles.modalTitle}>
                  {language === "mr" ? "नवीन पीक जोडा" : language === "hi" ? "नई फसल जोड़ें" : "Add New Crop"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowAddCropModal(false)}>
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Select Crop */}
            <Text style={styles.modalLabel}>
              {language === "mr" ? "१. पीक निवडा (Select Crop):" : language === "hi" ? "1. फसल चुनें:" : "1. Choose Crop:"}
            </Text>
            <View style={styles.presetCropGrid}>
              {PRESET_CROPS.map((pc, idx) => {
                const isSelected = selectedCropIndex === idx;
                return (
                  <TouchableOpacity
                    key={pc.id}
                    style={[styles.presetCropBtn, isSelected && styles.presetCropBtnSelected]}
                    onPress={() => setSelectedCropIndex(idx)}
                    activeOpacity={0.8}
                  >
                    <Text style={{ fontSize: 18 }}>{pc.icon}</Text>
                    <Text style={[styles.presetCropBtnText, isSelected && styles.presetCropBtnTextSelected]}>
                      {pc.name[language]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Select Area */}
            <Text style={styles.modalLabel}>
              {language === "mr" ? "२. क्षेत्र (एकर):" : language === "hi" ? "2. खेत का आकार (एकड़):" : "2. Farm Area (Acres):"}
            </Text>
            <View style={styles.chipsRow}>
              {[1, 2, 3, 5, 8, 10].map((ac) => {
                const isSelected = selectedAcres === ac;
                return (
                  <TouchableOpacity
                    key={ac}
                    style={[styles.chipBtn, isSelected && styles.chipBtnSelected]}
                    onPress={() => setSelectedAcres(ac)}
                  >
                    <Text style={[styles.chipBtnText, isSelected && styles.chipBtnTextSelected]}>
                      {ac} {language === "mr" ? "एकर" : "Acre"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Sowing Period */}
            <Text style={styles.modalLabel}>
              {language === "mr" ? "३. पेरणी कधी झाली (दिवस):" : language === "hi" ? "3. बुवाई का समय (दिन):" : "3. Days After Sowing (DAS):"}
            </Text>
            <View style={styles.chipsRow}>
              {[15, 30, 45, 60, 90].map((d) => {
                const isSelected = selectedDas === d;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chipBtn, isSelected && styles.chipBtnSelected]}
                    onPress={() => setSelectedDas(d)}
                  >
                    <Text style={[styles.chipBtnText, isSelected && styles.chipBtnTextSelected]}>
                      {d} {language === "mr" ? "दिवस" : "DAS"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Action Buttons */}
            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowAddCropModal(false)}
              >
                <Text style={styles.cancelBtnText}>
                  {language === "mr" ? "रद्द करा" : language === "hi" ? "रद्द" : "Cancel"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveCropBtn}
                onPress={handleSaveNewCrop}
              >
                <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
                <Text style={styles.saveCropBtnText}>
                  {language === "mr" ? "पीक जतन करा" : language === "hi" ? "फसल सहेजें" : "Save Crop"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Schemes Callout Banner */}
      <TouchableOpacity
        style={styles.schemesCallout}
        onPress={() => onNavigateTab("calculator")}
        activeOpacity={0.88}
      >
        <View style={styles.schemesBadge}>
          <Ionicons name="card" size={20} color="#ffffff" />
        </View>
        <View style={styles.schemesCol}>
          <Text style={styles.schemesHeading}>
            {language === "mr"
              ? "डॉ. पंजाबराव देशमुख ०% व्याज पीक कर्ज"
              : language === "hi"
              ? "0% ब्याज दर किसान क्रेडिट कार्ड (KCC)"
              : "0% Interest KCC Crop Loans (Up to ₹3 Lakh)"}
          </Text>
          <Text style={styles.schemesSub}>
            {language === "mr"
              ? "नमो शेतकरी योजना व पीएम-किसान सोबत ₹१२,००० वार्षिक अनुदान. अधिकृत पोर्टलवरून थेट अर्ज करा."
              : language === "hi"
              ? "नमो शेतकरी एवं पीएम-किसान द्वारा ₹12,000 वार्षिक सहायता। सीधे आधिकारिक पोर्टल से आवेदन करें।"
              : "Avail ₹12,000/yr under PM-Kisan & Namo Shetkari schemes. Check eligibility & apply."}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#059669" />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#06130d",
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 90,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingTop: Platform.OS === "android" ? 8 : 0,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  appName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  appSub: {
    fontSize: 11,
    color: "#94a3b8",
  },
  langSelector: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  langBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  langBtnActive: {
    backgroundColor: "#16a34a",
  },
  langBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
  },
  langBtnTextActive: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  heroCard: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    marginBottom: 16,
  },
  heroTextCol: {
    gap: 6,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#4ade80",
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#ffffff",
    lineHeight: 26,
  },
  heroSub: {
    fontSize: 13,
    color: "#a7f3d0",
  },
  crisisBanner: {
    flexDirection: "row",
    backgroundColor: "rgba(220, 38, 38, 0.12)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(220, 38, 38, 0.35)",
    marginBottom: 18,
    alignItems: "center",
    gap: 12,
  },
  crisisIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(220, 38, 38, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  crisisTextBox: {
    flex: 1,
  },
  crisisBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  crisisTag: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#f87171",
    letterSpacing: 0.5,
  },
  crisisArrowText: {
    fontSize: 11,
    color: "#fca5a5",
    fontWeight: "600",
  },
  crisisTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 3,
  },
  crisisSummary: {
    fontSize: 12,
    color: "#fecaca",
    lineHeight: 16,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f1f5f9",
    marginBottom: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderRadius: 16,
    padding: 14,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  actionCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  livePulse: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22c55e",
  },
  liveText: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#22c55e",
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 4,
  },
  actionDesc: {
    fontSize: 11,
    color: "#94a3b8",
    lineHeight: 15,
    minHeight: 45,
  },
  actionFooter: {
    marginTop: 8,
  },
  actionLink: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#22c55e",
  },
  previewBox: {
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginBottom: 20,
  },
  previewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  previewLabel: {
    fontSize: 11,
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  previewMandiName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#ffffff",
    marginTop: 2,
  },
  viewAllBtn: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  viewAllBtnText: {
    fontSize: 12,
    color: "#4ade80",
    fontWeight: "600",
  },
  mandiChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  miniMandiChip: {
    width: "48%",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  miniCropName: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 2,
  },
  miniModalPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  miniTrendText: {
    fontSize: 11,
    fontWeight: "600",
  },
  tipCard: {
    backgroundColor: "rgba(30, 41, 59, 0.7)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.2)",
    marginBottom: 20,
  },
  tipHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  tipTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#fde047",
    flex: 1,
  },
  audioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  audioBtnPlaying: {
    backgroundColor: "#dc2626",
    borderColor: "#dc2626",
  },
  audioBtnText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#4ade80",
  },
  audioBtnTextPlaying: {
    color: "#ffffff",
  },
  tipBody: {
    fontSize: 13,
    color: "#e2e8f0",
    lineHeight: 19,
  },
  schemesCallout: {
    flexDirection: "row",
    backgroundColor: "rgba(6, 78, 59, 0.5)",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  schemesBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#059669",
    justifyContent: "center",
    alignItems: "center",
  },
  schemesCol: {
    flex: 1,
  },
  schemesHeading: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 2,
  },
  schemesSub: {
    fontSize: 11,
    color: "#a7f3d0",
    lineHeight: 15,
  },
  mahaSectionHeader: {
    marginTop: 20,
    marginBottom: 12,
  },
  mahaTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mahaHeading: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ffffff",
  },
  mahaSubHeading: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  mahaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 20,
  },
  mahaCard: {
    width: "48%",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  mahaCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  mahaIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  mahaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  mahaBadgeText: {
    fontSize: 9,
    fontWeight: "bold",
  },
  mahaCardTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#f8fafc",
    marginBottom: 4,
  },
  mahaCardDesc: {
    fontSize: 11,
    color: "#94a3b8",
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0d1f17",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "80%",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.25)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  modalHeaderTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#ffffff",
  },
  modalSubTitle: {
    fontSize: 11,
    color: "#4ade80",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  modalBody: {
    marginBottom: 16,
  },
  modalHeadingText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f1f5f9",
    marginBottom: 8,
  },
  modalBodyText: {
    fontSize: 12,
    color: "#cbd5e1",
    lineHeight: 18,
    marginBottom: 12,
  },
  modalBulletsContainer: {
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    marginBottom: 14,
  },
  modalBulletItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  modalBulletText: {
    fontSize: 12,
    color: "#e2e8f0",
    flex: 1,
    lineHeight: 17,
  },
  modalHelplineBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(6, 182, 212, 0.1)",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.25)",
  },
  modalHelplineText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#67e8f9",
  },
  modalActionBtn: {
    backgroundColor: "#16a34a",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 4,
  },
  modalActionBtnText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#ffffff",
  },
  heroPillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  liveSyncBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  liveSyncBadgeText: {
    color: "#4ade80",
    fontSize: 10,
    fontWeight: "bold",
  },
  farmActionCard: {
    backgroundColor: "#0a1f14",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    elevation: 4,
  },
  urgentBorder: {
    borderColor: "#ef4444",
  },
  mediumBorder: {
    borderColor: "#f59e0b",
  },
  lowBorder: {
    borderColor: "#22c55e",
  },
  farmActionHeader: {
    marginBottom: 8,
  },
  farmActionBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  urgencyPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  urgentPill: {
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderWidth: 1,
    borderColor: "#ef4444",
  },
  mediumPill: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderWidth: 1,
    borderColor: "#f59e0b",
  },
  lowPill: {
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  urgencyPillText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "bold",
  },
  actionVoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  actionVoiceBtnActive: {
    backgroundColor: "#16a34a",
  },
  actionVoiceBtnText: {
    color: "#22c55e",
    fontSize: 11,
    fontWeight: "bold",
  },
  actionVoiceBtnTextActive: {
    color: "#ffffff",
  },
  farmActionTitle: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 6,
  },
  farmActionMessage: {
    color: "#e2e8f0",
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "500",
  },
  farmActionReasonBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  farmActionReasonText: {
    flex: 1,
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
  },
  actionFeedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  feedbackPrompt: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  feedbackButtonsGroup: {
    flexDirection: "row",
    gap: 8,
  },
  feedbackChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "#0f2d1e",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  feedbackChipActive: {
    backgroundColor: "#16a34a",
    borderColor: "#22c55e",
  },
  feedbackChipInactive: {
    backgroundColor: "#7f1d1d",
    borderColor: "#ef4444",
  },
  feedbackChipText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "bold",
  },
  hotlineStrip: {
    backgroundColor: "rgba(10, 24, 18, 0.9)",
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  hotlineHeading: {
    color: "#86efac",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
  },
  hotlineScroll: {
    gap: 8,
  },
  hotlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#16a34a",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  hotlineBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
  },
  modalListenBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  // Crops Card Styles
  cropsCard: {
    backgroundColor: "rgba(10, 24, 18, 0.85)",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.25)",
  },
  cropsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cropsHeaderTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cropsIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  cropsTitle: {
    color: "#f0fdf4",
    fontSize: 14,
    fontWeight: "bold",
  },
  cropsSubtitle: {
    color: "#86efac",
    fontSize: 10,
    fontWeight: "600",
  },
  addCropBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#16a34a",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addCropBtnText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "bold",
  },
  cropsScroll: {
    gap: 10,
  },
  cropCardItem: {
    width: 190,
    backgroundColor: "#0d281a",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
    gap: 8,
  },
  cropCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cropEmoji: {
    fontSize: 24,
  },
  cropInfoCol: {
    flex: 1,
  },
  cropItemName: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },
  cropItemVariety: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "600",
  },
  cropStageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cropStageBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.18)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  cropStageBadgeText: {
    color: "#86efac",
    fontSize: 9,
    fontWeight: "bold",
  },
  cropDasText: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "bold",
  },
  cropProgressTrack: {
    height: 4,
    backgroundColor: "#1e3a2b",
    borderRadius: 2,
    overflow: "hidden",
  },
  cropProgressFill: {
    height: "100%",
    backgroundColor: "#22c55e",
    borderRadius: 2,
  },

  // Add Crop Modal Styles
  addCropModalContent: {
    backgroundColor: "#0f2318",
    borderRadius: 20,
    padding: 18,
    width: "100%",
    maxWidth: 380,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
    gap: 12,
  },
  modalLabel: {
    color: "#86efac",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 4,
  },
  presetCropGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetCropBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#163324",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  presetCropBtnSelected: {
    backgroundColor: "#16a34a",
    borderColor: "#22c55e",
  },
  presetCropBtnText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  presetCropBtnTextSelected: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#163324",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  chipBtnSelected: {
    backgroundColor: "#22c55e",
    borderColor: "#86efac",
  },
  chipBtnText: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "600",
  },
  chipBtnTextSelected: {
    color: "#052e16",
    fontWeight: "bold",
  },
  modalActionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "bold",
  },
  saveCropBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#16a34a",
  },
  saveCropBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
  },
});
