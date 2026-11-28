import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { CROP_STAGES_GUIDES, CropStageGuide } from "../constants/agriServicesData";
import { Language } from "../constants/translations";

interface CropSopScreenProps {
  language: Language;
  onBack: () => void;
}

export default function CropSopScreen({ language, onBack }: CropSopScreenProps) {
  const [selectedCrop, setSelectedCrop] = useState<string>("Cotton");

  const currentGuide =
    CROP_STAGES_GUIDES.find((c) => c.crop === selectedCrop) || CROP_STAGES_GUIDES[0];

  const speakSop = () => {
    try {
      const msg =
        language === "mr"
          ? `${currentGuide.name[language]} सुधारित कार्यपद्धती: एकूण कालावधी ${currentGuide.duration}. प्रत्येक टप्प्यासाठी खत व कीड नियंत्रणाचे वेळापत्रक येथे उपलब्ध आहे.`
          : `Standard Operating Procedure for ${currentGuide.name.en}. Duration: ${currentGuide.duration}. Fertilizer and pest management schedules.`;
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>
            {language === "mr" ? "मागे" : language === "hi" ? "पीछे" : "Back"}
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {language === "mr" ? "पीक टप्पे व कृषी SOPs" : language === "hi" ? "फसल अवस्थाएं एवं SOPs" : "Crop Stages & SOPs"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakSop} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#22c55e" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Crop Selector Tabs */}
        <View style={styles.cropTabRow}>
          {CROP_STAGES_GUIDES.map((g) => (
            <TouchableOpacity
              key={g.crop}
              style={[styles.cropTab, selectedCrop === g.crop && styles.cropTabActive]}
              onPress={() => setSelectedCrop(g.crop)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.cropTabEmoji,
                  selectedCrop === g.crop && styles.cropTabEmojiActive,
                ]}
              >
                {g.crop === "Cotton" ? "🌱" : "🌿"}
              </Text>
              <Text
                style={[
                  styles.cropTabText,
                  selectedCrop === g.crop && styles.cropTabTextActive,
                ]}
              >
                {g.name[language] || g.name.en}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Crop Duration Banner */}
        <View style={styles.durationBanner}>
          <Ionicons name="time-outline" size={18} color="#86efac" />
          <Text style={styles.durationText}>
            {language === "mr" ? "एकूण पीक कालावधी:" : "Crop Cycle:"}{" "}
            <Text style={{ fontWeight: "bold", color: "#ffffff" }}>{currentGuide.duration}</Text>
          </Text>
          <Text style={styles.univBadge}>MPKV / PDKV प्रमाणित</Text>
        </View>

        {/* Stages Timeline */}
        <View style={styles.stageList}>
          {currentGuide.stages.map((stg, index) => (
            <View key={index} style={styles.stageCard}>
              <View style={styles.stageHeader}>
                <View style={styles.stepNumCircle}>
                  <Text style={styles.stepNumText}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stageTitle}>
                    {stg.stageName[language] || stg.stageName.en}
                  </Text>
                  <Text style={styles.dasBadge}>{stg.das}</Text>
                </View>
              </View>

              <Text style={styles.stageDesc}>
                {stg.description[language] || stg.description.en}
              </Text>

              {/* Fertilizer Dosing */}
              <View style={styles.detailBox}>
                <View style={styles.detailTitleRow}>
                  <Ionicons name="leaf-outline" size={15} color="#22c55e" />
                  <Text style={styles.detailTitle}>
                    {language === "mr" ? "खत व फवारणी (Nutrition):" : "Fertilizer Schedule:"}
                  </Text>
                </View>
                <Text style={styles.detailBody}>
                  {stg.fertilizer[language] || stg.fertilizer.en}
                </Text>
              </View>

              {/* Irrigation Schedule */}
              <View style={styles.detailBox}>
                <View style={styles.detailTitleRow}>
                  <Ionicons name="water-outline" size={15} color="#38bdf8" />
                  <Text style={[styles.detailTitle, { color: "#38bdf8" }]}>
                    {language === "mr" ? "पाणी व्यवस्थापन (Irrigation):" : "Irrigation Management:"}
                  </Text>
                </View>
                <Text style={styles.detailBody}>
                  {stg.irrigation[language] || stg.irrigation.en}
                </Text>
              </View>

              {/* Pest & Disease Alert */}
              <View style={[styles.detailBox, styles.pestBox]}>
                <View style={styles.detailTitleRow}>
                  <Ionicons name="bug-outline" size={15} color="#f59e0b" />
                  <Text style={[styles.detailTitle, { color: "#f59e0b" }]}>
                    {language === "mr" ? "कीड व रोग नियंत्रण (IPM):" : "Pest & Disease Advisory:"}
                  </Text>
                </View>
                <Text style={styles.detailBody}>
                  {stg.pestAlert[language] || stg.pestAlert.en}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#06130d" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0a1f14",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1e3a2b",
    paddingTop: Platform.OS === "android" ? 35 : 12,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22c55e",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#22c55e40",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  cropTabRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  cropTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#101f16",
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 8,
  },
  cropTabActive: { backgroundColor: "#14532d", borderColor: "#22c55e" },
  cropTabEmoji: { fontSize: 18 },
  cropTabEmojiActive: {},
  cropTabText: { color: "#94a3b8", fontSize: 13, fontWeight: "600" },
  cropTabTextActive: { color: "#ffffff", fontWeight: "bold" },
  durationBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d2618",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22c55e30",
    marginBottom: 16,
    gap: 8,
  },
  durationText: { color: "#86efac", fontSize: 12, flex: 1 },
  univBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    color: "#86efac",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stageList: { gap: 16 },
  stageCard: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 10,
  },
  stageHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepNumCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { color: "#052e16", fontSize: 14, fontWeight: "bold" },
  stageTitle: { color: "#ffffff", fontSize: 15, fontWeight: "bold" },
  dasBadge: { color: "#22c55e", fontSize: 11, fontWeight: "bold", marginTop: 1 },
  stageDesc: { color: "#cbd5e1", fontSize: 12, lineHeight: 18 },
  detailBox: {
    backgroundColor: "#16281e",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 4,
  },
  pestBox: { borderColor: "rgba(245, 158, 11, 0.3)" },
  detailTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailTitle: { color: "#22c55e", fontSize: 11, fontWeight: "bold" },
  detailBody: { color: "#e2e8f0", fontSize: 12, lineHeight: 17 },
});
