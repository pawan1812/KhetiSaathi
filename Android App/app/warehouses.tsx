import React, { useState } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Linking, RefreshControl, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, Phone, ShieldCheck } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { StatusPill } from "../src/components/ui/StatusPill";
import { OfflineBanner } from "../src/components/ui/OfflineBanner";
import { fetchWarehouses } from "../src/services/dataSyncService";

export default function WarehousesRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["warehouses"],
    queryFn: fetchWarehouses,
  });

  const list = (data?.warehouses || []).filter((w) => {
    const matchType = type === "All" || w.type === type;
    const matchSearch =
      !search.trim() ||
      `${w.name} ${w.district} ${w.taluka}`.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "गोदामे व शीतगृह" : "Warehouses & Storage"}
        subtitle="MSWC • WDRA e-NWR 70% Pledge Eligible"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
      >
        <OfflineBanner onRetry={refetch} />

        <PremiumCard variant="elevated" padding={14} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <ShieldCheck size={22} color={palette.primary} />
          <Text style={{ flex: 1, fontSize: 12, color: palette.text, lineHeight: 18 }}>
            {language === "mr"
              ? "WDRA मान्यताप्राप्त गोदामात शेतमाल ठेवल्यास e-NWR पावतीवर बँकेकडून ७०% तारण कर्ज मिळते."
              : "Store crops in WDRA-accredited warehouses and unlock up to 70% pledge credit against e-NWR receipts."}
          </Text>
        </PremiumCard>

        <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Search size={18} color={palette.textMuted} />
          <TextInput
            style={{ flex: 1, color: palette.text, fontSize: 14 }}
            placeholder="Search district or warehouse..."
            placeholderTextColor={palette.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <FilterChipRow
          selectedId={type}
          onSelect={setType}
          options={[
            { id: "All", label: "All Types" },
            { id: "Dry Warehouse", label: "Dry Warehouse" },
            { id: "Cold Storage", label: "Cold Storage" },
            { id: "Grain Silo", label: "Grain Silo" },
          ]}
        />

        {list.map((w) => {
          const pct = Math.round((w.availableCapacityMT / w.totalCapacityMT) * 100);
          return (
            <PremiumCard key={w.id} padding={16} style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <StatusPill label={`${w.accreditedBy} Accredited`} tone="olive" />
                <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                  ₹{w.ratesPerQuintalPerMonth}/qtl/mo
                </Text>
              </View>

              <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>{w.name}</Text>
              <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                <MapPin size={13} color={palette.textMuted} />
                <Text style={{ fontSize: 12, color: palette.textSecondary, flex: 1 }}>{w.address}</Text>
              </View>

              <View style={[styles.capBox, { backgroundColor: palette.surfaceMuted }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, color: palette.textSecondary }}>Available Space</Text>
                  <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                    {w.availableCapacityMT.toLocaleString()} / {w.totalCapacityMT.toLocaleString()} MT ({pct}%)
                  </Text>
                </View>
                <View style={[styles.track, { backgroundColor: palette.border }]}>
                  <View style={[styles.fill, { width: `${Math.min(100, pct)}%`, backgroundColor: palette.success }]} />
                </View>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 11, color: palette.textMuted, flex: 1 }}>{w.contactPerson}</Text>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${w.phone.replace(/[^0-9]/g, "")}`)}
                  style={[styles.callBtn, { backgroundColor: palette.primary }]}
                >
                  <Phone size={14} color="#FFFFFF" />
                  <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>Call</Text>
                </TouchableOpacity>
              </View>
            </PremiumCard>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  capBox: { padding: 10, borderRadius: 12 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
});
