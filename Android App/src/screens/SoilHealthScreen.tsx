import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { DEMO_SOIL_CARD } from "../constants/agriServicesData";
import { Language } from "../constants/translations";

interface SoilHealthScreenProps {
  language: Language;
  onBack: () => void;
}

export default function SoilHealthScreen({ language, onBack }: SoilHealthScreenProps) {
  const speakReport = () => {
    try {
      const msg =
        language === "mr"
          ? "आपली मृदा आरोग्य पत्रिका: मातीचा सामू ८.१ असून जमीन चोपण आहे. सेंद्रिय कर्ब ०.४२ टक्के कमी आहे. एकरी ५०० किलो जिप्सम आणि १० किलो झिंक सल्फेट टाकण्याची शिफारस आहे."
          : "Soil Health Card Summary: pH is 8.1 which is alkaline. Organic carbon is 0.42% which is low. Apply 500kg Gypsum and 10kg Zinc Sulphate per acre.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Normal":
      case "Medium":
        return "#22c55e";
      case "High":
        return "#38bdf8";
      case "Low":
      case "Alkaline":
      case "Acidic":
      case "Deficient":
        return "#f59e0b";
      default:
        return "#94a3b8";
    }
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
          {language === "mr" ? "मृदा आरोग्य पत्रिका" : language === "hi" ? "मृदा स्वास्थ्य कार्ड" : "Soil Health Card"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakReport} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#06b6d4" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Farmer Sample Meta Card */}
        <View style={styles.metaCard}>
          <View style={styles.metaHeader}>
            <View>
              <Text style={styles.metaFarmer}>{DEMO_SOIL_CARD.farmerName}</Text>
              <Text style={styles.metaPlot}>
                गट क्र: {DEMO_SOIL_CARD.surveyNo} • {DEMO_SOIL_CARD.village}
              </Text>
            </View>
            <View style={styles.verifiedTag}>
              <Ionicons name="checkmark-circle" size={14} color="#06b6d4" />
              <Text style={styles.verifiedTagText}>KVK Test Verified</Text>
            </View>
          </View>
          <View style={styles.metaFooter}>
            <Text style={styles.metaCode}>नमुना क्र: {DEMO_SOIL_CARD.sampleNo}</Text>
            <Text style={styles.metaDate}>तपासणी दिनांक: {DEMO_SOIL_CARD.testDate}</Text>
          </View>
        </View>

        {/* Status Highlights */}
        <View style={styles.highlightGrid}>
          <View style={styles.highlightCard}>
            <Text style={styles.highlightLabel}>मातीचा सामू (pH)</Text>
            <Text style={[styles.highlightValue, { color: "#f59e0b" }]}>8.1</Text>
            <Text style={styles.highlightSub}>चोपण / Alkaline (High)</Text>
          </View>
          <View style={styles.highlightCard}>
            <Text style={styles.highlightLabel}>सेंद्रिय कर्ब (OC)</Text>
            <Text style={[styles.highlightValue, { color: "#ef4444" }]}>0.42%</Text>
            <Text style={styles.highlightSub}>कमी / Deficient (&lt;0.75%)</Text>
          </View>
        </View>

        {/* Nutrient Parameters Table */}
        <View style={styles.paramSection}>
          <Text style={styles.sectionTitle}>
            {language === "mr" ? "अन्नद्रव्य विश्लेषण चाचणी अहवाल:" : "Nutrient Test Report:"}
          </Text>

          {DEMO_SOIL_CARD.parameters.map((p, idx) => {
            const color = getStatusColor(p.status);
            return (
              <View key={idx} style={styles.paramRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.paramName}>{p.name}</Text>
                  <Text style={styles.paramIdeal}>प्रमाणित स्तर: {p.ideal} {p.unit}</Text>
                </View>
                <View style={styles.paramValueBox}>
                  <Text style={styles.paramValText}>{p.value} {p.unit}</Text>
                  <View style={[styles.statusBadge, { borderColor: color, backgroundColor: `${color}15` }]}>
                    <Text style={[styles.statusBadgeText, { color }]}>{p.status}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Corrective Advisory Card */}
        <View style={styles.recomCard}>
          <View style={styles.recomHeader}>
            <Ionicons name="sparkles" size={18} color="#22c55e" />
            <Text style={styles.recomTitle}>
              {language === "mr" ? "तज्ज्ञ कृषी शिफारशी व जमिनीची सुधारणा" : "Expert Corrective Soil Amendments"}
            </Text>
          </View>

          {DEMO_SOIL_CARD.recommendations.map((r, i) => (
            <View key={i} style={styles.recomItem}>
              <Text style={styles.recomNum}>{i + 1}.</Text>
              <Text style={styles.recomText}>{r[language] || r.en}</Text>
            </View>
          ))}
        </View>

        {/* KVK Helpline */}
        <TouchableOpacity
          style={styles.kvkCallBtn}
          onPress={() => Linking.openURL("tel:18001801551")}
          activeOpacity={0.85}
        >
          <Ionicons name="call" size={18} color="#ffffff" />
          <Text style={styles.kvkCallText}>
            {language === "mr" ? "माती परीक्षण सहाय्यता: 1800-180-1551 वर कॉल करा" : "Call Soil Health Helpline: 1800-180-1551"}
          </Text>
        </TouchableOpacity>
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
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#06b6d4",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#06b6d440",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  metaCard: {
    backgroundColor: "#0d2618",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#06b6d440",
    marginBottom: 14,
    gap: 10,
  },
  metaHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  metaFarmer: { fontSize: 16, fontWeight: "bold", color: "#ffffff" },
  metaPlot: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  verifiedTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(6, 182, 212, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#06b6d430",
  },
  verifiedTagText: { fontSize: 10, color: "#38bdf8", fontWeight: "bold" },
  metaFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#1e3a2b",
    paddingTop: 8,
  },
  metaCode: { fontSize: 11, color: "#64748b" },
  metaDate: { fontSize: 11, color: "#64748b" },
  highlightGrid: { flexDirection: "row", gap: 10, marginBottom: 16 },
  highlightCard: {
    flex: 1,
    backgroundColor: "#101f16",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    alignItems: "center",
  },
  highlightLabel: { fontSize: 11, color: "#94a3b8" },
  highlightValue: { fontSize: 24, fontWeight: "900", marginVertical: 4 },
  highlightSub: { fontSize: 10, color: "#64748b" },
  paramSection: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    marginBottom: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 13, fontWeight: "bold", color: "#e2e8f0", marginBottom: 4 },
  paramRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#16281e",
  },
  paramName: { fontSize: 13, fontWeight: "bold", color: "#ffffff" },
  paramIdeal: { fontSize: 10, color: "#64748b", marginTop: 2 },
  paramValueBox: { alignItems: "flex-end", gap: 3 },
  paramValText: { fontSize: 13, fontWeight: "bold", color: "#ffffff" },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  statusBadgeText: { fontSize: 9, fontWeight: "bold" },
  recomCard: {
    backgroundColor: "#0d2618",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22c55e40",
    marginBottom: 16,
    gap: 12,
  },
  recomHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  recomTitle: { fontSize: 13, fontWeight: "bold", color: "#86efac" },
  recomItem: { flexDirection: "row", gap: 6 },
  recomNum: { color: "#22c55e", fontSize: 12, fontWeight: "bold" },
  recomText: { color: "#cbd5e1", fontSize: 12, flex: 1, lineHeight: 18 },
  kvkCallBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0891b2",
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
  },
  kvkCallText: { color: "#ffffff", fontSize: 13, fontWeight: "bold" },
});
