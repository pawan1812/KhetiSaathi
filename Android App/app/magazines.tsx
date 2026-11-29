import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ExternalLink, BookOpen } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { AGRI_MAGAZINES } from "../src/constants/agriServicesData";

export default function MagazinesRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "शेतकरी मासिके" : "Shetkari Magazines"}
        subtitle="Official Maharashtra Agri Publications"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {AGRI_MAGAZINES.map((mag) => (
          <PremiumCard key={mag.id} padding={16} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <StatusPill label={mag.issue} tone="olive" icon={<BookOpen size={12} color={palette.primary} />} />
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{mag.pages} pages</Text>
            </View>
            <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>
              {mag.title[language] || mag.title.en}
            </Text>
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>{mag.publisher}</Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {mag.topics.map((tp, idx) => (
                <Text key={idx} style={[styles.tag, { backgroundColor: palette.surfaceMuted, color: palette.textSecondary }]}>
                  #{tp}
                </Text>
              ))}
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{mag.publishDate}</Text>
              <TouchableOpacity
                onPress={() => Linking.openURL(mag.pdfUrl)}
                style={[styles.btn, { backgroundColor: palette.primary }]}
              >
                <ExternalLink size={14} color="#FFFFFF" />
                <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>Open Bulletin</Text>
              </TouchableOpacity>
            </View>
          </PremiumCard>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  tag: { fontSize: 10.5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
});
