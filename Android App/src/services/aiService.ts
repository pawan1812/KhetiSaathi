import { apiFetch } from "./apiClient";

export interface DiagnosisResult {
  cropName: string;
  conditionName: { mr: string; hi: string; en: string };
  confidence: number;
  severity: "low" | "moderate" | "severe" | "healthy";
  status: "supported" | "uncertain" | "escalate";
  symptoms: { mr: string; hi: string; en: string };
  methods: {
    chemical: { mr: string; hi: string; en: string };
    organic: { mr: string; hi: string; en: string };
    cultural: { mr: string; hi: string; en: string };
    prevention: { mr: string; hi: string; en: string };
  };
  fertilizerAdjustment: { mr: string; hi: string; en: string };
  sources: string;
  kvkHelpline: string;
  isAiGenerated?: boolean;
  offlineFallback?: boolean;
}

/**
 * Verified ICAR educational reference library for offline / sample inspection only.
 * Never ships or exposes any AI model API keys in the Android APK.
 */
export const OFFLINE_LEAF_KNOWLEDGE: Record<string, DiagnosisResult> = {
  soybean_rust: {
    cropName: "Soybean (सोयाबीन)",
    conditionName: {
      mr: "सोयाबीन तांबेरा व पानावरील ठिपके (Reference)",
      hi: "सोयाबीन पत्ती धब्बा व रतुआ रोग (Reference)",
      en: "Soybean Frogeye Leaf Spot & Rust (ICAR Reference)",
    },
    confidence: 0.95,
    severity: "moderate",
    status: "supported",
    symptoms: {
      mr: "पानांवर तांबूस-तपकिरी गोलाकार ठिपके व पिवळसर कडा दिसतात.",
      hi: "पत्तियों पर लाल-भूरे गोलाकार धब्बे और पीलापन दिखाई देता है।",
      en: "Circular reddish-brown lesions with chlorotic margins on foliage.",
    },
    methods: {
      chemical: {
        mr: "रासायनिक फवारणीसाठी स्थानिक कृषी अधिकारी किंवा KVK (1800-180-1551) यांच्या सल्ल्यानेच प्रमाणित बुरशीनाशक वापरा.",
        hi: "रासायनिक छिड़काव की सटीक मात्रा के लिए स्थानीय कृषि अधिकारी या KVK (1800-180-1551) से सलाह लें।",
        en: "Consult your local Agriculture Officer or KVK (1800-180-1551) before applying chemical fungicides.",
      },
      organic: {
        mr: "सुरुवातीच्या टप्प्यात ५% निंबोळी अर्क किंवा ट्रायकोडर्मा जैविक उपाय तपासा.",
        hi: "प्रारंभिक अवस्था में 5% नीम अर्क या ट्राइकोडर्मा जैविक उपाय अपनाएं।",
        en: "Consider early biological prevention such as 5% Neem seed extract or Trichoderma.",
      },
      cultural: {
        mr: "बांधावरील तण काढून टाका व शेतात पाण्याचा निचरा ठेवा.",
        hi: "मेड़ों से खरपतवार हटाएं और जल निकासी की उचित व्यवस्था रखें।",
        en: "Clear border weeds and prevent waterlogging in field furrows.",
      },
      prevention: {
        mr: "पुढील हंगामात रोगप्रतिकारक वाण व बीजप्रक्रिया वापरा.",
        hi: "आगामी सीजन में रोगरोधी किस्मों और बीजोपचार का उपयोग करें।",
        en: "Adopt resistant varieties and seed treatment for upcoming sowing cycles.",
      },
    },
    fertilizerAdjustment: {
      mr: "अतिरिक्त नत्र (युरिया) टाळून संतुलित पालाश द्या.",
      hi: "अतिरिक्त नाइट्रोजन से बचें और संतुलित पोटाश का प्रयोग करें।",
      en: "Avoid excessive nitrogen top-dressing; maintain balanced potash nutrition.",
    },
    sources: "ICAR-IISR Indore & Dr. PDKV Akola Reference Library",
    kvkHelpline: "1800-180-1551",
  },
  cotton_curl: {
    cropName: "Cotton (कापूस)",
    conditionName: {
      mr: "कापूस चुरडा-मुरडा व पांढरी माशी (Reference)",
      hi: "कपास पत्ती मरोड़ विषाणु (Reference)",
      en: "Cotton Leaf Curl & Whitefly Complex (ICAR Reference)",
    },
    confidence: 0.93,
    severity: "severe",
    status: "supported",
    symptoms: {
      mr: "पाने वाटीसारखी वाकतात, शिरा जाड होतात आणि झाडाची वाढ खुंटते.",
      hi: "पत्तियां कटोरी जैसी मुड़ती हैं, नसें मोटी होती हैं और पौधा बौना रह जाता है।",
      en: "Upward/downward leaf cupping, thickened veins, and stunted canopy growth.",
    },
    methods: {
      chemical: {
        mr: "रासायनिक कीटकनाशक व मात्रेसाठी कृषी विज्ञान केंद्र (1800-180-1551) किंवा कृषी अधिकाऱ्यांचा सल्ला घ्या.",
        hi: "रासायनिक दवा और मात्रा के लिए कृषि विज्ञान केंद्र (1800-180-1551) से परामर्श लें।",
        en: "Consult local KVK or Agriculture Officer (1800-180-1551) for approved vector prescriptions.",
      },
      organic: {
        mr: "एकरी पिवळे चिकट सापळे लावा आणि निंबोळी अर्काचा प्रतिबंधात्मक वापर करा.",
        hi: "खेत में पीले चिपचिपे ट्रैप लगाएं और नीम तेल का निवारक उपयोग करें।",
        en: "Install yellow sticky traps and use neem-based botanical deterrents.",
      },
      cultural: {
        mr: "अत्यधिक बाधित झाडे शेतातून काढून नष्ट करा.",
        hi: "अत्यधिक संक्रमित पौधों को खेत से सावधानीपूर्वक हटाकर नष्ट करें।",
        en: "Rogue out severely virus-affected plants to slow whitefly spread.",
      },
      prevention: {
        mr: "रोगप्रतिकारक वाण निवडा व शेताच्या बांधावर तण वाढू देऊ नका.",
        hi: "रोग प्रतिरोधी संकर किस्में चुनें और मेड़ साफ रखें।",
        en: "Choose tolerant hybrids and eliminate alternate weed hosts.",
      },
    },
    fertilizerAdjustment: {
      mr: "माती परीक्षणानुसार संतुलित अन्नद्रव्ये व सूक्ष्म पोषण द्या.",
      hi: "मृदा परीक्षण के अनुसार संतुलित पोषक तत्व प्रदान करें।",
      en: "Follow Soil Health Card micronutrient and potash guidance.",
    },
    sources: "ICAR-CICR Nagpur Reference Library",
    kvkHelpline: "1800-180-1551",
  },
  healthy_leaf: {
    cropName: "Healthy Crop (निरोगी पीक)",
    conditionName: {
      mr: "निरोगी पीक पान (कोणताही रोग नाही)",
      hi: "स्वस्थ फसल पत्ती (रोगमुक्त)",
      en: "Healthy Leaf (No Pathology Detected)",
    },
    confidence: 0.98,
    severity: "healthy",
    status: "supported",
    symptoms: {
      mr: "पानाचा रंग गर्द हिरवा असून कोणतेही डाग किंवा किडीचा प्रादुर्भाव नाही.",
      hi: "पत्ती का रंग गहरा हरा है और कोई धब्बा या कीट लक्षण नहीं है।",
      en: "Uniform chlorophyll greening with healthy veins and no necrotic spots.",
    },
    methods: {
      chemical: {
        mr: "कोणत्याही रासायनिक फवारणीची आवश्यकता नाही.",
        hi: "किसी भी रासायनिक छिड़काव की आवश्यकता नहीं है।",
        en: "No chemical sprays needed. Preserve beneficial field insects.",
      },
      organic: {
        mr: "नियमित सेंद्रिय व जिवाणू संवर्धक व्यवस्थापन सुरू ठेवा.",
        hi: "नियमित जैविक एवं जीवाणु खाद प्रबंधन जारी रखें।",
        en: "Continue organic soil-health and bio-fertilizer management.",
      },
      cultural: {
        mr: "पिकात वापसा स्थिती ठेवून दर ५ दिवसांनी पाहणी करा.",
        hi: "नियमित सिंचाई और प्रत्येक 5 दिन में खेत निरीक्षण जारी रखें।",
        en: "Maintain calibrated irrigation and scout fields every 5 days.",
      },
      prevention: {
        mr: "हवामानानुसार पुढील सिंचन व अन्नद्रव्य नियोजन करा.",
        hi: "मौसम पूर्वानुमान के अनुसार आगामी सिंचाई व पोषण की योजना बनाएं।",
        en: "Follow weather alerts before scheduling field operations.",
      },
    },
    fertilizerAdjustment: {
      mr: "वाढीच्या टप्प्यानुसार संतुलित पोषण सुरू ठेवा.",
      hi: "फसल अवस्था के अनुसार संतुलित पोषण जारी रखें।",
      en: "Maintain crop-stage fertilizer plan per Soil Health Card.",
    },
    sources: "ICAR Reference Benchmark",
    kvkHelpline: "1800-180-1551",
  },
};

/**
 * Diagnose crop leaf via Next.js backend (/api/ai/diagnose).
 * Zero API keys are bundled in the Android APK.
 */
export async function diagnoseCropLeaf(
  imageBase64: string | null,
  sampleKey?: string,
  language: string = "mr"
): Promise<DiagnosisResult> {
  if (imageBase64 && imageBase64.length > 50) {
    const cleanPayload = imageBase64.startsWith("data:")
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;

    const res = await apiFetch<any>("/api/ai/diagnose", {
      method: "POST",
      body: JSON.stringify({
        image: cleanPayload,
        language,
      }),
      timeoutMs: 18000,
    });

    if (res.ok && res.data) {
      const d = res.data.diagnosis || res.data;
      if (d?.cropName && d?.conditionName && d?.methods) {
        return {
          ...d,
          isAiGenerated: true,
        };
      }
    }

    return {
      cropName: language === "mr" ? "तात्पुरती पडताळणी अपूर्ण" : "Verification Required",
      conditionName: {
        mr: "सर्व्हरद्वारे फोटो तपासता आला नाही",
        hi: "सर्वर से फोटो की जांच नहीं हो सकी",
        en: "Unable to Verify Uploaded Image",
      },
      confidence: 0.2,
      severity: "low",
      status: "escalate",
      symptoms: {
        mr: "नेटवर्क अडचणीमुळे किंवा फोटो अस्पष्ट असल्यामुळे निदान पूर्ण झाले नाही. कृपया स्पष्ट फोटो पुन्हा स्कॅन करा किंवा KVK तज्ज्ञांना विचारा.",
        hi: "नेटवर्क समस्या या अस्पष्ट फोटो के कारण जांच पूरी नहीं हो सकी। कृपया साफ फोटो अपलोड करें या KVK से पूछें।",
        en: "Diagnosis could not be completed over the backend API. Please check connectivity, take a well-lit close-up photo, or consult KVK.",
      },
      methods: {
        chemical: {
          mr: "निश्चित निदानाशिवाय कोणतेही रासायनिक कीटकनाशक वापरू नका.",
          hi: "पुष्ट पहचान के बिना किसी रासायनिक दवा का छिड़काव न करें।",
          en: "Never spray chemical pesticides without verified diagnosis.",
        },
        organic: {
          mr: "पानांचे निरीक्षण करून स्थानिक कृषी सहाय्यकांचा सल्ला घ्या.",
          hi: "पत्तियों की जांच कर स्थानीय कृषि अधिकारी से परामर्श लें।",
          en: "Inspect affected plants and seek local agricultural officer verification.",
        },
        cultural: {
          mr: "बाधित पाने व शेताचा निचरा तपासा.",
          hi: "संक्रमित पत्तियों व जल निकासी की जांच करें।",
          en: "Monitor spread across neighboring rows.",
        },
        prevention: {
          mr: "पुन्हा चांगल्या उजेडात फोटो काढा.",
          hi: "अच्छी रोशनी में दोबारा साफ फोटो लें।",
          en: "Retry upload when internet connection is stable.",
        },
      },
      fertilizerAdjustment: {
        mr: "सध्या खताचे प्रमाण बदलू नका.",
        hi: "वर्तमान उर्वरक मात्रा में कोई बदलाव न करें।",
        en: "Hold fertilizer changes until verified.",
      },
      sources: "KhetiSaathi Backend AI Diagnostic Gateway",
      kvkHelpline: "1800-180-1551",
      offlineFallback: true,
    };
  }

  const key = sampleKey && OFFLINE_LEAF_KNOWLEDGE[sampleKey] ? sampleKey : "soybean_rust";
  return OFFLINE_LEAF_KNOWLEDGE[key];
}

/**
 * Chat with AI Crop Doctor via Next.js backend (/api/ai/chat).
 */
export async function askCropDoctorBackend(
  messages: { role: "user" | "assistant"; content: string }[],
  farmerContext: {
    name?: string;
    crops?: string[];
    district?: string;
    acres?: number;
    language: "mr" | "hi" | "en";
  }
): Promise<{ reply: string; offlineFallback?: boolean }> {
  const res = await apiFetch<{ reply?: string; message?: string }>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({
      messages,
      farmerContext,
    }),
    timeoutMs: 15000,
  });

  if (res.ok && (res.data?.reply || res.data?.message)) {
    return { reply: (res.data.reply || res.data.message) as string };
  }

  const lang = farmerContext.language;
  return {
    offlineFallback: true,
    reply:
      lang === "mr"
        ? "नेटवर्क संपर्क उपलब्ध नसल्यामुळे AI डॉक्टरशी संवाद होऊ शकला नाही. कृपया इंटरनेट तपासा किंवा जवळच्या KVK हेल्पलाइन (1800-180-1551) वर संपर्क साधा."
        : lang === "hi"
        ? "इंटरनेट उपलब्ध न होने के कारण AI डॉक्टर से संपर्क नहीं हो सका। कृपया नेटवर्क जांचें या KVK हेल्पलाइन (1800-180-1551) पर कॉल करें।"
        : "Unable to reach KhetiSaathi AI backend right now. Please check your internet connection or call KVK Helpline (1800-180-1551).",
  };
}
