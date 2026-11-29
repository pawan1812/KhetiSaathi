import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { BarChart } from "react-native-gifted-charts";
import { Phone, Sparkles } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { DEMO_SOIL_CARD } from "../src/constants/agriServicesData";

export default function SoilHealthRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const user = useAppStore((s) => s.user);

  const extendedParams = [
    ...DEMO_SOIL_CARD.parameters,
    { name: "बोरॉन (Boron)", value: "0.52", unit: "ppm", status: "Medium" as const, ideal: "0.5 - 1.0" },
    { name: "लोह (Iron / Fe)", value: "4.1", unit: "ppm", status: "Low" as const, ideal: "> 4.5" },
  ];

  const speakCard = () => {
    Speech.stop();
    Speech.speak(
      language === "mr"
        ? "मृदा आरोग्य पत्रिका: सामू ८.१ अल्कधर्मी, सेंद्रिय कर्ब ०.४२ टक्के कमी. जिप्सम व झिंक सल्फेटची शिफारस आहे."
        : "Soil Health summary: pH is 8.1 alkaline, organic carbon 0.42% low. Gypsum and Zinc amendments advised.",
      { language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN", rate: 0.9 }
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "मृदा आरोग्य पत्रिका" : "Soil Health Card"}
        subtitle={`${user?.name || DEMO_SOIL_CARD.farmerName} • ${DEMO_SOIL_CARD.sampleNo}`}
        onBack={() => router.back()}
        onSpeak={speakCard}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <PremiumCard variant="elevated" padding={16} style={{ gap: 8 }}>
          <StatusPill label="Reference Soil Lab Sample • SHC Portal Compatible" tone="olive" />
          <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>
            Plot: {DEMO_SOIL_CARD.surveyNo} • {user?.district || DEMO_SOIL_CARD.village}
          </Text>
          <Text style={{ fontSize: 12, color: palette.textSecondary }}>
            Tested on {DEMO_SOIL_CARD.testDate}
          </Text>
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
            {language === "mr" ? "NPK संतुलन आलेख (kg/ha)" : "NPK Nutrient Balance (kg/ha)"}
          </Text>
          <BarChart
            data={[
              { label: "N", value: 185, frontColor: palette.warning },
              { label: "P", value: 18.4, frontColor: palette.primary },
              { label: "K", value: 340, frontColor: palette.success },
            ]}
            barWidth={38}
            spacing={36}
            roundedTop
            height={115}
            hideRules
            xAxisLabelTextStyle={{ color: palette.textSecondary, fontSize: 12 }}
            yAxisTextStyle={{ color: palette.textMuted, fontSize: 10 }}
          />
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
            {language === "mr" ? "संपूर्ण सूक्ष्म अन्नद्रव्य अहवाल" : "Soil Nutrients & Trace Elements"}
          </Text>
          {extendedParams.map((p, idx) => (
            <View
              key={idx}
              style={[styles.row, idx > 0 && { borderTopWidth: 1, borderTopColor: palette.borderSubtle }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, color: palette.text, fontFamily: font("bold") }}>{p.name}</Text>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>Ideal: {p.ideal} {p.unit}</Text>
              </View>
              <Text style={{ fontSize: 13, color: palette.text, fontFamily: font("bold"), marginRight: 8 }}>
                {p.value} {p.unit}
              </Text>
              <StatusPill
                label={p.status}
                tone={
                  p.status === "Normal" || p.status === "Medium" || p.status === "High"
                    ? "success"
                    : "warning"
                }
              />
            </View>
          ))}
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Sparkles size={16} color={palette.primary} />
            <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
              {language === "mr" ? "माती सुधारणा शिफारशी" : "Soil Improvement Advisory"}
            </Text>
          </View>
          {DEMO_SOIL_CARD.recommendations.map((r, i) => (
            <Text key={i} style={{ fontSize: 12.5, color: palette.textSecondary, lineHeight: 19 }}>
              {i + 1}. {r[language] || r.en}
            </Text>
          ))}
        </PremiumCard>

        <TouchableOpacity
          onPress={() => Linking.openURL("tel:18001801551")}
          style={[styles.callBtn, { backgroundColor: palette.primary }]}
        >
          <Phone size={16} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontSize: 13, fontFamily: font("bold") }}>
            Soil Lab Helpline: 1800-180-1551
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
  },
});
