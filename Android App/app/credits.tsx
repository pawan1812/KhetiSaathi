import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "../src/theme";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";

export default function CreditsRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();

  const items = [
    { title: "Weather Intelligence", body: "Weather data by Open-Meteo.com under CC BY 4.0 license." },
    { title: "Maps & Geocoding", body: "Map data © OpenStreetMap contributors (ODbL 1.0) rendered via Leaflet (BSD-2-Clause)." },
    { title: "Icons & Vector Graphics", body: "Lucide Icons (ISC License), React Native SVG (MIT), and original KhetiSaathi vector illustrations." },
    { title: "Typography", body: "Manrope & Noto Sans Devanagari Google Fonts under SIL Open Font License 1.1." },
    { title: "Market & Scheme References", body: "Agmarknet / MSAMB reference schemas, PM-KISAN, PMFBY, MahaDBT, PoCRA, ICAR, MPKV Rahuri & PDKV Akola guidelines." },
    { title: "Open-Source Runtime Stack", body: "React Native, Expo SDK 58, Expo Router, TanStack Query, Zustand, Gifted Charts (MIT), Firebase Client SDK (Apache-2.0)." },
  ];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title="Data Sources & Credits"
        subtitle="Open-Source Attribution & Compliance"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {items.map((it) => (
          <PremiumCard key={it.title} padding={16} style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>{it.title}</Text>
            <Text style={{ fontSize: 12.5, color: palette.textSecondary, lineHeight: 19 }}>{it.body}</Text>
          </PremiumCard>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
});
