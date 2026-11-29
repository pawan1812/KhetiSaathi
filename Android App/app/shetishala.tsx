import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Play, Eye, UserCheck } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { StatusPill } from "../src/components/ui/StatusPill";
import { SHETISHALA_VIDEOS } from "../src/constants/agriServicesData";

export default function ShetishalaRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const [cat, setCat] = useState("All");

  const list = SHETISHALA_VIDEOS.filter((v) => cat === "All" || v.category === cat);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "डिजिटल शेतीशाळा" : "Digital Shetishala"}
        subtitle="University Scientist Masterclasses"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <FilterChipRow
          selectedId={cat}
          onSelect={setCat}
          options={[
            { id: "All", label: "All Videos" },
            { id: "Digital Shetishala", label: "Shetishala" },
            { id: "Pest Control", label: "Pest IPM" },
            { id: "Farmer Story", label: "Success Stories" },
          ]}
        />

        {list.map((v) => (
          <PremiumCard key={v.id} padding={16} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <StatusPill label={v.category} tone="olive" />
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{v.duration}</Text>
            </View>
            <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>
              {v.title[language] || v.title.en}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <UserCheck size={14} color={palette.primary} />
              <Text style={{ fontSize: 12, color: palette.textSecondary }}>{v.speaker}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Eye size={13} color={palette.textMuted} />
                <Text style={{ fontSize: 11, color: palette.textMuted }}>{v.views} views</Text>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL(v.url)}
                style={[styles.playBtn, { backgroundColor: palette.primary }]}
              >
                <Play size={14} color="#FFFFFF" />
                <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>
                  {language === "mr" ? "पहा" : "Watch"}
                </Text>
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
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
});
