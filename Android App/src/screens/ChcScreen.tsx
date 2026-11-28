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
import { Language } from "../constants/translations";

interface ChcScreenProps {
  language: Language;
  onBack: () => void;
}

export default function ChcScreen({ language, onBack }: ChcScreenProps) {
  const speakGuide = () => {
    try {
      const msg =
        language === "mr"
          ? "कृषी अवजारे सेवा केंद्र: ट्रॅक्टर, रोटाव्हेटर, नांगर व फवारणी ड्रोन वाजवी शासकीय भाडेतत्त्वावर मिळवण्यासाठी खालील केंद्रांशी थेट संपर्क करा."
          : "Custom Hiring Centres: Rent high-cost farm machinery including tractors, rotavators, and spray drones at subsidized rates.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  const machineryRates = [
    { name: "ट्रॅक्टर ४५ एचपी (Tractor 45 HP)", rate: "₹५०० - ₹६०० / तास", icon: "🚜" },
    { name: "रोटाव्हेटर मशागत (Rotavator)", rate: "₹७५० - ₹८५० / एकर", icon: "⚙️" },
    { name: "अत्याधुनिक कृषी ड्रोन (Agri Drone Spray)", rate: "₹४०० - ₹५०० / एकर", icon: "🛸" },
    { name: "मल्टिक्रोप मळणी यंत्र (Thresher)", rate: "₹९०० - ₹१,१०० / तास", icon: "🌾" },
    { name: "लेझर लँड लेव्हलर (Laser Leveler)", rate: "₹७०० - ₹८०० / तास", icon: "📐" },
  ];

  const chcCenters = [
    {
      name: "श्री गणेश शेतकरी अवजारे बँक (CHC)",
      taluka: "देवळी, वर्धा (Wardha)",
      operator: "सचिन देशमुख",
      phone: "1800-233-0244",
      approvedBy: "PoCRA / SMAM",
    },
    {
      name: "विदर्भ कृषी यांत्रिकीकरण केंद्र",
      taluka: "कळमेश्वर, नागपूर (Nagpur)",
      operator: "अनिल ठाकरे",
      phone: "1800-180-1551",
      approvedBy: "MahaDBT",
    },
    {
      name: "पंचवटी शेतकरी उत्पादक कंपनी अवजारे केंद्र",
      taluka: "निफाड, नाशिक (Nashik)",
      operator: "गोरख शिंदे",
      phone: "1800-233-0244",
      approvedBy: "PoCRA Approved",
    },
  ];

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
          {language === "mr" ? "कृषी अवजारे बँक (CHC)" : language === "hi" ? "कस्टम हायरिंग सेंटर" : "CHC Machinery Bank"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakGuide} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#f97316" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Future / In-Progress Notice */}
        <View style={styles.progressBanner}>
          <View style={styles.progressIcon}>
            <Ionicons name="construct" size={22} color="#f97316" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.progressTagRow}>
              <Text style={styles.progressTag}>प्रगतीपथावर (Coming Soon)</Text>
              <Text style={styles.versionTag}>v2.2 Integration</Text>
            </View>
            <Text style={styles.progressText}>
              {language === "mr"
                ? "डिजिटल स्लॉट बुकिंग व थेट GPS ट्रॅकिंगचे काम सुरू आहे. सध्या खालील केंद्रांवर थेट फोन करून यंत्रे बुक करू शकता."
                : "Live app booking & GPS telematics are under active integration. You can currently book machinery via direct phone contact below."}
            </Text>
          </View>
        </View>

        {/* Standard Govt Rental Rates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "mr" ? "वाजवी शासकीय अवजारे भाडे दर (SMAM):" : "Fair Government Rental Rates:"}
          </Text>
          <View style={styles.rateGrid}>
            {machineryRates.map((m, idx) => (
              <View key={idx} style={styles.rateRow}>
                <Text style={styles.rateEmoji}>{m.icon}</Text>
                <Text style={styles.rateName}>{m.name}</Text>
                <Text style={styles.rateValue}>{m.rate}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Local Verified CHC Centres */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "mr" ? "स्थानिक नोंदणीकृत अवजारे केंद्रे:" : "Verified Local CHC Centres:"}
          </Text>

          {chcCenters.map((chc, i) => (
            <View key={i} style={styles.chcCard}>
              <View style={styles.chcHeader}>
                <Text style={styles.chcName}>{chc.name}</Text>
                <Text style={styles.chcBadge}>{chc.approvedBy}</Text>
              </View>
              <Text style={styles.chcLoc}>📍 {chc.taluka}</Text>
              <Text style={styles.chcOp}>संचालक: {chc.operator}</Text>

              <TouchableOpacity
                style={styles.chcCallBtn}
                onPress={() => Linking.openURL(`tel:${chc.phone.replace(/[^0-9]/g, "")}`)}
                activeOpacity={0.8}
              >
                <Ionicons name="call" size={16} color="#ffffff" />
                <Text style={styles.chcCallText}>
                  {language === "mr" ? "अवजारे बुकिंगसाठी फोन करा" : "Call to Book"}
                </Text>
              </TouchableOpacity>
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
    backgroundColor: "rgba(249, 115, 22, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#f97316",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#f9731640",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  progressBanner: {
    flexDirection: "row",
    backgroundColor: "#1c1109",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.3)",
    gap: 12,
    marginBottom: 16,
  },
  progressIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(249, 115, 22, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  progressTagRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  progressTag: {
    backgroundColor: "#f97316",
    color: "#000000",
    fontSize: 9,
    fontWeight: "900",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  versionTag: { color: "#fdba74", fontSize: 10, fontWeight: "bold" },
  progressText: { color: "#fed7aa", fontSize: 11, lineHeight: 16 },
  section: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    marginBottom: 16,
    gap: 12,
  },
  sectionTitle: { fontSize: 13, fontWeight: "bold", color: "#e2e8f0" },
  rateGrid: { gap: 8 },
  rateRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16281e",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 10,
  },
  rateEmoji: { fontSize: 18 },
  rateName: { flex: 1, color: "#ffffff", fontSize: 12, fontWeight: "600" },
  rateValue: { color: "#f97316", fontSize: 12, fontWeight: "bold" },
  chcCard: {
    backgroundColor: "#16281e",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 6,
  },
  chcHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chcName: { color: "#ffffff", fontSize: 13, fontWeight: "bold", flex: 1 },
  chcBadge: {
    backgroundColor: "rgba(249, 115, 22, 0.15)",
    color: "#f97316",
    fontSize: 9,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  chcLoc: { color: "#94a3b8", fontSize: 11 },
  chcOp: { color: "#cbd5e1", fontSize: 11 },
  chcCallBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ea580c",
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 6,
    gap: 6,
  },
  chcCallText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
});
