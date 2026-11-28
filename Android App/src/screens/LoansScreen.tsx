import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { getActiveFarmer } from "../services/authService";
import { Language } from "../constants/translations";

interface LoansScreenProps {
  language: Language;
  onBack: () => void;
}

export default function LoansScreen({ language, onBack }: LoansScreenProps) {
  const currentFarmer = getActiveFarmer();
  const acres = currentFarmer?.acres || 5;
  const crops = currentFarmer?.crops && currentFarmer.crops.length > 0 ? currentFarmer.crops : ["Cotton", "Soybean"];

  const potentialLimit = Math.max(150000, Math.round(acres * 38000));
  const [loanAmount, setLoanAmount] = useState<number>(Math.min(300000, potentialLimit));
  const [tenureMonths, setTenureMonths] = useState<number>(12);
  const [useSubvention, setUseSubvention] = useState<boolean>(true);

  const interestRate = useSubvention && loanAmount <= 300000 ? 0.0 : 4.0;

  // Monthly EMI calculation
  const emi = interestRate === 0
    ? Math.round(loanAmount / tenureMonths)
    : Math.round(
        (loanAmount * (interestRate / 1200) * Math.pow(1 + interestRate / 1200, tenureMonths)) /
        (Math.pow(1 + interestRate / 1200, tenureMonths) - 1)
      );

  const totalInterest = (emi * tenureMonths) - loanAmount;

  const speakGuide = () => {
    try {
      const msg =
        language === "mr"
          ? `डॉक्टर पंजाबराव देशमुख योजनेनुसार ३ लाख रुपयांपर्यंतच्या पीक कर्जावर वेळेत परतफेड केल्यास शून्य टक्के व्याज लागते. आपल्या ${acres} एकर शेतीनुसार संभाव्य मर्यादा ₹${potentialLimit.toLocaleString()} आहे.`
          : `Under Dr. Punjabrao Deshmukh scheme, crop loans up to 3 lakh have 0% net interest on prompt repayment. Your calculated credit limit is ₹${potentialLimit.toLocaleString()}.`;
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {}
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
          {language === "mr" ? "पीक कर्ज व वित्त (KCC)" : language === "hi" ? "फसल ऋण एवं केसीसी" : "Kisan Loans & Credit"}
        </Text>
        <TouchableOpacity style={styles.audioBtn} onPress={speakGuide} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#22c55e" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Dynamic Scale of Finance Banner */}
        <View style={styles.creditBanner}>
          <View style={styles.bannerTop}>
            <View>
              <Text style={styles.subventionPill}>डॉ. पंजाबराव देशमुख ०% व्याज योजना</Text>
              <Text style={styles.farmerName}>{currentFarmer?.name || "शेतकरी"}</Text>
              <Text style={styles.farmerLand}>
                {acres} एकर जमीन • मुख्य पिके: {crops.join(", ")}
              </Text>
            </View>
            <View style={styles.limitBox}>
              <Text style={styles.limitLabel}>संभाव्य मर्यादा:</Text>
              <Text style={styles.limitValue}>₹{potentialLimit.toLocaleString()}</Text>
            </View>
          </View>

          <View style={styles.bannerGrid}>
            <View style={styles.bannerStat}>
              <Text style={styles.statLabel}>व्याज दर (Net Rate)</Text>
              <Text style={styles.statValZero}>0% शून्य टक्के</Text>
              <Text style={styles.statSub}>३ लाखांपर्यंत वेळेत परतफेड</Text>
            </View>
            <View style={styles.bannerStat}>
              <Text style={styles.statLabel}>विनातारण मर्यादा</Text>
              <Text style={styles.statVal}>₹१.६० लाख</Text>
              <Text style={styles.statSub}>आरबीआय विनातारण नियम</Text>
            </View>
          </View>
        </View>

        {/* Dynamic Interactive Calculator */}
        <View style={styles.calcCard}>
          <Text style={styles.calcTitle}>
            {language === "mr" ? "ईएमआय व परतफेड कॅल्क्युलेटर:" : "Loan EMI & Repayment Calculator:"}
          </Text>

          {/* Amount presets */}
          <Text style={styles.sliderLabel}>कर्ज रक्कम: ₹{loanAmount.toLocaleString()}</Text>
          <View style={styles.amountPills}>
            {[50000, 100000, 160000, 200000, 300000].map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[styles.amtBtn, loanAmount === amt && styles.amtBtnActive]}
                onPress={() => setLoanAmount(amt)}
              >
                <Text style={[styles.amtBtnText, loanAmount === amt && styles.amtBtnTextActive]}>
                  ₹{(amt / 1000).toFixed(0)}K
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tenure */}
          <Text style={styles.sliderLabel}>परतफेड कालावधी (महिने): {tenureMonths} महिने</Text>
          <View style={styles.amountPills}>
            {[6, 12, 18, 24, 36].map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.amtBtn, tenureMonths === m && styles.amtBtnActive]}
                onPress={() => setTenureMonths(m)}
              >
                <Text style={[styles.amtBtnText, tenureMonths === m && styles.amtBtnTextActive]}>
                  {m} मो
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Subvention Toggle */}
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setUseSubvention(!useSubvention)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={useSubvention ? "checkbox" : "square-outline"}
              size={20}
              color="#22c55e"
            />
            <Text style={styles.toggleText}>
              वेळेत परतफेड १००% व्याजमाफी गृहीत धरा (०% दर)
            </Text>
          </TouchableOpacity>

          {/* EMI Result Display */}
          <View style={styles.resultBox}>
            <View style={styles.resultCol}>
              <Text style={styles.resultLabel}>मासिक ईएमआय</Text>
              <Text style={styles.resultValue}>₹{emi.toLocaleString()}/महिना</Text>
            </View>
            <View style={styles.resultCol}>
              <Text style={styles.resultLabel}>एकूण व्याज</Text>
              <Text style={[styles.resultValue, { color: totalInterest <= 0 ? "#22c55e" : "#f59e0b" }]}>
                {totalInterest <= 0 ? "₹० (माफ)" : `₹${totalInterest.toLocaleString()}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Scheme Features */}
        <View style={styles.featureCard}>
          <Text style={styles.featureTitle}>पीककर्जाची प्रमुख वैशिष्ट्ये व सवलती:</Text>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
            <Text style={styles.featureText}>
              केंद्र सरकार ३% व्याज सवलत + महाराष्ट्र शासन ३% अतिरिक्त अनुदान.
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
            <Text style={styles.featureText}>
              पिकांच्या नासाडीपासून संरक्षणासाठी पीएम पीक विमा (PMFBY) सोबत संलग्न.
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
            <Text style={styles.featureText}>
              खते, बियाणे व कीटकनाशकांसाठी किसान क्रेडिट कार्ड द्वारे थेट पेमेंट.
            </Text>
          </View>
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
  creditBanner: {
    backgroundColor: "#0d2618",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#22c55e40",
    marginBottom: 16,
    gap: 12,
  },
  bannerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  subventionPill: {
    color: "#86efac",
    fontSize: 10,
    fontWeight: "bold",
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
    alignSelf: "flex-start",
  },
  farmerName: { color: "#ffffff", fontSize: 15, fontWeight: "bold" },
  farmerLand: { color: "#94a3b8", fontSize: 11, marginTop: 2 },
  limitBox: { alignItems: "flex-end" },
  limitLabel: { color: "#94a3b8", fontSize: 10 },
  limitValue: { color: "#22c55e", fontSize: 18, fontWeight: "900" },
  bannerGrid: { flexDirection: "row", gap: 10, borderTopWidth: 1, borderTopColor: "#1e3a2b", paddingTop: 10 },
  bannerStat: { flex: 1, backgroundColor: "#16281e", padding: 10, borderRadius: 12 },
  statLabel: { color: "#94a3b8", fontSize: 10 },
  statValZero: { color: "#22c55e", fontSize: 15, fontWeight: "bold", marginVertical: 2 },
  statVal: { color: "#f59e0b", fontSize: 15, fontWeight: "bold", marginVertical: 2 },
  statSub: { color: "#64748b", fontSize: 9 },
  calcCard: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    marginBottom: 16,
    gap: 12,
  },
  calcTitle: { color: "#ffffff", fontSize: 14, fontWeight: "bold" },
  sliderLabel: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  amountPills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amtBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: "#16281e",
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  amtBtnActive: { backgroundColor: "#22c55e", borderColor: "#22c55e" },
  amtBtnText: { color: "#94a3b8", fontSize: 11, fontWeight: "bold" },
  amtBtnTextActive: { color: "#052e16", fontWeight: "bold" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  toggleText: { color: "#cbd5e1", fontSize: 11, flex: 1 },
  resultBox: {
    flexDirection: "row",
    backgroundColor: "#16281e",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  resultCol: { flex: 1, alignItems: "center" },
  resultLabel: { color: "#94a3b8", fontSize: 11 },
  resultValue: { color: "#ffffff", fontSize: 16, fontWeight: "bold", marginTop: 4 },
  featureCard: {
    backgroundColor: "#101f16",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    gap: 10,
  },
  featureTitle: { color: "#86efac", fontSize: 13, fontWeight: "bold" },
  featureItem: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  featureText: { color: "#cbd5e1", fontSize: 11, flex: 1, lineHeight: 16 },
});
