import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import * as Speech from "expo-speech";
import { CheckCircle2, FileCheck } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { fetchUserCrops } from "../src/services/dataSyncService";
import { formatINR } from "../src/utils/formatCurrency";

export default function LoansRoute() {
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

  const activeCrops = (cropsData?.crops || []).filter((c) => c.status !== "archived");
  const acresFromDb = activeCrops.reduce((sum, c) => {
    const a = Number(c.area) || 0;
    return sum + (c.areaUnit === "hectare" ? a * 2.471 : c.areaUnit === "guntha" ? a / 40 : a);
  }, 0);
  const acres = acresFromDb > 0 ? Math.round(acresFromDb * 10) / 10 : user?.acres || 5;
  const cropNames =
    activeCrops.length > 0
      ? activeCrops.map((c) => c.cropName.split(" ")[0])
      : user?.crops || ["Wheat", "Cotton"];

  const potentialLimit = Math.max(150000, Math.round(acres * 38000));

  const [loanAmount, setLoanAmount] = useState(Math.min(300000, potentialLimit));
  const [tenureMonths, setTenureMonths] = useState(12);
  const [subvention, setSubvention] = useState(true);

  const rate = subvention && loanAmount <= 300000 ? 0 : 4.0;
  const emi =
    rate === 0
      ? Math.round(loanAmount / tenureMonths)
      : Math.round(
          (loanAmount * (rate / 1200) * Math.pow(1 + rate / 1200, tenureMonths)) /
            (Math.pow(1 + rate / 1200, tenureMonths) - 1)
        );
  const totalInterest = Math.max(0, emi * tenureMonths - loanAmount);

  const speakLoan = () => {
    Speech.stop();
    Speech.speak(
      language === "mr"
        ? `तुमच्या ${acres} एकर शेतीसाठी संभाव्य पीक कर्ज मर्यादा ${potentialLimit} रुपये आहे. ३ लाख रुपयांपर्यंत वेळेत परतफेड केल्यास शून्य टक्के व्याज दर लागू होतो.`
        : `Your crop loan eligibility for ${acres} acres is ${formatINR(potentialLimit)}. Crop loans up to ₹3,00,000 qualify for 0% interest on prompt repayment.`,
      { language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN", rate: 0.9 }
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "किसान कर्ज केंद्र (KCC)" : "Farmer Loan Center"}
        subtitle={`${acres} Acres • ${cropNames.join(", ")}`}
        onBack={() => router.back()}
        onSpeak={speakLoan}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 10) }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <PremiumCard variant="olive" padding={18} style={{ gap: 10 }}>
          <StatusPill label="Dr. Punjabrao Deshmukh 0% Interest" tone="success" />
          <Text style={{ color: "#E8EDDF", fontSize: 12 }}>
            Calculated Scale of Finance Limit ({acres} Acres)
          </Text>
          <Text style={{ color: "#FFFFFF", fontSize: 28, fontFamily: font("extraBold") }}>
            {formatINR(potentialLimit)}
          </Text>
          <Text style={{ color: "#E8EDDF", fontSize: 11.5 }}>
            Zero Collateral RBI Limit: ₹1,60,000 • 0% Effective Interest up to ₹3,00,000
          </Text>
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 12 }}>
          <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>
            {language === "mr" ? "कर्ज EMI कॅल्क्युलेटर" : "Interactive KCC EMI Calculator"}
          </Text>

          <Text style={{ fontSize: 12, color: palette.textSecondary }}>
            Amount: {formatINR(loanAmount)}
          </Text>
          <View style={styles.rowWrap}>
            {[50000, 100000, 160000, 200000, 300000].map((amt) => (
              <TouchableOpacity
                key={amt}
                onPress={() => setLoanAmount(amt)}
                style={[
                  styles.pill,
                  { backgroundColor: loanAmount === amt ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 12, color: loanAmount === amt ? "#FFFFFF" : palette.text }}>
                  {formatINR(amt)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ fontSize: 12, color: palette.textSecondary }}>
            Tenure: {tenureMonths} Months
          </Text>
          <View style={styles.rowWrap}>
            {[6, 12, 18, 24, 36].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setTenureMonths(m)}
                style={[
                  styles.pill,
                  { backgroundColor: tenureMonths === m ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 12, color: tenureMonths === m ? "#FFFFFF" : palette.text }}>
                  {m}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            onPress={() => setSubvention(!subvention)}
            style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
          >
            <CheckCircle2 size={18} color={subvention ? palette.success : palette.textMuted} />
            <Text style={{ fontSize: 12, color: palette.text }}>
              Apply 0% Timely Repayment Subvention (≤ ₹3,00,000)
            </Text>
          </TouchableOpacity>

          <View style={[styles.resultBox, { backgroundColor: palette.surfaceElevated }]}>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 11, color: palette.textSecondary }}>Monthly EMI</Text>
              <Text style={{ fontSize: 18, color: palette.text, fontFamily: font("extraBold") }}>
                {formatINR(emi)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 11, color: palette.textSecondary }}>Total Interest</Text>
              <Text
                style={{
                  fontSize: 18,
                  color: totalInterest === 0 ? palette.success : palette.warning,
                  fontFamily: font("extraBold"),
                }}
              >
                {totalInterest === 0 ? "₹0 (0%)" : formatINR(totalInterest)}
              </Text>
            </View>
          </View>
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 8 }}>
          <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
            Required Documents Checklist
          </Text>
          {[
            "Aadhaar Card (Mobile linked)",
            "Digital 7/12 & 8A Land Extract",
            "Bank Passbook Copy",
            "Crop Sowing Declaration (पीक पेरा)",
          ].map((doc, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <FileCheck size={15} color={palette.success} />
              <Text style={{ fontSize: 12.5, color: palette.textSecondary }}>{doc}</Text>
            </View>
          ))}
        </PremiumCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  resultBox: { flexDirection: "row", padding: 14, borderRadius: 14 },
});
