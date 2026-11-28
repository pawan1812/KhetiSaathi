import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Linking,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { WAREHOUSE_DIRECTORY, WarehouseItem } from "../constants/agriServicesData";
import { Language } from "../constants/translations";

interface WarehouseScreenProps {
  language: Language;
  onBack: () => void;
}

export default function WarehouseScreen({ language, onBack }: WarehouseScreenProps) {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string>("All");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");

  const districts = ["All", "Nashik", "Nagpur", "Wardha", "Pune"];
  const types = ["All", "Dry Warehouse", "Cold Storage", "Grain Silo"];

  const filtered = WAREHOUSE_DIRECTORY.filter((w) => {
    const matchSearch =
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.district.toLowerCase().includes(search.toLowerCase()) ||
      w.taluka.toLowerCase().includes(search.toLowerCase());
    const matchType = selectedType === "All" || w.type === selectedType;
    const matchDist = selectedDistrict === "All" || w.district === selectedDistrict;
    return matchSearch && matchType && matchDist;
  });

  const speakGuide = () => {
    try {
      const msg =
        language === "mr"
          ? "महाराष्ट्र वखार महामंडळ आणि डब्ल्यूडीआरए मान्यताप्राप्त शासकीय गोदामे येथे उपलब्ध आहेत. ई-एनडब्ल्यूआर पावतीवर बँकेकडून ७० टक्के तत्काळ तारण कर्ज मिळते."
          : language === "hi"
          ? "एमएसडब्ल्यूसी एवं डब्ल्यूडीआरए प्रमाणित सरकारी अनाज गोदाम उपलब्ध हैं। ई-एनडब्ल्यूआर रसीद पर 70% तक बैंक बंधक लोन मिलता है।"
          : "Certified MSWC and WDRA accredited government warehouses. Get up to 70% instant bank pledge loan against e-NWR warehouse receipts.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/[^0-9]/g, "")}`);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>
            {language === "mr" ? "मागे" : language === "hi" ? "पीछे" : "Back"}
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {language === "mr" ? "गोदामे व शीतगृह" : language === "hi" ? "गोदाम एवं शीतगृह" : "Warehouses & Cold Storage"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakGuide} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#22c55e" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* e-NWR Pledge Loan Banner */}
        <View style={styles.loanBanner}>
          <View style={styles.loanBannerIcon}>
            <Ionicons name="shield-checkmark" size={24} color="#22c55e" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.loanBannerTitle}>
              {language === "mr" ? "e-NWR ७०% तारण कर्ज सुविधा" : language === "hi" ? "e-NWR 70% बंधक लोन सुविधा" : "WDRA e-NWR 70% Pledge Loan"}
            </Text>
            <Text style={styles.loanBannerText}>
              {language === "mr"
                ? "भाव पाडून विकण्याऐवजी शेतमाल शासकीय गोदामात ठेवा आणि ७०% तारण कर्ज मिळवा."
                : "Store produce in certified warehouses and avail up to 70% post-harvest credit."}
            </Text>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#94a3b8" />
          <TextInput
            style={styles.searchInput}
            placeholder={language === "mr" ? "गोदाम किंवा जिल्हा शोधा..." : "Search warehouse or district..."}
            placeholderTextColor="#64748b"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* District Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {districts.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.filterChip, selectedDistrict === d && styles.filterChipActive]}
              onPress={() => setSelectedDistrict(d)}
            >
              <Text style={[styles.filterChipText, selectedDistrict === d && styles.filterChipTextActive]}>
                {d === "All" ? (language === "mr" ? "सर्व जिल्हे" : "All Districts") : d}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Type Filter Chips */}
        <View style={styles.typeWrap}>
          {types.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typePill, selectedType === t && styles.typePillActive]}
              onPress={() => setSelectedType(t)}
            >
              <Text style={[styles.typePillText, selectedType === t && styles.typePillTextActive]}>
                {t === "All" ? "All Types" : t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Warehouse List */}
        <View style={styles.listSection}>
          <Text style={styles.resultCount}>
            {filtered.length} {language === "mr" ? "अधिकृत शासकीय गोदामे उपलब्ध" : "Accredited Warehouses Found"}
          </Text>

          {filtered.map((w) => {
            const availPct = Math.round((w.availableCapacityMT / w.totalCapacityMT) * 100);
            return (
              <View key={w.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardBadgeWrap}>
                    <Text style={styles.accreditBadge}>{w.accreditedBy} मान्यताप्राप्त</Text>
                    <Text style={styles.typeBadge}>{w.type}</Text>
                  </View>
                  <Text style={styles.rateTag}>₹{w.ratesPerQuintalPerMonth}/क्विं/महिना</Text>
                </View>

                <Text style={styles.whName}>{w.name}</Text>
                <Text style={styles.whAddress}>
                  <Ionicons name="location-outline" size={14} color="#94a3b8" /> {w.address}
                </Text>

                {/* Capacity Progress Bar */}
                <View style={styles.capacityBox}>
                  <View style={styles.capacityHeader}>
                    <Text style={styles.capacityLabel}>
                      {language === "mr" ? "उपलब्ध क्षमता:" : "Available Space:"}
                    </Text>
                    <Text style={styles.capacityValue}>
                      {w.availableCapacityMT.toLocaleString()} MT / {w.totalCapacityMT.toLocaleString()} MT ({availPct}%)
                    </Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressBar, { width: `${Math.min(100, availPct)}%` }]} />
                  </View>
                </View>

                {/* Amenities */}
                <View style={styles.amenitiesWrap}>
                  {w.amenities.map((a, i) => (
                    <Text key={i} style={styles.amenityChip}>✓ {a}</Text>
                  ))}
                </View>

                {/* Contact & Call Action */}
                <View style={styles.cardBottom}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mgrLabel}>व्यवस्थापक:</Text>
                    <Text style={styles.mgrName}>{w.contactPerson}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => handleCall(w.phone)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={16} color="#ffffff" />
                    <Text style={styles.callBtnText}>
                      {language === "mr" ? "फोन करा" : "Call"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#06130d" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0a1f14",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1e3a2b",
    paddingTop: Platform.OS === "android" ? 35 : 12,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22c55e",
    gap: 4,
  },
  backBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "bold", flex: 1, marginHorizontal: 12 },
  audioBtn: {
    backgroundColor: "#13231a",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#22c55e40",
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  loanBanner: {
    flexDirection: "row",
    backgroundColor: "#0d2618",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22c55e40",
    gap: 12,
    marginBottom: 16,
  },
  loanBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  loanBannerTitle: { color: "#86efac", fontSize: 13, fontWeight: "bold" },
  loanBannerText: { color: "#cbd5e1", fontSize: 11, marginTop: 2, lineHeight: 16 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#101f16",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "android" ? 4 : 10,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    marginBottom: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: "#ffffff" },
  filterScroll: { marginBottom: 12 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: "#13231a",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  filterChipActive: { backgroundColor: "#22c55e", borderColor: "#22c55e" },
  filterChipText: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  filterChipTextActive: { color: "#052e16", fontWeight: "bold" },
  typeWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 16 },
  typePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "#16281e",
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  typePillActive: { borderColor: "#38bdf8", backgroundColor: "rgba(56, 189, 248, 0.15)" },
  typePillText: { color: "#94a3b8", fontSize: 11 },
  typePillTextActive: { color: "#38bdf8", fontWeight: "bold" },
  listSection: { gap: 14 },
  resultCount: { fontSize: 12, color: "#94a3b8", fontWeight: "600", marginBottom: 4 },
  card: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 10,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardBadgeWrap: { flexDirection: "row", gap: 6 },
  accreditBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    color: "#22c55e",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  typeBadge: {
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    color: "#38bdf8",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rateTag: { color: "#f59e0b", fontSize: 11, fontWeight: "bold" },
  whName: { color: "#ffffff", fontSize: 15, fontWeight: "bold", lineHeight: 20 },
  whAddress: { color: "#94a3b8", fontSize: 11, lineHeight: 16 },
  capacityBox: {
    backgroundColor: "#16281e",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  capacityHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  capacityLabel: { color: "#94a3b8", fontSize: 11 },
  capacityValue: { color: "#86efac", fontSize: 11, fontWeight: "bold" },
  progressTrack: { height: 6, backgroundColor: "#09130e", borderRadius: 3, overflow: "hidden" },
  progressBar: { height: "100%", backgroundColor: "#22c55e", borderRadius: 3 },
  amenitiesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  amenityChip: { color: "#cbd5e1", fontSize: 10, backgroundColor: "#13231a", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#1e3a2b",
  },
  mgrLabel: { color: "#64748b", fontSize: 10 },
  mgrName: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16a34a",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  callBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
});
