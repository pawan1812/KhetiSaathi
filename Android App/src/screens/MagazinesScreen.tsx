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
import { AGRI_MAGAZINES, AgriMagazine } from "../constants/agriServicesData";
import { Language } from "../constants/translations";

interface MagazinesScreenProps {
  language: Language;
  onBack: () => void;
}

export default function MagazinesScreen({ language, onBack }: MagazinesScreenProps) {
  const speakGuide = () => {
    try {
      const msg =
        language === "mr"
          ? "महाराष्ट्र शासन कृषी आयुक्तालयाचे शेतकरी मासिक, महापशुधन आणि कृषी संवाद ही अधिकृत मासिके येथे उपलब्ध आहेत. मोफत डाऊनलोड करून वाचा."
          : "Official agricultural magazines published by Maharashtra Agriculture Department. Shetkari Monthly, MahaPashudhan, and Krishi Samvad.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  const handleOpenPdf = (url: string) => {
    Linking.openURL(url);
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
          {language === "mr" ? "शेतकरी मासिक व कृषी पुस्तके" : language === "hi" ? "शेतकरी पत्रिका व साहित्य" : "Agri Magazines & Bulletins"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakGuide} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#10b981" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIconBox}>
            <Ionicons name="book" size={24} color="#10b981" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>
              {language === "mr" ? "अधिकृत शासकीय शेतकरी मासिके" : "Official Govt Agri Publications"}
            </Text>
            <Text style={styles.bannerSub}>
              {language === "mr"
                ? "कृषी आयुक्त पुणे व विद्यापीठांचे संशोधन विशेषांक PDF स्वरूपात मोफत वाचा."
                : "Free monthly digital editions covering crop planning, animal husbandry & farm tech."}
            </Text>
          </View>
        </View>

        {/* Magazine List */}
        <View style={styles.magList}>
          {AGRI_MAGAZINES.map((mag) => (
            <View key={mag.id} style={styles.magCard}>
              <View style={styles.cardHeader}>
                <View style={styles.magIconCircle}>
                  <Text style={styles.magEmoji}>📖</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.magTitle}>
                    {mag.title[language] || mag.title.en}
                  </Text>
                  <Text style={styles.magIssue}>{mag.issue} • {mag.pages} पृष्ठे</Text>
                </View>
              </View>

              <Text style={styles.magPublisher}>
                🏛️ {mag.publisher}
              </Text>

              {/* Topics tags */}
              <View style={styles.topicWrap}>
                {mag.topics.map((t, idx) => (
                  <Text key={idx} style={styles.topicChip}>
                    #{t}
                  </Text>
                ))}
              </View>

              {/* Download / Read Action */}
              <View style={styles.cardBottom}>
                <Text style={styles.dateText}>प्रकाशन: {mag.publishDate}</Text>
                <TouchableOpacity
                  style={styles.readBtn}
                  onPress={() => handleOpenPdf(mag.pdfUrl)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="download-outline" size={16} color="#ffffff" />
                  <Text style={styles.readBtnText}>
                    {language === "mr" ? "मासिक वाचा (PDF)" : "Read PDF"}
                  </Text>
                </TouchableOpacity>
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
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#10b981",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#10b98140",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  banner: {
    flexDirection: "row",
    backgroundColor: "#0d2618",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    gap: 12,
    marginBottom: 16,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerTitle: { color: "#a7f3d0", fontSize: 13, fontWeight: "bold" },
  bannerSub: { color: "#cbd5e1", fontSize: 11, marginTop: 2, lineHeight: 16 },
  magList: { gap: 14 },
  magCard: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 10,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  magIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#16281e",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#10b98140",
  },
  magEmoji: { fontSize: 20 },
  magTitle: { color: "#ffffff", fontSize: 14, fontWeight: "bold", lineHeight: 19 },
  magIssue: { color: "#10b981", fontSize: 11, fontWeight: "bold", marginTop: 2 },
  magPublisher: { color: "#94a3b8", fontSize: 11 },
  topicWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  topicChip: {
    color: "#6ee7b7",
    fontSize: 10,
    backgroundColor: "#16281e",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#1e3a2b",
  },
  dateText: { color: "#64748b", fontSize: 10 },
  readBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#059669",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  readBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
});
