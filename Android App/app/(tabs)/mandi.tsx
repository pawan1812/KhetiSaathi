import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Linking,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { BarChart } from "react-native-gifted-charts";
import {
  Search,
  MapPin,
  Phone,
  TrendingUp,
  TrendingDown,
  Map as MapIcon,
  BellPlus,
  RefreshCw,
} from "lucide-react-native";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";
import { PremiumCard } from "../../src/components/ui/PremiumCard";
import { StatusPill } from "../../src/components/ui/StatusPill";
import { FilterChipRow } from "../../src/components/ui/FilterChipRow";
import { OfflineBanner } from "../../src/components/ui/OfflineBanner";
import { OsmMapModal } from "../../src/components/ui/OsmMapModal";
import { fetchLiveMandiPrices } from "../../src/services/dataSyncService";
import { formatLastUpdated } from "../../src/services/offlineCache";
import { apiFetch } from "../../src/services/apiClient";
import {
  ALL_13_COMMODITIES,
  MSP_BENCHMARKS,
  getMandisSortedByDistance,
} from "../../src/constants/mandiData";

export default function MandiTabScreen() {
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const user = useAppStore((s) => s.user);

  const [selectedCrop, setSelectedCrop] = useState("all");
  const [search, setSearch] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({ lat: 21.1458, lon: 79.0882 });
  const [mapVisible, setMapVisible] = useState(false);
  const [alertStatus, setAlertStatus] = useState<string>("");

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["mandi-live"],
    queryFn: async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === "granted") {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        }
      } catch {}
      return fetchLiveMandiPrices();
    },
  });

  const sortedMandis = useMemo(() => {
    const base = data?.mandis || [];
    const sorted = getMandisSortedByDistance(coords.lat, coords.lon, base);
    return sorted.filter((m) => {
      const mName = `${m.name.en} ${m.name.mr} ${m.district} ${m.state}`.toLowerCase();
      const matchSearch = !search.trim() || mName.includes(search.toLowerCase());
      const matchCrop =
        selectedCrop === "all" ||
        m.commodities.some(
          (c) =>
            c.id.toLowerCase() === selectedCrop ||
            (selectedCrop === "orange" && c.id.toLowerCase() === "citrus")
        );
      return matchSearch && matchCrop;
    });
  }, [data?.mandis, coords, search, selectedCrop]);

  const chartBars = useMemo(() => {
    const key = selectedCrop === "all" ? "soybean" : selectedCrop;
    const mspVal = MSP_BENCHMARKS[key] || 4892;
    const matchedMandiRates: { label: string; value: number; frontColor: string }[] = [
      { label: "MSP", value: mspVal, frontColor: palette.sand },
    ];
    sortedMandis.slice(0, 4).forEach((m) => {
      const comm = m.commodities.find(
        (c) => c.id.toLowerCase() === key || (key === "orange" && c.id.toLowerCase() === "citrus")
      );
      if (comm) {
        matchedMandiRates.push({
          label: m.district.slice(0, 6),
          value: comm.modalPrice,
          frontColor: comm.modalPrice >= mspVal ? palette.success : palette.warning,
        });
      }
    });
    return matchedMandiRates;
  }, [sortedMandis, selectedCrop, palette]);

  const handleSetPriceAlert = async (cropName: string, currentPrice: number) => {
    const targetPrice = Math.round(currentPrice * 1.05);
    const res = await apiFetch("/api/user/alerts", {
      method: "POST",
      body: JSON.stringify({
        uid: user?.uid || "user-001",
        crop: cropName,
        targetPrice,
        currentPrice,
        mandi: sortedMandis[0]?.name.en || "APMC Mandi",
      }),
    });
    setAlertStatus(
      res.ok
        ? `Alert active for ${cropName} at ₹${targetPrice}/qtl`
        : "Saved locally (connect to sync server alerts)"
    );
  };

  const topPad = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12) + 4;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad, paddingBottom: 28 + Math.max(insets.bottom, 8) }]}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />
        }
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
              {language === "mr" ? "बाजारभाव व जवळची मंडी" : language === "hi" ? "ताजा मंडी भाव" : "APMC Mandi Intelligence"}
            </Text>
            <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
              Agmarknet / MSAMB • {formatLastUpdated(data?.updatedAt, language)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setMapVisible(true)}
            style={[styles.mapBtn, { backgroundColor: palette.primary }]}
          >
            <MapIcon size={17} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontFamily: font("bold") }}>Map</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => refetch()}
            style={[styles.refreshBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <RefreshCw size={17} color={palette.primary} />
          </TouchableOpacity>
        </View>

        <OfflineBanner onRetry={refetch} />

        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Search size={18} color={palette.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: palette.text, fontFamily: font("regular") }]}
            placeholder={language === "mr" ? "मंडी किंवा जिल्हा शोधा..." : "Search APMC or district..."}
            placeholderTextColor={palette.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* All 13 Commodity Chips */}
        <FilterChipRow
          options={ALL_13_COMMODITIES.map((c) => ({ id: c.id, label: c[language] || c.en }))}
          selectedId={selectedCrop}
          onSelect={setSelectedCrop}
        />

        {alertStatus ? (
          <StatusPill label={alertStatus} tone="success" />
        ) : null}

        {/* MSP vs Market Price Gifted Chart */}
        {chartBars.length > 1 ? (
          <PremiumCard padding={16} style={{ gap: 10 }}>
            <View style={styles.chartHeader}>
              <Text style={[styles.chartTitle, { color: palette.text, fontFamily: font("bold") }]}>
                {language === "mr"
                  ? "हमीभाव (MSP) विरुद्ध आजचे बाजारभाव (₹/क्विंटल)"
                  : "MSP vs Live Market Comparison (₹/qtl)"}
              </Text>
            </View>
            <BarChart
              data={chartBars}
              barWidth={30}
              spacing={20}
              roundedTop
              hideRules
              xAxisThickness={1}
              yAxisThickness={0}
              xAxisColor={palette.border}
              xAxisLabelTextStyle={{ color: palette.textSecondary, fontSize: 10 }}
              yAxisTextStyle={{ color: palette.textMuted, fontSize: 10 }}
              noOfSections={3}
              height={130}
              isAnimated
            />
          </PremiumCard>
        ) : null}

        {/* Mandis List */}
        <View style={{ gap: 12 }}>
          {sortedMandis.map((mandi, index) => {
            const comms =
              selectedCrop === "all"
                ? mandi.commodities
                : mandi.commodities.filter(
                    (c) =>
                      c.id.toLowerCase() === selectedCrop ||
                      (selectedCrop === "orange" && c.id.toLowerCase() === "citrus")
                  );

            return (
              <PremiumCard key={mandi.id} padding={16} style={{ gap: 10 }}>
                <View style={styles.mandiTop}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      {index === 0 ? (
                        <StatusPill label={language === "mr" ? "सर्वात जवळ" : "Nearest"} tone="olive" />
                      ) : null}
                      {mandi.distanceKm !== undefined ? (
                        <StatusPill label={`${mandi.distanceKm} km`} tone="neutral" icon={<MapPin size={11} color={palette.textSecondary} />} />
                      ) : null}
                    </View>
                    <Text style={[styles.mandiName, { color: palette.text, fontFamily: font("bold") }]}>
                      {mandi.name[language] || mandi.name.en}
                    </Text>
                    <Text style={[styles.mandiLoc, { color: palette.textSecondary, fontFamily: font("regular") }]}>
                      {mandi.district}, {mandi.state}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${mandi.phone.replace(/[^0-9]/g, "")}`)}
                    style={[styles.callChip, { backgroundColor: palette.surfaceElevated }]}
                  >
                    <Phone size={15} color={palette.primary} />
                  </TouchableOpacity>
                </View>

                <View style={{ gap: 8 }}>
                  {comms.map((c) => {
                    const msp = c.msp || MSP_BENCHMARKS[c.id.toLowerCase()] || 0;
                    const aboveMsp = msp > 0 && c.modalPrice >= msp;
                    return (
                      <View
                        key={c.id}
                        style={[styles.commRow, { backgroundColor: palette.surfaceMuted }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.commName, { color: palette.text, fontFamily: font("bold") }]}>
                            {c.name[language] || c.name.en}
                          </Text>
                          <Text style={[styles.commMeta, { color: palette.textMuted, fontFamily: font("regular") }]}>
                            Min ₹{c.minPrice} • Max ₹{c.maxPrice} • {c.arrivalsQtl} qtl
                          </Text>
                          {msp > 0 ? (
                            <Text
                              style={{
                                fontSize: 10,
                                marginTop: 2,
                                color: aboveMsp ? palette.success : palette.warning,
                                fontFamily: font("bold"),
                              }}
                            >
                              MSP ₹{msp} ({aboveMsp ? "Above MSP" : "Below MSP"})
                            </Text>
                          ) : null}
                        </View>

                        <View style={{ alignItems: "flex-end", gap: 4 }}>
                          <Text style={[styles.modalPrice, { color: palette.primary, fontFamily: font("extraBold") }]}>
                            ₹{c.modalPrice}
                          </Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            {c.trend === "up" ? (
                              <TrendingUp size={13} color={palette.success} />
                            ) : (
                              <TrendingDown size={13} color={palette.error} />
                            )}
                            <TouchableOpacity
                              onPress={() => handleSetPriceAlert(c.name.en, c.modalPrice)}
                              style={[styles.alertBtn, { backgroundColor: palette.surface }]}
                            >
                              <BellPlus size={13} color={palette.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </PremiumCard>
            );
          })}
        </View>
      </ScrollView>

      <OsmMapModal
        visible={mapVisible}
        onClose={() => setMapVisible(false)}
        title={language === "mr" ? "APMC बाजार समित्या नकाशा" : "APMC Mandi Locations"}
        centerLat={coords.lat}
        centerLon={coords.lon}
        markers={sortedMandis.map((m) => ({
          id: m.id,
          title: m.name.en,
          subtitle: `${m.district}, ${m.state} (${m.distanceKm ?? "-"} km)`,
          lat: m.latitude,
          lon: m.longitude,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 28, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 22 },
  sub: { fontSize: 12, marginTop: 2 },
  mapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 12,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chartHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chartTitle: { fontSize: 13 },
  mandiTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  mandiName: { fontSize: 15 },
  mandiLoc: { fontSize: 12, marginTop: 2 },
  callChip: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  commRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    gap: 10,
  },
  commName: { fontSize: 13 },
  commMeta: { fontSize: 11, marginTop: 2 },
  modalPrice: { fontSize: 17, fontVariant: ["tabular-nums"] },
  alertBtn: { padding: 5, borderRadius: 8 },
});
