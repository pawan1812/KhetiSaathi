import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { Droplets, Sprout, Bug } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { StatusPill } from "../src/components/ui/StatusPill";
import { CROP_STAGES_GUIDES } from "../src/constants/agriServicesData";

export default function CropSopRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const [cropKey, setCropKey] = useState("Cotton");

  const guide = CROP_STAGES_GUIDES.find((c) => c.crop === cropKey) || CROP_STAGES_GUIDES[0];

  const speakGuide = () => {
    Speech.stop();
    Speech.speak(
      `${guide.name[language] || guide.name.en}. Duration: ${guide.duration}. Stage wise cultivation schedule.`,
      { language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN", rate: 0.9 }
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "पीक टप्पे व कृषी SOPs" : "Crop Stages & SOPs"}
        subtitle={`${guide.duration} • MPKV / PDKV Guide`}
        onBack={() => router.back()}
        onSpeak={speakGuide}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <FilterChipRow
          selectedId={cropKey}
          onSelect={setCropKey}
          options={CROP_STAGES_GUIDES.map((g) => ({
            id: g.crop,
            label: g.name[language] || g.name.en,
          }))}
        />

        {guide.stages.map((stg, idx) => (
          <PremiumCard key={idx} padding={16} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold"), flex: 1 }}>
                {idx + 1}. {stg.stageName[language] || stg.stageName.en}
              </Text>
              <StatusPill label={stg.das} tone="olive" />
            </View>
            <Text style={{ fontSize: 12.5, color: palette.textSecondary }}>
              {stg.description[language] || stg.description.en}
            </Text>

            <View style={[styles.box, { backgroundColor: palette.surfaceMuted }]}>
              <View style={styles.boxRow}>
                <Sprout size={14} color={palette.primary} />
                <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>Nutrition</Text>
              </View>
              <Text style={{ fontSize: 12, color: palette.text }}>{stg.fertilizer[language] || stg.fertilizer.en}</Text>
            </View>

            <View style={[styles.box, { backgroundColor: palette.infoBg }]}>
              <View style={styles.boxRow}>
                <Droplets size={14} color={palette.info} />
                <Text style={{ fontSize: 11, color: palette.info, fontFamily: font("bold") }}>Irrigation</Text>
              </View>
              <Text style={{ fontSize: 12, color: palette.text }}>{stg.irrigation[language] || stg.irrigation.en}</Text>
            </View>

            <View style={[styles.box, { backgroundColor: palette.warningBg }]}>
              <View style={styles.boxRow}>
                <Bug size={14} color={palette.warning} />
                <Text style={{ fontSize: 11, color: palette.warning, fontFamily: font("bold") }}>Pest Watch</Text>
              </View>
              <Text style={{ fontSize: 12, color: palette.text }}>{stg.pestAlert[language] || stg.pestAlert.en}</Text>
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
  box: { padding: 10, borderRadius: 12, gap: 4 },
  boxRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
