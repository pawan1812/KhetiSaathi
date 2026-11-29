import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, RefreshControl, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Tractor, MapPin, Phone, Map as MapIcon, Wrench } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { OsmMapModal } from "../src/components/ui/OsmMapModal";
import { fetchChcCentres } from "../src/services/dataSyncService";

export default function ChcRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const [mapVisible, setMapVisible] = useState(false);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["chc-centres"],
    queryFn: fetchChcCentres,
  });

  const centres = data?.centres || [];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "अवजारे बँक (CHC)" : "Custom Hiring Centres"}
        subtitle="SMAM & PoCRA Machinery Rental"
        onBack={() => router.back()}
        rightAction={
          <TouchableOpacity
            onPress={() => setMapVisible(true)}
            style={[styles.mapChip, { backgroundColor: palette.primary }]}
          >
            <MapIcon size={16} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
      >
        <PremiumCard padding={14} style={{ backgroundColor: palette.warningBg, borderColor: palette.warning, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Wrench size={16} color={palette.warning} />
            <StatusPill label="Future Online Booking Under Development" tone="warning" />
          </View>
          <Text style={{ fontSize: 12, color: palette.text, lineHeight: 18 }}>
            {language === "mr"
              ? "ऑनलाइन स्लॉट बुकिंग काम प्रगतीपथावर आहे. तुम्ही खालील केंद्रांशी थेट संपर्क साधू शकता."
              : "Online slot reservation is under active PoCRA/SMAM integration. Call operators directly below."}
          </Text>
        </PremiumCard>

        {centres.map((c) => (
          <PremiumCard key={c.id} padding={16} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <StatusPill label={`${c.district} • ${c.distanceKm} km`} tone="olive" />
              <Tractor size={18} color={palette.primary} />
            </View>
            <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>{c.name}</Text>
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>
              <MapPin size={12} color={palette.textMuted} /> {c.village}, {c.taluka}
            </Text>

            <View style={{ gap: 6 }}>
              {c.machinery.map((m, idx) => (
                <View key={idx} style={[styles.machRow, { backgroundColor: palette.surfaceMuted }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12.5, color: palette.text, fontFamily: font("bold") }}>{m.type}</Text>
                    <Text style={{ fontSize: 11, color: palette.textMuted }}>{m.model}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                    ₹{m.hourlyRate}/hr • ₹{m.dailyRate}/day
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${c.phone.replace(/[^0-9]/g, "")}`)}
              style={[styles.callBtn, { backgroundColor: palette.primary }]}
            >
              <Phone size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>
                Call {c.contactPerson}
              </Text>
            </TouchableOpacity>
          </PremiumCard>
        ))}
      </ScrollView>

      <OsmMapModal
        visible={mapVisible}
        onClose={() => setMapVisible(false)}
        title="Custom Hiring Centres (CHC)"
        markers={centres.map((c) => ({
          id: c.id,
          title: c.name,
          subtitle: `${c.taluka}, ${c.district}`,
          lat: c.lat,
          lon: c.lng,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  mapChip: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  machRow: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 12 },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: 12,
    gap: 8,
  },
});
