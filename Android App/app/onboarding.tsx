import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, Globe, Volume2 } from "lucide-react-native";
import * as Speech from "expo-speech";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import {
  FarmLandscapeIllustration,
  LeafScannerIllustration,
  EmptyFieldIllustration,
} from "../src/components/illustrations/AgriIllustrations";
import { Language } from "../src/constants/translations";

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setOnboardingCompleted = useAppStore((s) => s.setOnboardingCompleted);
  const user = useAppStore((s) => s.user);
  const [step, setStep] = useState(0);
  const topPad = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12);

  const slides = [
    {
      illustration: <FarmLandscapeIllustration width={240} height={155} />,
      title: {
        mr: "आपल्या शेतीचा स्मार्ट डिजिटल साथी",
        hi: "आपकी खेती का स्मार्ट डिजिटल साथी",
        en: "Precision AI Farming Companion",
      },
      desc: {
        mr: "हवामान, २४ तासांचे बाजारभाव, सरकारी योजना आणि दररोजचा शेती सल्ला मराठी, हिंदी व इंग्रजीमध्ये मिळवा.",
        hi: "मौसम पूर्वानुमान, ताजा मंडी भाव, सरकारी योजनाएं और दैनिक कृषि सलाह अपनी भाषा में पाएं।",
        en: "Hyper-local Open-Meteo weather, live APMC mandi prices, DBT schemes, and daily proactive farm guidance.",
      },
    },
    {
      illustration: <LeafScannerIllustration width={240} height={155} />,
      title: {
        mr: "पानावरील रोग ओळख व AI डॉक्टर",
        hi: "पत्ती रोग पहचान व AI डॉक्टर",
        en: "Crop Leaf Diagnosis & Crop Doctor",
      },
      desc: {
        mr: "पिकाच्या पानाचा फोटो काढा आणि जैविक, मशागत व सुरक्षित उपाय जाणून घ्या. अचूक खत मात्रा KVK कडून तपासा.",
        hi: "फसल की पत्ती की फोटो खींचें और तुरंत जैविक व कृषि प्रबंधन उपाय जानें।",
        en: "Scan crop leaves using your camera and consult the multilingual AI Crop Doctor backed by ICAR advisories.",
      },
    },
    {
      illustration: <EmptyFieldIllustration width={240} height={155} />,
      title: {
        mr: "ऑफलाइन ग्रामीण भागातही कार्यक्षम",
        hi: "बिना इंटरनेट के ग्रामीण क्षेत्रों में भी उपयोगी",
        en: "Built for Rural Offline Resilience",
      },
      desc: {
        mr: "बाजारभाव, योजना आणि आपले पीक वेळापत्रक फोनमध्ये जतन राहते. नेटवर्क येताच आपोआप अपडेट होते.",
        hi: "मंडी भाव, योजनाएं और फसल जानकारी फोन में सुरक्षित रहती है और नेटवर्क आने पर अपडेट होती है।",
        en: "Mandi rates, government schemes, soil cards, and crop plans stay cached locally with automatic reconnect sync.",
      },
    },
  ];

  const activeSlide = slides[step];

  const handleSpeak = () => {
    const text = `${activeSlide.title[language]}. ${activeSlide.desc[language]}`;
    Speech.stop();
    Speech.speak(text, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.92,
    });
  };

  const finishOnboarding = () => {
    Speech.stop();
    setOnboardingCompleted(true);
    router.replace(user ? "/(tabs)" : "/auth");
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.background,
          paddingTop: topPad,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={styles.topBar}>
        <View style={styles.langRow}>
          <Globe size={15} color={palette.primary} />
          {(["mr", "hi", "en"] as Language[]).map((lang) => (
            <TouchableOpacity
              key={lang}
              onPress={() => setLanguage(lang)}
              style={[
                styles.langChip,
                {
                  backgroundColor: language === lang ? palette.primary : palette.surface,
                  borderColor: language === lang ? palette.primary : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  {
                    color: language === lang ? "#FFFFFF" : palette.textSecondary,
                    fontFamily: font("bold"),
                  },
                ]}
              >
                {lang === "mr" ? "मराठी" : lang === "hi" ? "हिंदी" : "EN"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={handleSpeak}
          style={[styles.voiceBtn, { backgroundColor: palette.surfaceElevated }]}
        >
          <Volume2 size={18} color={palette.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.centerBody}>
        <PremiumCard padding={24} style={styles.slideCard}>
          <View style={styles.illusWrap}>{activeSlide.illustration}</View>
          <Text style={[styles.slideTitle, { color: palette.text, fontFamily: font("extraBold") }]}>
            {activeSlide.title[language]}
          </Text>
          <Text style={[styles.slideDesc, { color: palette.textSecondary, fontFamily: font("regular") }]}>
            {activeSlide.desc[language]}
          </Text>
        </PremiumCard>

        <View style={styles.dotsRow}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  width: i === step ? 24 : 8,
                  backgroundColor: i === step ? palette.primary : palette.sand,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        {step < slides.length - 1 ? (
          <View style={styles.btnRow}>
            <TouchableOpacity onPress={finishOnboarding} style={styles.skipBtn}>
              <Text style={[styles.skipText, { color: palette.textSecondary, fontFamily: font("bold") }]}>
                {language === "mr" ? "पुढे जा" : language === "hi" ? "छोड़ें" : "Skip"}
              </Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                title={language === "mr" ? "पुढील माहिती" : language === "hi" ? "आगे बढ़ें" : "Next"}
                onPress={() => setStep(step + 1)}
                icon={<ArrowRight size={17} color="#FFFFFF" />}
              />
            </View>
          </View>
        ) : (
          <PrimaryButton
            title={
              language === "mr"
                ? "शेतीसाथी सुरू करा"
                : language === "hi"
                ? "खेतीसाथी शुरू करें"
                : "Get Started with KhetiSaathi"
            }
            onPress={finishOnboarding}
            fullWidth
            icon={<ArrowRight size={18} color="#FFFFFF" />}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingVertical: 18 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
  },
  langRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  langChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  langText: { fontSize: 12 },
  voiceBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  centerBody: { flex: 1, justifyContent: "center", gap: 18 },
  slideCard: { alignItems: "center", gap: 14 },
  illusWrap: { marginBottom: 4 },
  slideTitle: { fontSize: 22, textAlign: "center", lineHeight: 29 },
  slideDesc: { fontSize: 14, textAlign: "center", lineHeight: 21 },
  dotsRow: { flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  footer: { paddingBottom: 14 },
  btnRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  skipBtn: { paddingHorizontal: 14, paddingVertical: 12 },
  skipText: { fontSize: 14 },
});
