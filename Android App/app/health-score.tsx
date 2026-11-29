import React, { useMemo } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { CircularGauge } from "../src/components/ui/CircularGauge";
import { fetchUserCrops, fetchUserExpenses } from "../src/services/dataSyncService";

export default function HealthScoreRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const uid = user?.uid || "user-001";

  const { data: cropsData } = useQuery({
    queryKey: ["user-crops", uid],
    queryFn: () => fetchUserCrops(uid),
  });
  const { data: expensesData } = useQuery({
    queryKey: ["expenses", uid],
    queryFn: () => fetchUserExpenses(uid),
  });

  const activeCrops = (cropsData?.crops || []).filter((c) => c.status !== "archived");
  const expenses = expensesData?.expenses || [];

  const pillars = useMemo(() => {
    const soilCoverage = activeCrops.some((c) => c.soilType) ? 84 : 74;
    const irrigationScore = activeCrops.some((c) => c.irrigationType === "Drip" || c.irrigationType === "Sprinkler")
      ? 90
      : activeCrops.length > 0
      ? 78
      : 65;
    const trackingDiscipline = expenses.length >= 3 ? 92 : expenses.length > 0 ? 76 : 55;
    const diversification = activeCrops.length >= 2 ? 88 : activeCrops.length === 1 ? 74 : 50;

    return [
      { name: language === "mr" ? "माती आरोग्य (Soil Profile)" : "Soil Nutrient Readiness", score: soilCoverage },
      { name: language === "mr" ? "पाणी कार्यक्षमता (Irrigation)" : "Water & Irrigation Efficiency", score: irrigationScore },
      { name: language === "mr" ? "खर्च व इनपुट नोंद (Ledger)" : "Cost & Input Discipline", score: trackingDiscipline },
      { name: language === "mr" ? "पीक विविधता व सज्जता" : "Crop Diversification", score: diversification },
    ];
  }, [activeCrops, expenses, language]);

  const overall = Math.round(pillars.reduce((s, p) => s + p.score, 0) / pillars.length);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "शेत आरोग्य स्कोर" : "Farm Health Score"}
        subtitle={`${user?.name || "Farmer"} • ${activeCrops.length} Crops Tracked`}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 10) }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <PremiumCard variant="elevated" padding={22} style={{ alignItems: "center", gap: 12 }}>
          <CircularGauge value={overall} size={126} strokeWidth={11} sublabel="/ 100" />
          <Text style={{ fontSize: 17, color: palette.text, fontFamily: font("extraBold") }}>
            {overall >= 80
              ? language === "mr"
                ? "उत्कृष्ट शेत आरोग्य स्थिती"
                : "Strong Farm Resilience Index"
              : "Growing Farm Readiness"}
          </Text>
          <Text style={{ fontSize: 12.5, color: palette.textSecondary, textAlign: "center", lineHeight: 18 }}>
            Computed from your {activeCrops.length} active DB crops, irrigation methods, soil attributes, and {expenses.length} logged expense entries.
          </Text>
        </PremiumCard>

        {pillars.map((p) => (
          <PremiumCard key={p.name} padding={16} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>{p.name}</Text>
              <Text style={{ fontSize: 14, color: palette.primary, fontFamily: font("extraBold") }}>{p.score}%</Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.surfaceMuted }]}>
              <View style={[styles.fill, { width: `${p.score}%`, backgroundColor: palette.primary }]} />
            </View>
          </PremiumCard>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 12 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
});
