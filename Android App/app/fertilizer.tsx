import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FlaskConical, ShieldAlert, CheckCircle2 } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { calculateFertilizerApi } from "../src/services/dataSyncService";

export default function FertilizerCalculatorRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);

  const [cropId, setCropId] = useState("cotton");
  const [area, setArea] = useState("4");
  const [areaUnit, setAreaUnit] = useState<"acre" | "hectare" | "guntha">("acre");
  const [productOption, setProductOption] = useState<"nano_package" | "conventional" | "ssp_package">("nano_package");
  const [ph, setPh] = useState("7.4");
  const [nVal, setNVal] = useState("210");
  const [pVal, setPVal] = useState("18");
  const [kVal, setKVal] = useState("260");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleCalculate = async () => {
    setLoading(true);
    const numArea = Math.max(0.5, parseFloat(area) || 1);
    const res = await calculateFertilizerApi({
      cropId,
      area: numArea,
      areaUnit,
      productOption,
      soilTest: {
        hasSoilReport: true,
        ph: parseFloat(ph) || 7.2,
        ec: 0.45,
        oc: 0.52,
        n: parseFloat(nVal) || 210,
        p: parseFloat(pVal) || 18,
        k: parseFloat(kVal) || 250,
        zinc: 0.55,
      },
    });
    setLoading(false);

    if (res.ok && res.data?.result) {
      setResult(res.data.result);
    } else {
      // Deterministic offline computation matching KrishiAI/src/lib/fertilizerEngine.ts
      const acres = areaUnit === "hectare" ? numArea * 2.47 : areaUnit === "guntha" ? numArea / 40 : numArea;
      const npkMap: Record<string, { n: number; p: number; k: number }> = {
        cotton: { n: 40, p: 20, k: 20 },
        soybean: { n: 12, p: 24, k: 12 },
        onion: { n: 40, p: 20, k: 25 },
        wheat: { n: 48, p: 24, k: 16 },
        sugarcane: { n: 100, p: 45, k: 45 },
      };
      const base = npkMap[cropId] || { n: 35, p: 20, k: 20 };
      const ureaKg = Math.round(acres * base.n * 2.17);
      const dapKg = Math.round(acres * base.p * 2.17);
      const mopKg = Math.round(acres * base.k * 1.67);
      const sspKg = Math.round(acres * base.p * 6.25);
      const zincKg = Math.round(acres * 10);
      const fymTonnes = Math.round(acres * 4);
      setResult({
        convertedAcres: Math.round(acres * 10) / 10,
        adjustedNPKTotal: {
          n: Math.round(acres * base.n),
          p: Math.round(acres * base.p),
          k: Math.round(acres * base.k),
        },
        productsRequired: [
          {
            name: productOption === "nano_package" ? "IFFCO Nano Urea (500ml)" : "Urea (45kg bags)",
            quantity: productOption === "nano_package" ? Math.ceil(acres * 2) : ureaKg,
            unit: productOption === "nano_package" ? "bottles" : "kg",
            estimatedCost: productOption === "nano_package" ? Math.ceil(acres * 2) * 225 : Math.ceil(ureaKg / 45) * 266,
          },
          {
            name: productOption === "ssp_package" ? "Single Super Phosphate (SSP)" : "DAP (18-46-0)",
            quantity: productOption === "ssp_package" ? sspKg : dapKg,
            unit: "kg",
            estimatedCost: Math.ceil((productOption === "ssp_package" ? sspKg : dapKg) / 50) * (productOption === "ssp_package" ? 450 : 1350),
          },
          { name: "MOP (Muriate of Potash)", quantity: mopKg, unit: "kg", estimatedCost: Math.ceil(mopKg / 50) * 1700 },
          { name: "Zinc Sulphate (21%)", quantity: zincKg, unit: "kg", estimatedCost: zincKg * 75 },
          { name: "Well-rotten FYM (शेणखत)", quantity: fymTonnes, unit: "tonnes", estimatedCost: fymTonnes * 1200 },
        ],
        offlineMode: true,
      });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "अचूक खत कॅल्क्युलेटर" : "Precision Fertilizer Engine"}
        subtitle="Urea • DAP • MOP • SSP • Zinc • FYM"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <PremiumCard padding={16} style={{ gap: 12 }}>
          <Text style={[styles.label, { color: palette.text, fontFamily: font("bold") }]}>
            {language === "mr" ? "पीक निवडा:" : "Select Crop:"}
          </Text>
          <FilterChipRow
            selectedId={cropId}
            onSelect={setCropId}
            options={[
              { id: "cotton", label: "Cotton" },
              { id: "soybean", label: "Soybean" },
              { id: "onion", label: "Onion" },
              { id: "wheat", label: "Wheat" },
              { id: "sugarcane", label: "Sugarcane" },
            ]}
          />

          <View style={styles.row2}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.smallLabel, { color: palette.textSecondary }]}>Area</Text>
              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                keyboardType="numeric"
                value={area}
                onChangeText={setArea}
              />
            </View>
            <View style={{ flex: 1.5, gap: 4 }}>
              <Text style={[styles.smallLabel, { color: palette.textSecondary }]}>Unit</Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {(["acre", "hectare", "guntha"] as const).map((u) => (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setAreaUnit(u)}
                    style={[
                      styles.unitPill,
                      { backgroundColor: areaUnit === u ? palette.primary : palette.surfaceMuted },
                    ]}
                  >
                    <Text style={{ fontSize: 11, color: areaUnit === u ? "#FFFFFF" : palette.text }}>
                      {u}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={[styles.label, { color: palette.text, fontFamily: font("bold") }]}>
            {language === "mr" ? "माती परीक्षण मूल्ये (ऐच्छिक):" : "Soil Test Values (N, P, K kg/ha & pH):"}
          </Text>
          <View style={styles.row4}>
            {[
              { label: "pH", val: ph, set: setPh },
              { label: "N", val: nVal, set: setNVal },
              { label: "P", val: pVal, set: setPVal },
              { label: "K", val: kVal, set: setKVal },
            ].map((f) => (
              <View key={f.label} style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>{f.label}</Text>
                <TextInput
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  keyboardType="numeric"
                  value={f.val}
                  onChangeText={f.set}
                />
              </View>
            ))}
          </View>

          <FilterChipRow
            selectedId={productOption}
            onSelect={(v) => setProductOption(v as any)}
            options={[
              { id: "nano_package", label: "IFFCO Nano Saving" },
              { id: "ssp_package", label: "SSP + Sulphur" },
              { id: "conventional", label: "Conventional DAP" },
            ]}
          />

          <PrimaryButton
            title={language === "mr" ? "खतांचे प्रमाण मोजा" : "Compute Fertilizer Plan"}
            onPress={handleCalculate}
            loading={loading}
            icon={<FlaskConical size={17} color="#FFFFFF" />}
            fullWidth
          />
        </PremiumCard>

        {result ? (
          <PremiumCard padding={18} style={{ gap: 12 }}>
            <Text style={[styles.label, { color: palette.text, fontFamily: font("extraBold") }]}>
              {language === "mr"
                ? `शिफारस केलेली मात्रा (${result.convertedAcres} एकर):`
                : `Calculated Schedule (${result.convertedAcres} Acres):`}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={[styles.npkBox, { backgroundColor: palette.surfaceElevated }]}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>N (नत्र)</Text>
                <Text style={{ fontSize: 16, color: palette.primary, fontFamily: font("bold") }}>
                  {result.adjustedNPKTotal?.n ?? 0} kg
                </Text>
              </View>
              <View style={[styles.npkBox, { backgroundColor: palette.surfaceElevated }]}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>P (स्फुरद)</Text>
                <Text style={{ fontSize: 16, color: palette.primary, fontFamily: font("bold") }}>
                  {result.adjustedNPKTotal?.p ?? 0} kg
                </Text>
              </View>
              <View style={[styles.npkBox, { backgroundColor: palette.surfaceElevated }]}>
                <Text style={{ fontSize: 11, color: palette.textMuted }}>K (पालाश)</Text>
                <Text style={{ fontSize: 16, color: palette.primary, fontFamily: font("bold") }}>
                  {result.adjustedNPKTotal?.k ?? 0} kg
                </Text>
              </View>
            </View>

            {(result.productsRequired || []).map((p: any, idx: number) => (
              <View key={idx} style={[styles.prodRow, { backgroundColor: palette.surfaceMuted }]}>
                <CheckCircle2 size={16} color={palette.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, color: palette.text, fontFamily: font("bold") }}>{p.name}</Text>
                  <Text style={{ fontSize: 11, color: palette.textSecondary }}>
                    Qty: {p.quantity} {p.unit}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, color: palette.primary, fontFamily: font("bold") }}>
                  ₹{(p.estimatedCost || 0).toLocaleString()}
                </Text>
              </View>
            ))}

            <View style={[styles.warnBox, { backgroundColor: palette.warningBg, borderColor: palette.warning }]}>
              <ShieldAlert size={15} color={palette.warning} />
              <Text style={{ flex: 1, fontSize: 11, color: palette.text }}>
                Advisory estimate based on ICAR/MPKV standards. Confirm soil-specific amendments with your local Agriculture Officer or KVK (1800-180-1551).
              </Text>
            </View>
          </PremiumCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  label: { fontSize: 14 },
  smallLabel: { fontSize: 11 },
  row2: { flexDirection: "row", gap: 10, alignItems: "flex-end" },
  row4: { flexDirection: "row", gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  unitPill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  npkBox: { flex: 1, padding: 10, borderRadius: 12, alignItems: "center" },
  prodRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, gap: 10 },
  warnBox: { flexDirection: "row", padding: 12, borderRadius: 12, borderWidth: 1, gap: 8, alignItems: "center" },
});
