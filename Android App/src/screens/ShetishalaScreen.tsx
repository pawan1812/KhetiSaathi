import React, { useState } from "react";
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
import { SHETISHALA_VIDEOS, VideoTutorial } from "../constants/agriServicesData";
import { Language } from "../constants/translations";

interface ShetishalaScreenProps {
  language: Language;
  onBack: () => void;
}

export default function ShetishalaScreen({ language, onBack }: ShetishalaScreenProps) {
  const [selectedCat, setSelectedCat] = useState<string>("All");

  const categories = [
    { key: "All", label: language === "mr" ? "सर्व" : "All" },
    { key: "Digital Shetishala", label: language === "mr" ? "शेतीशाळा" : "Shetishala" },
    { key: "Pest Control", label: language === "mr" ? "कीड नियंत्रण" : "Pest Control" },
    { key: "Farmer Story", label: language === "mr" ? "यशोगाथा" : "Success Story" },
  ];

  const filtered = SHETISHALA_VIDEOS.filter((v) => {
    return selectedCat === "All" || v.category === selectedCat;
  });

  const speakGuide = () => {
    try {
      const msg =
        language === "mr"
          ? "डिजिटल शेतीशाळा: कृषी विद्यापीठांचे तज्ज्ञ शास्त्रज्ञ आणि प्रयोगशील शेतकऱ्यांचे मार्गदर्शन व्हिडिओ येथे मोफत उपलब्ध आहेत."
          : "Digital Shetishala Video Academy: Free agricultural training videos by university scientists and progressive farmers.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  const handleWatch = (url: string) => {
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
          {language === "mr" ? "डिजिटल शेतीशाळा" : language === "hi" ? "डिजिटल खेतीशाला" : "Digital Shetishala"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakGuide} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIconBox}>
            <Ionicons name="play-circle" size={28} color="#ef4444" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>
              {language === "mr" ? "थेट कृषी शास्त्रज्ञ मार्गदर्शन" : "Direct Scientist Video Classes"}
            </Text>
            <Text style={styles.bannerSub}>
              {language === "mr"
                ? "अधिक उत्पादन व खर्च कपात तंत्रज्ञान शिकण्यासाठी खालील व्हिडिओ पहा."
                : "Watch verified training videos to optimize crop nutrition and pest control."}
            </Text>
          </View>
        </View>

        {/* Category Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.key}
              style={[styles.catChip, selectedCat === c.key && styles.catChipActive]}
              onPress={() => setSelectedCat(c.key)}
            >
              <Text style={[styles.catChipText, selectedCat === c.key && styles.catChipTextActive]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Video Cards Grid */}
        <View style={styles.videoList}>
          {filtered.map((video) => (
            <View key={video.id} style={styles.videoCard}>
              <View style={styles.thumbMock}>
                <Ionicons name="play-circle-outline" size={44} color="#ffffff" />
                <View style={styles.durationPill}>
                  <Text style={styles.durationText}>{video.duration}</Text>
                </View>
                <View style={styles.catTag}>
                  <Text style={styles.catTagText}>{video.category}</Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.videoTitle}>
                  {video.title[language] || video.title.en}
                </Text>
                <Text style={styles.speakerText}>
                  👨‍🏫 {video.speaker}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.viewsText}>👁️ {video.views} शेतकरी पाहिले</Text>
                  <TouchableOpacity
                    style={styles.watchBtn}
                    onPress={() => handleWatch(video.url)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="play" size={14} color="#ffffff" />
                    <Text style={styles.watchBtnText}>
                      {language === "mr" ? "पहा" : "Watch"}
                    </Text>
                  </TouchableOpacity>
                </View>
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
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#ef4444",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ef444440",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  banner: {
    flexDirection: "row",
    backgroundColor: "#180d0d",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    gap: 12,
    marginBottom: 16,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerTitle: { color: "#fca5a5", fontSize: 13, fontWeight: "bold" },
  bannerSub: { color: "#cbd5e1", fontSize: 11, marginTop: 2, lineHeight: 16 },
  catScroll: { marginBottom: 14 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#13231a",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  catChipActive: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  catChipText: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  catChipTextActive: { color: "#ffffff", fontWeight: "bold" },
  videoList: { gap: 16 },
  videoCard: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  thumbMock: {
    height: 140,
    backgroundColor: "#1a2e22",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  durationPill: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.8)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  durationText: { color: "#ffffff", fontSize: 10, fontWeight: "bold" },
  catTag: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(239, 68, 68, 0.85)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  catTagText: { color: "#ffffff", fontSize: 9, fontWeight: "bold" },
  cardBody: { padding: 14, gap: 6 },
  videoTitle: { color: "#ffffff", fontSize: 14, fontWeight: "bold", lineHeight: 19 },
  speakerText: { color: "#86efac", fontSize: 11, fontWeight: "600" },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#16281e",
  },
  viewsText: { color: "#64748b", fontSize: 11 },
  watchBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ef4444",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  watchBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
});
