import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, RefreshControl, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import * as Speech from "expo-speech";
import { ExternalLink, ChevronDown, ChevronUp, Volume2, FileCheck2 } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { StatusPill } from "../src/components/ui/StatusPill";
import { OfflineBanner } from "../src/components/ui/OfflineBanner";
import { fetchLiveSchemes } from "../src/services/dataSyncService";
import { formatLastUpdated } from "../src/services/offlineCache";

export default function SchemesRouteScreen() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);

  const [category, setCategory] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["schemes-live"],
    queryFn: fetchLiveSchemes,
  });

  const schemes = (data?.schemes || []).filter(
    (s) => category === "all" || s.category === category
  );

  const speakScheme = (title: string, benefit: string, summary: string) => {
    Speech.stop();
    Speech.speak(`${title}. ${benefit}. ${summary}`, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.9,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "शासकीय योजना व अनुदान" : language === "hi" ? "सरकारी योजनाएं" : "Government Schemes"}
        subtitle={`DBT & Official Portals • ${formatLastUpdated(data?.updatedAt, language)}`}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
      >
        <OfflineBanner onRetry={refetch} />

        <FilterChipRow
          selectedId={category}
          onSelect={setCategory}
          options={[
            { id: "all", label: language === "mr" ? "सर्व योजना" : "All" },
            { id: "subsidy", label: language === "mr" ? "अनुदान" : "Subsidies" },
            { id: "loan", label: language === "mr" ? "कर्ज (KCC)" : "Loans" },
            { id: "insurance", label: language === "mr" ? "पीक विमा" : "Insurance" },
            { id: "grant", label: language === "mr" ? "सन्मान निधी" : "Direct Grants" },
          ]}
        />

        <View style={{ gap: 12 }}>
          {schemes.map((sch) => {
            const isOpen = expandedId === sch.id;
            const title = sch.name[language] || sch.name.en;
            const benefit = sch.benefit[language] || sch.benefit.en;
            const summary = sch.summary[language] || sch.summary.en;
            const docs = sch.documents[language] || sch.documents.en;
            const elig = sch.eligibility[language] || sch.eligibility.en;

            return (
              <PremiumCard key={sch.id} padding={16} style={{ gap: 10 }}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setExpandedId(isOpen ? null : sch.id)}
                  style={styles.cardTop}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <StatusPill label={sch.badge[language] || sch.badge.en} tone="olive" />
                    <Text style={[styles.schName, { color: palette.text, fontFamily: font("bold") }]}>
                      {title}
                    </Text>
                    <Text style={{ fontSize: 12, color: palette.textSecondary }}>{benefit}</Text>
                  </View>
                  {isOpen ? (
                    <ChevronUp size={20} color={palette.textSecondary} />
                  ) : (
                    <ChevronDown size={20} color={palette.textSecondary} />
                  )}
                </TouchableOpacity>

                {isOpen ? (
                  <View style={[styles.expandBody, { borderTopColor: palette.borderSubtle }]}>
                    <Text style={{ fontSize: 13, color: palette.text, lineHeight: 19 }}>{summary}</Text>

                    <Text style={[styles.subLabel, { color: palette.primary, fontFamily: font("bold") }]}>
                      {language === "mr" ? "पात्रता (Eligibility):" : "Eligibility:"}
                    </Text>
                    {elig.map((e, i) => (
                      <Text key={i} style={{ fontSize: 12, color: palette.textSecondary }}>• {e}</Text>
                    ))}

                    <Text style={[styles.subLabel, { color: palette.primary, fontFamily: font("bold") }]}>
                      {language === "mr" ? "आवश्यक कागदपत्रे:" : "Required Documents:"}
                    </Text>
                    <View style={styles.docsWrap}>
                      {docs.map((d, i) => (
                        <View key={i} style={[styles.docChip, { backgroundColor: palette.surfaceMuted }]}>
                          <FileCheck2 size={12} color={palette.success} />
                          <Text style={{ fontSize: 11, color: palette.text }}>{d}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        onPress={() => speakScheme(title, benefit, summary)}
                        style={[styles.voiceAction, { backgroundColor: palette.surfaceElevated }]}
                      >
                        <Volume2 size={16} color={palette.primary} />
                        <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                          {language === "mr" ? "ऐका" : "Listen"}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(sch.applyUrl)}
                        style={[styles.applyAction, { backgroundColor: palette.primary }]}
                      >
                        <ExternalLink size={15} color="#FFFFFF" />
                        <Text style={{ fontSize: 12, color: "#FFFFFF", fontFamily: font("bold") }}>
                          {language === "mr" ? "अधिकृत पोर्टल" : "Official Portal"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </PremiumCard>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  schName: { fontSize: 15, marginTop: 2 },
  expandBody: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
  subLabel: { fontSize: 12, marginTop: 4 },
  docsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  docChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  actionsRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  voiceAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  applyAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
});
