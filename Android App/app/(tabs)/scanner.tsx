import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Camera,
  Image as ImageIcon,
  Volume2,
  VolumeX,
  AlertTriangle,
  Phone,
  ShieldAlert,
  Sparkles,
} from "lucide-react-native";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";
import { PremiumCard } from "../../src/components/ui/PremiumCard";
import { PrimaryButton } from "../../src/components/ui/PrimaryButton";
import { StatusPill } from "../../src/components/ui/StatusPill";
import { LeafScannerIllustration } from "../../src/components/illustrations/AgriIllustrations";
import {
  diagnoseCropLeaf,
  DiagnosisResult,
  OFFLINE_LEAF_KNOWLEDGE,
} from "../../src/services/aiService";

export default function ScannerTabScreen() {
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSample, setSelectedSample] = useState("soybean_rust");
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult>(OFFLINE_LEAF_KNOWLEDGE.soybean_rust);
  const [activeTab, setActiveTab] = useState<"organic" | "cultural" | "prevention" | "chemical">("organic");
  const [speaking, setSpeaking] = useState(false);

  const runDiagnosis = async (base64: string | null, sampleKey?: string) => {
    setLoading(true);
    const result = await diagnoseCropLeaf(base64, sampleKey || selectedSample, language);
    setDiagnosis(result);
    setLoading(false);
  };

  const handleCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") return;
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
      await runDiagnosis(res.assets[0].base64 || null);
    }
  };

  const handleGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
      await runDiagnosis(res.assets[0].base64 || null);
    }
  };

  const toggleSpeak = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const text = `${diagnosis.conditionName[language]}. ${diagnosis.symptoms[language]}. ${diagnosis.methods[activeTab][language]}`;
    Speech.speak(text, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.9,
      onDone: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const topPad = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 28 : 16) + 10;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={[styles.scroll, { paddingTop: topPad, paddingBottom: 28 + Math.max(insets.bottom, 8) }]}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
            {language === "mr" ? "AI पीक रोग स्कॅनर" : language === "hi" ? "AI फसल रोग स्कैनर" : "AI Leaf Disease Scanner"}
          </Text>
          <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
            {language === "mr"
              ? "पानाचा फोटो काढा आणि सुरक्षित उपाय तपासा"
              : "Powered securely via Next.js AI Pathology Gateway"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={toggleSpeak}
          style={[styles.speakBtn, { backgroundColor: palette.surfaceElevated }]}
        >
          {speaking ? <VolumeX size={18} color={palette.primary} /> : <Volume2 size={18} color={palette.primary} />}
        </TouchableOpacity>
      </View>

      {/* Capture Card */}
      <PremiumCard padding={16} style={{ gap: 14, alignItems: "center" }}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
        ) : (
          <LeafScannerIllustration width={220} height={140} />
        )}

        <View style={styles.btnRow}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title={language === "mr" ? "कॅमेरा फोटो" : "Camera"}
              onPress={handleCamera}
              icon={<Camera size={17} color="#FFFFFF" />}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title={language === "mr" ? "गॅलरी निवडा" : "Gallery"}
              onPress={handleGallery}
              variant="outline"
              icon={<ImageIcon size={17} color={palette.primary} />}
            />
          </View>
        </View>
      </PremiumCard>

      {/* Diagnostic Output */}
      {loading ? (
        <PremiumCard padding={24} style={{ alignItems: "center", gap: 10 }}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={{ color: palette.textSecondary, fontFamily: font("medium") }}>
            {language === "mr" ? "पानाची तपासणी सुरू आहे..." : "Analyzing leaf via AI gateway..."}
          </Text>
        </PremiumCard>
      ) : (
        <PremiumCard padding={18} style={{ gap: 12 }}>
          <View style={styles.resultTop}>
            <StatusPill
              label={diagnosis.isAiGenerated ? "AI Generated Diagnosis (Verify with KVK)" : "ICAR Educational Reference"}
              tone={diagnosis.isAiGenerated ? "warning" : "olive"}
              icon={<Sparkles size={12} color={diagnosis.isAiGenerated ? palette.warning : palette.primary} />}
            />
            <StatusPill
              label={`${Math.round(diagnosis.confidence * 100)}% Conf.`}
              tone={diagnosis.severity === "healthy" ? "success" : diagnosis.severity === "severe" ? "error" : "warning"}
            />
          </View>

          <Text style={[styles.cropTitle, { color: palette.textMuted, fontFamily: font("bold") }]}>
            {diagnosis.cropName}
          </Text>
          <Text style={[styles.condTitle, { color: palette.text, fontFamily: font("extraBold") }]}>
            {diagnosis.conditionName[language] || diagnosis.conditionName.en}
          </Text>

          <View style={[styles.symptomBox, { backgroundColor: palette.surfaceMuted }]}>
            <Text style={[styles.symLabel, { color: palette.textSecondary, fontFamily: font("bold") }]}>
              {language === "mr" ? "दिसणारी लक्षणे:" : "Observed Symptoms:"}
            </Text>
            <Text style={{ fontSize: 13, color: palette.text, lineHeight: 19, fontFamily: font("regular") }}>
              {diagnosis.symptoms[language] || diagnosis.symptoms.en}
            </Text>
          </View>

          {/* Remedy Tabs */}
          <View style={styles.tabRow}>
            {(["organic", "cultural", "prevention", "chemical"] as const).map((tKey) => (
              <TouchableOpacity
                key={tKey}
                onPress={() => setActiveTab(tKey)}
                style={[
                  styles.remedyTab,
                  {
                    backgroundColor: activeTab === tKey ? palette.primary : palette.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    color: activeTab === tKey ? "#FFFFFF" : palette.textSecondary,
                    fontFamily: font("bold"),
                  }}
                >
                  {tKey.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.remedyBody, { backgroundColor: palette.surfaceElevated }]}>
            <Text style={{ fontSize: 13, color: palette.text, lineHeight: 20, fontFamily: font("medium") }}>
              {diagnosis.methods[activeTab][language] || diagnosis.methods[activeTab].en}
            </Text>
          </View>

          {/* Safety Warning */}
          <View style={[styles.safetyBox, { backgroundColor: palette.warningBg, borderColor: palette.warning }]}>
            <ShieldAlert size={16} color={palette.warning} />
            <Text style={{ flex: 1, fontSize: 11, color: palette.text, lineHeight: 16 }}>
              {language === "mr"
                ? "महत्त्वाची सूचना: रासायनिक फवारणीचे प्रमाण ठरवण्यापूर्वी स्थानिक कृषी अधिकारी किंवा KVK (1800-180-1551) यांचा सल्ला नक्की घ्या."
                : "Safety Notice: Image scan is advisory only. Always verify chemical pesticide prescriptions with your local KVK or Agriculture Officer."}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => Linking.openURL(`tel:${diagnosis.kvkHelpline}`)}
            style={[styles.kvkBtn, { backgroundColor: palette.primary }]}
          >
            <Phone size={15} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>
              Call KVK Helpline ({diagnosis.kvkHelpline})
            </Text>
          </TouchableOpacity>
        </PremiumCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 28, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22 },
  sub: { fontSize: 12, marginTop: 2 },
  speakBtn: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  previewImg: { width: "100%", height: 180, borderRadius: 16 },
  btnRow: { flexDirection: "row", width: "100%", gap: 10 },
  samplesRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  sampleChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  resultTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 },
  cropTitle: { fontSize: 12, letterSpacing: 0.4 },
  condTitle: { fontSize: 18, lineHeight: 24 },
  symptomBox: { padding: 12, borderRadius: 14, gap: 4 },
  symLabel: { fontSize: 11 },
  tabRow: { flexDirection: "row", gap: 6 },
  remedyTab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center" },
  remedyBody: { padding: 14, borderRadius: 14 },
  safetyBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  kvkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
});
