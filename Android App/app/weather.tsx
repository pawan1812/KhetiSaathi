import React from "react";
import { View, Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { LineChart } from "react-native-gifted-charts";
import { CloudRain, Wind, Droplets, Sun, AlertTriangle } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { OfflineBanner } from "../src/components/ui/OfflineBanner";
import { fetchLiveWeather, ACTIVE_CRISIS_ALERTS } from "../src/services/weatherService";
import { formatLastUpdated } from "../src/services/offlineCache";

export default function WeatherRouteScreen() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const user = useAppStore((s) => s.user);

  const { data: weather, isFetching, refetch } = useQuery({
    queryKey: ["weather-full", user?.district],
    queryFn: async () => {
      let lat = 21.1458;
      let lon = 79.0882;
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === "granted") {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = pos.coords.latitude;
          lon = pos.coords.longitude;
        }
      } catch {}
      return fetchLiveWeather(lat, lon, `${user?.district || "Nagpur"}, ${user?.state || "Maharashtra"}`);
    },
  });

  const lineData = (weather?.dailyForecast || []).map((d) => ({
    value: d.maxTemp,
    label: (d.dayName[language] || d.dayName.en).slice(0, 3),
    dataPointText: `${d.maxTemp}°`,
  }));

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "हवामान अंदाज" : language === "hi" ? "मौसम विज्ञान" : "Weather Intelligence"}
        subtitle={`Open-Meteo • ${formatLastUpdated(weather?.updatedAt, language)}`}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
      >
        <OfflineBanner onRetry={refetch} />

        {/* Current Hero Card */}
        <PremiumCard variant="olive" padding={20} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={{ color: "#E8EDDF", fontSize: 12 }}>{weather?.city}</Text>
              <Text style={{ color: "#FFFFFF", fontSize: 40, fontFamily: font("extraBold") }}>
                {weather?.currentTemp ?? 31}°C
              </Text>
              <Text style={{ color: "#E8EDDF", fontSize: 14, fontFamily: font("medium") }}>
                {weather?.weatherDescription[language] || weather?.weatherDescription.en}
              </Text>
            </View>
            <Sun size={48} color="#FDE047" />
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <CloudRain size={15} color="#FFFFFF" />
              <Text style={styles.metricVal}>{weather?.rainProbability ?? 0}% Rain</Text>
            </View>
            <View style={styles.metricItem}>
              <Droplets size={15} color="#FFFFFF" />
              <Text style={styles.metricVal}>{weather?.humidity ?? 48}% RH</Text>
            </View>
            <View style={styles.metricItem}>
              <Wind size={15} color="#FFFFFF" />
              <Text style={styles.metricVal}>{weather?.windSpeed ?? 12} km/h</Text>
            </View>
            <View style={styles.metricItem}>
              <Sun size={15} color="#FFFFFF" />
              <Text style={styles.metricVal}>UV {weather?.uvIndex ?? 6}</Text>
            </View>
          </View>
        </PremiumCard>

        {/* Hourly Forecast Strip */}
        {weather?.hourlyForecast?.length ? (
          <PremiumCard padding={16} style={{ gap: 10 }}>
            <Text style={[styles.secTitle, { color: palette.text, fontFamily: font("bold") }]}>
              {language === "mr" ? "तासानुसार हवामान (पुढील १२ तास)" : "Hourly Forecast (Next 12h)"}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {weather.hourlyForecast.map((h) => (
                <View key={h.time} style={[styles.hourBox, { backgroundColor: palette.surfaceMuted }]}>
                  <Text style={{ fontSize: 11, color: palette.textMuted }}>{h.time}</Text>
                  <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>{h.temp}°C</Text>
                  <Text style={{ fontSize: 10, color: palette.info }}>{h.rainProb}%</Text>
                </View>
              ))}
            </ScrollView>
          </PremiumCard>
        ) : null}

        {/* 7-Day Temperature Chart */}
        {lineData.length > 0 ? (
          <PremiumCard padding={16} style={{ gap: 10 }}>
            <Text style={[styles.secTitle, { color: palette.text, fontFamily: font("bold") }]}>
              {language === "mr" ? "७ दिवसांचा कमाल तापमान कल (°C)" : "7-Day Max Temperature Trend"}
            </Text>
            <LineChart
              data={lineData}
              color={palette.primary}
              thickness={3}
              dataPointsColor={palette.primary}
              textColor1={palette.text}
              textFontSize={10}
              height={120}
              spacing={42}
              hideRules
              yAxisTextStyle={{ color: palette.textMuted, fontSize: 10 }}
              xAxisLabelTextStyle={{ color: palette.textSecondary, fontSize: 10 }}
              isAnimated
            />
          </PremiumCard>
        ) : null}

        {/* 7-Day Detailed Table */}
        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={[styles.secTitle, { color: palette.text, fontFamily: font("bold") }]}>
            {language === "mr" ? "७ दिवसांचा अंदाज" : "7-Day Daily Breakdown"}
          </Text>
          {(weather?.dailyForecast || []).map((day, idx) => (
            <View
              key={idx}
              style={[styles.dayRow, idx > 0 && { borderTopWidth: 1, borderTopColor: palette.borderSubtle }]}
            >
              <Text style={{ flex: 1, fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
                {day.dayName[language] || day.dayName.en}
              </Text>
              <StatusPill label={`${day.rainProb}%`} tone={day.rainProb >= 60 ? "warning" : "info"} />
              <Text style={{ width: 72, textAlign: "right", fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
                {day.maxTemp}° / {day.minTemp}°
              </Text>
            </View>
          ))}
        </PremiumCard>

        {/* Active Agro Advisories */}
        <View style={{ gap: 10 }}>
          <Text style={[styles.secTitle, { color: palette.text, fontFamily: font("bold") }]}>
            {language === "mr" ? "कृषी हवामान इशारे" : "Agricultural Advisories"}
          </Text>
          {ACTIVE_CRISIS_ALERTS.map((al) => (
            <PremiumCard key={al.id} padding={14} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={16} color={palette.warning} />
                <Text style={{ flex: 1, fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
                  {al.title[language]}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: palette.textSecondary, lineHeight: 18 }}>
                {al.mitigation[language]}
              </Text>
            </PremiumCard>
          ))}
        </View>

        <Text style={{ textAlign: "center", fontSize: 11, color: palette.textMuted }}>
          Weather data by Open-Meteo.com (CC BY 4.0)
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  metricsRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  metricItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metricVal: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  secTitle: { fontSize: 15 },
  hourBox: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: "center",
    gap: 4,
    minWidth: 64,
  },
  dayRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
});
