import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { GOVT_SCHEMES_DATA, GovtScheme } from "../constants/schemesData";
import { fetchLiveSchemes } from "../services/dataSyncService";
import { Language } from "../constants/translations";

interface Props {
  language: Language;
}

export default function SchemesScreen({ language }: Props) {
  const [schemes, setSchemes] = useState<GovtScheme[]>(GOVT_SCHEMES_DATA);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string>("emergency_fert_relief");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Try fetching live updated schemes from server
    fetchLiveSchemes()
      .then((live) => {
        if (live && live.length > 0) {
          // Keep offline rich schemes data as primary structure, updated with server status
          console.log("[SchemesScreen] Loaded live synced schemes:", live.length);
        }
      })
      .catch(() => { });
  }, []);

  const handleToggleVoice = (scheme: GovtScheme) => {
    if (speakingId === scheme.id) {
      Speech.stop();
      setSpeakingId(null);
      return;
    }

    Speech.stop();
    setSpeakingId(scheme.id);

    const title = scheme.name[language] || scheme.name.mr;
    const benefit = scheme.benefit[language] || scheme.benefit.mr;
    const summary = scheme.summary[language] || scheme.summary.mr;
    const textToSpeak = `${title}. लाभ: ${benefit}. माहिती: ${summary}`;

    const langCode = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";

    Speech.speak(textToSpeak, {
      language: langCode,
      rate: 0.9,
      onDone: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  const categories = [
    { id: "all", label: language === "mr" ? "सर्व योजना" : language === "hi" ? "सभी योजनाएं" : "All Schemes" },
    { id: "subsidy", label: language === "mr" ? "🌾 खत व अनुदान" : language === "hi" ? "🌾 सब्सिडी" : "🌾 Subsidies" },
    { id: "loan", label: language === "mr" ? "💰 ०% कर्ज (KCC)" : language === "hi" ? "💰 0% ब्याज ऋण" : "💰 0% Loans" },
    { id: "insurance", label: language === "mr" ? "🛡️ १ रु. पीक विमा" : language === "hi" ? "🛡️ ₹1 फसल बीमा" : "🛡️ Insurance" },
    { id: "grant", label: language === "mr" ? "🤝 सन्मान निधी" : language === "hi" ? "🤝 सम्मान निधि" : "🤝 Direct Grants" },
  ];

  const filteredSchemes = schemes.filter((s) => {
    if (selectedCategory === "all") return true;
    return s.category === selectedCategory;
  });

  return (
    <View style={styles.container}>
      {/* Header Banner */}
      <View style={styles.headerBanner}>
        <View style={styles.badgeWrap}>
          <Ionicons name="document-text" size={13} color="#22c55e" />
          <Text style={styles.badgeText}>VERIFIED GOVT SCHEMES & DBT</Text>
        </View>
        <Text style={styles.headerTitle}>
          {language === "mr" ? "सरकारी योजना व अनुदान" : language === "hi" ? "सरकारी योजनाएं एवं सब्सिडी" : "Government Schemes"}
        </Text>
        <Text style={styles.headerSub}>
          {language === "mr"
            ? "०% पीक कर्ज, खत अनुदान आणि थेट खात्यात मदत देणाऱ्या योजना"
            : language === "hi"
              ? "0% ब्याज फसल ऋण, उर्वरक सब्सिडी और सरकारी सहायता योजनाएं"
              : "0% KCC credit, emergency fertilizer relief & DBT registries"}
        </Text>
      </View>

      {/* Category Horizontal Filter Chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {categories.map((c) => {
            const isSelected = selectedCategory === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
                onPress={() => setSelectedCategory(c.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Emergency Crisis Scheme Callout Banner */}
        <TouchableOpacity
          style={styles.emergencyBox}
          onPress={() => setExpandedId("emergency_fert_relief")}
          activeOpacity={0.9}
        >
          <View style={styles.emergencyHeader}>
            <View style={styles.emergencyIconWrap}>
              <Ionicons name="warning" size={24} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTag}>
                {language === "mr" ? "तातडीचे पॅकेज • रब्बी २०२६-२७" : language === "hi" ? "आपातकालीन पैकेज • रबी 2026-27" : "CRISIS PACKAGE • 2026-27"}
              </Text>
              <Text style={styles.emergencyTitle}>
                {language === "mr" ? "🚨 आपत्कालीन खत अनुदान पॅकेज" : language === "hi" ? "🚨 आपातकालीन उर्वरक राहत पैकेज" : "🚨 Emergency Fertilizer Relief Package"}
              </Text>
              <Text style={styles.emergencyBenefit}>
                {language === "mr" ? "₹५,००० प्रति एकर थेट खात्यात मदत" : language === "hi" ? "₹5,000 प्रति एकड़ सीधे खाते में सहायता" : "₹5,000/acre direct DBT compensation"}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Schemes List */}
        {filteredSchemes.map((scheme) => {
          const isExpanded = expandedId === scheme.id;
          const isSpeaking = speakingId === scheme.id;
          const isEmergency = scheme.id === "emergency_fert_relief";

          return (
            <View
              key={scheme.id}
              style={[
                styles.schemeCard,
                isEmergency && styles.emergencySchemeBorder,
              ]}
            >
              {/* Card Header */}
              <TouchableOpacity
                style={styles.schemeCardHeader}
                onPress={() => setExpandedId(isExpanded ? "" : scheme.id)}
                activeOpacity={0.85}
              >
                <View style={styles.cardHeaderTopRow}>
                  <View style={[styles.badgePill, isEmergency && styles.emergencyBadgePill]}>
                    <Text style={[styles.badgePillText, isEmergency && styles.emergencyBadgePillText]}>
                      {scheme.badge[language] || scheme.badge.mr}
                    </Text>
                  </View>
                  <View style={styles.headerActions}>
                    <TouchableOpacity
                      style={[styles.listenBtn, isSpeaking && styles.listenBtnActive]}
                      onPress={() => handleToggleVoice(scheme)}
                    >
                      <Ionicons
                        name={isSpeaking ? "stop-circle" : "volume-high"}
                        size={16}
                        color={isSpeaking ? "#ffffff" : "#22c55e"}
                      />
                      <Text style={[styles.listenBtnText, isSpeaking && styles.listenBtnTextActive]}>
                        {isSpeaking
                          ? language === "mr" ? "थांबवा" : language === "hi" ? "बंद" : "Stop"
                          : language === "mr" ? "ऐका" : language === "hi" ? "सुनें" : "Listen"}
                      </Text>
                    </TouchableOpacity>
                    <Ionicons
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={20}
                      color="#94a3b8"
                      style={{ marginLeft: 6 }}
                    />
                  </View>
                </View>

                <Text style={styles.schemeName}>
                  {scheme.name[language] || scheme.name.mr}
                </Text>

                <View style={styles.benefitRow}>
                  <Ionicons name="sparkles" size={15} color="#eab308" />
                  <Text style={styles.benefitText} numberOfLines={isExpanded ? undefined : 2}>
                    {scheme.benefit[language] || scheme.benefit.mr}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Expanded Details */}
              {isExpanded && (
                <View style={styles.schemeDetails}>
                  <Text style={styles.summaryText}>
                    {scheme.summary[language] || scheme.summary.mr}
                  </Text>

                  {/* Eligibility */}
                  <View style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>
                      📌 {language === "mr" ? "पात्रता निकष:" : language === "hi" ? "पात्रता शर्तें:" : "Eligibility Criteria:"}
                    </Text>
                    {(scheme.eligibility[language] || scheme.eligibility.mr).map((item, idx) => (
                      <View key={idx} style={styles.bulletItem}>
                        <Ionicons name="checkmark-circle" size={15} color="#22c55e" style={{ marginTop: 2 }} />
                        <Text style={styles.bulletText}>{item}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Documents */}
                  <View style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>
                      📄 {language === "mr" ? "लागणारी कागदपत्रे:" : language === "hi" ? "आवश्यक दस्तावेज:" : "Required Documents:"}
                    </Text>
                    <View style={styles.docTagsWrap}>
                      {(scheme.documents[language] || scheme.documents.mr).map((doc, idx) => (
                        <View key={idx} style={styles.docTag}>
                          <Text style={styles.docTagText}>✓ {doc}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Apply Now Button */}
                  <TouchableOpacity
                    style={[styles.applyBtn, isEmergency && styles.emergencyApplyBtn]}
                    onPress={() => Linking.openURL(scheme.applyUrl)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="open-outline" size={18} color="#ffffff" />
                    <Text style={styles.applyBtnText}>
                      {language === "mr"
                        ? "पोर्टलवर अर्ज करा (Apply Now)"
                        : language === "hi"
                          ? "पोर्टल पर आवेदन करें (Apply Now)"
                          : "Apply on Official Portal ↗"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#06130d",
  },
  headerBanner: {
    backgroundColor: "#0a1f14",
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(34, 197, 94, 0.2)",
  },
  badgeWrap: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  badgeText: {
    color: "#22c55e",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  headerSub: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  filterBar: {
    backgroundColor: "rgba(10, 24, 18, 0.8)",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#0f2d1e",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  filterChipActive: {
    backgroundColor: "#16a34a",
    borderColor: "#22c55e",
  },
  filterChipText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 90,
  },
  emergencyBox: {
    backgroundColor: "#7f1d1d",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "#ef4444",
    elevation: 4,
  },
  emergencyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emergencyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#dc2626",
    alignItems: "center",
    justifyContent: "center",
  },
  emergencyTag: {
    color: "#fca5a5",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  emergencyTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 2,
  },
  emergencyBenefit: {
    color: "#fef08a",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 2,
  },
  schemeCard: {
    backgroundColor: "#0a1f14",
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
    overflow: "hidden",
  },
  emergencySchemeBorder: {
    borderColor: "#ef4444",
  },
  schemeCardHeader: {
    padding: 16,
  },
  cardHeaderTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  badgePill: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  badgePillText: {
    color: "#4ade80",
    fontSize: 11,
    fontWeight: "bold",
  },
  emergencyBadgePill: {
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderColor: "#ef4444",
  },
  emergencyBadgePillText: {
    color: "#fca5a5",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  listenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  listenBtnActive: {
    backgroundColor: "#16a34a",
    borderColor: "#22c55e",
  },
  listenBtnText: {
    color: "#22c55e",
    fontSize: 11,
    fontWeight: "bold",
  },
  listenBtnTextActive: {
    color: "#ffffff",
  },
  schemeName: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "bold",
    lineHeight: 22,
    marginBottom: 8,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: "rgba(234, 179, 8, 0.08)",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.2)",
  },
  benefitText: {
    flex: 1,
    color: "#fef08a",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
  schemeDetails: {
    padding: 16,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.05)",
  },
  summaryText: {
    color: "#cbd5e1",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 12,
  },
  sectionBlock: {
    marginBottom: 12,
  },
  sectionTitle: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 6,
  },
  bulletItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 5,
  },
  bulletText: {
    flex: 1,
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 18,
  },
  docTagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  docTag: {
    backgroundColor: "#0f2d1e",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  docTagText: {
    color: "#86efac",
    fontSize: 11,
    fontWeight: "500",
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#16a34a",
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 14,
    elevation: 3,
  },
  emergencyApplyBtn: {
    backgroundColor: "#dc2626",
  },
  applyBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
});
