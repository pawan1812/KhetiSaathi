import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import {
  DEMO_FARMERS,
  FarmerUser,
  loginWithDemoFarmer,
  loginWithMobileOtp,
  registerNewFarmer,
} from "../services/authService";
import { Language } from "../constants/translations";

interface AuthScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onLoginSuccess: (farmer: FarmerUser) => void;
}

export default function AuthScreen({
  language,
  onLanguageChange,
  onLoginSuccess,
}: AuthScreenProps) {
  const [authMode, setAuthMode] = useState<"quick" | "otp" | "register">("quick");

  // Mobile / OTP State
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  // Register State
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDistrict, setRegDistrict] = useState("Wardha");
  const [regAcres, setRegAcres] = useState("5");
  const [selectedCrops, setSelectedCrops] = useState<string[]>(["Cotton", "Soybean"]);

  const [errorMessage, setErrorMessage] = useState("");

  const speakWelcome = () => {
    try {
      const msg =
        language === "mr"
          ? "शेती साथी अ‍ॅपमध्ये आपले स्वागत आहे! कृपया आपला प्रोफाईल निवडा किंवा मोबाईल नंबरने लॉगिन करा."
          : language === "hi"
          ? "खेती साथी ऐप में आपका स्वागत है! कृपया अपनी प्रोफ़ाइल चुनें या मोबाइल नंबर से लॉगिन करें।"
          : "Welcome to KhetiSaathi! Please select your profile or log in with your phone number.";
      Speech.speak(msg, {
        language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-US",
        rate: 0.9,
      });
    } catch {
      // Speech might not be available on all devices
    }
  };

  const handleDemoSelect = (farmer: FarmerUser) => {
    const user = loginWithDemoFarmer(farmer.id || farmer.uid);
    onLoginSuccess(user);
  };

  const handleSendOtp = () => {
    if (!phone || phone.length < 10) {
      setErrorMessage(
        language === "mr"
          ? "कृपया १० अंकी मोबाईल नंबर टाका"
          : "Please enter a valid 10-digit phone number"
      );
      return;
    }
    setOtpSent(true);
    setOtp("1234"); // Auto fill demo OTP
    setErrorMessage("");
  };

  const handleVerifyOtp = () => {
    const res = loginWithMobileOtp(phone, otp);
    if (res.success && res.user) {
      onLoginSuccess(res.user);
    } else {
      setErrorMessage(res.error || "Login failed");
    }
  };

  const handleRegisterSubmit = () => {
    const acresNum = parseFloat(regAcres) || 3;
    const res = registerNewFarmer({
      name: regName,
      phone: regPhone,
      district: regDistrict,
      state: "Maharashtra",
      acres: acresNum,
      crops: selectedCrops,
    });

    if (res.success && res.user) {
      onLoginSuccess(res.user);
    } else {
      setErrorMessage(res.error || "Registration failed");
    }
  };

  const toggleCrop = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      if (selectedCrops.length > 1) {
        setSelectedCrops(selectedCrops.filter((c) => c !== crop));
      }
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Top Language Bar with Voice Help */}
      <View style={styles.topBar}>
        <View style={styles.langSelector}>
          {(["mr", "hi", "en"] as Language[]).map((l) => (
            <TouchableOpacity
              key={l}
              style={[styles.langChip, language === l && styles.langChipActive]}
              onPress={() => onLanguageChange(l)}
            >
              <Text
                style={[
                  styles.langChipText,
                  language === l && styles.langChipTextActive,
                ]}
              >
                {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.voiceBtn} onPress={speakWelcome} activeOpacity={0.8}>
          <Ionicons name="volume-high" size={20} color="#22c55e" />
          <Text style={styles.voiceText}>
            {language === "mr" ? "ऐका" : language === "hi" ? "सुनें" : "Listen"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* App Branding */}
      <View style={styles.brandHeader}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoEmoji}>🌾</Text>
        </View>
        <Text style={styles.brandTitle}>
          {language === "mr" ? "शेती साथी" : language === "hi" ? "खेती साथी" : "KhetiSaathi"}
        </Text>
        <Text style={styles.brandSubtitle}>
          {language === "mr"
            ? "शेतकऱ्यांचा विश्वासू डिजिटल कृषी मित्र व सहाय्यक"
            : language === "hi"
            ? "किसानों का सच्चा डिजिटल कृषि मित्र"
            : "The Smart AI Farming Companion"}
        </Text>
      </View>

      {/* Auth Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, authMode === "quick" && styles.tabButtonActive]}
          onPress={() => {
            setAuthMode("quick");
            setErrorMessage("");
          }}
        >
          <Ionicons
            name="flash"
            size={16}
            color={authMode === "quick" ? "#ffffff" : "#94a3b8"}
          />
          <Text
            style={[
              styles.tabButtonText,
              authMode === "quick" && styles.tabButtonTextActive,
            ]}
          >
            {language === "mr" ? "थेट प्रवेश" : language === "hi" ? "त्वरित लॉगिन" : "Quick Demo"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, authMode === "otp" && styles.tabButtonActive]}
          onPress={() => {
            setAuthMode("otp");
            setErrorMessage("");
          }}
        >
          <Ionicons
            name="call"
            size={16}
            color={authMode === "otp" ? "#ffffff" : "#94a3b8"}
          />
          <Text
            style={[
              styles.tabButtonText,
              authMode === "otp" && styles.tabButtonTextActive,
            ]}
          >
            {language === "mr" ? "मोबाईल OTP" : language === "hi" ? "मोबाइल OTP" : "Phone OTP"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, authMode === "register" && styles.tabButtonActive]}
          onPress={() => {
            setAuthMode("register");
            setErrorMessage("");
          }}
        >
          <Ionicons
            name="person-add"
            size={16}
            color={authMode === "register" ? "#ffffff" : "#94a3b8"}
          />
          <Text
            style={[
              styles.tabButtonText,
              authMode === "register" && styles.tabButtonTextActive,
            ]}
          >
            {language === "mr" ? "नोंदणी" : language === "hi" ? "पंजीकरण" : "Register"}
          </Text>
        </TouchableOpacity>
      </View>

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={18} color="#ef4444" />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* TAB 1: ONE-TAP DEMO FARMER LOGIN */}
      {authMode === "quick" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "mr"
              ? "आपले शेतकरी प्रोफाईल निवडा (One-Tap Login):"
              : language === "hi"
              ? "अपनी किसान प्रोफ़ाइल चुनें (One-Tap Login):"
              : "Select Verified Farmer Profile:"}
          </Text>

          {DEMO_FARMERS.map((farmer: any) => (
            <TouchableOpacity
              key={farmer.id}
              style={styles.farmerCard}
              onPress={() => handleDemoSelect(farmer)}
              activeOpacity={0.8}
            >
              <View style={styles.avatarWrap}>
                <Text style={styles.avatarText}>{farmer.avatar}</Text>
              </View>
              <View style={styles.farmerDetails}>
                <Text style={styles.farmerName}>{farmer.name}</Text>
                <Text style={styles.farmerMeta}>
                  📍 {farmer.district}, {farmer.state} • 🌾 {farmer.acres} एकर
                </Text>
                <Text style={styles.farmerCrops}>
                  पिके: {farmer.crops.join(", ")}
                </Text>
              </View>
              <Ionicons name="chevron-forward-circle" size={28} color="#22c55e" />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* TAB 2: PHONE + OTP LOGIN */}
      {authMode === "otp" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "mr" ? "मोबाईल नंबरने लॉगिन करा:" : "Enter Mobile Number:"}
          </Text>

          <View style={styles.inputWrap}>
            <Ionicons name="call-outline" size={20} color="#94a3b8" />
            <TextInput
              style={styles.input}
              placeholder="10 अंकी मोबाईल नंबर (उदा. 9823012345)"
              placeholderTextColor="#64748b"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>

          {!otpSent ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>
                {language === "mr" ? "ओटीपी पाठवा (Send OTP)" : "Send OTP"}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </TouchableOpacity>
          ) : (
            <View style={styles.otpSection}>
              <Text style={styles.otpHint}>
                {language === "mr"
                  ? "मोबाईलवर आलेला ४ अंकी OTP प्रविष्ट करा (डेमो: 1234):"
                  : "Enter 4-digit OTP (Demo: 1234):"}
              </Text>
              <View style={styles.inputWrap}>
                <Ionicons name="key-outline" size={20} color="#94a3b8" />
                <TextInput
                  style={styles.input}
                  placeholder="OTP (उदा. 1234)"
                  placeholderTextColor="#64748b"
                  keyboardType="number-pad"
                  value={otp}
                  onChangeText={setOtp}
                  maxLength={4}
                />
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>
                  {language === "mr" ? "लॉगिन पूर्ण करा (Verify & Login)" : "Verify & Login"}
                </Text>
                <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* TAB 3: REGISTER NEW FARMER */}
      {authMode === "register" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === "mr" ? "नवीन शेतकरी नोंदणी:" : "Register New Farmer:"}
          </Text>

          <View style={styles.inputWrap}>
            <Ionicons name="person-outline" size={20} color="#94a3b8" />
            <TextInput
              style={styles.input}
              placeholder="आपले पूर्ण नाव (उदा. बळीराजा पाटील)"
              placeholderTextColor="#64748b"
              value={regName}
              onChangeText={setRegName}
            />
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="call-outline" size={20} color="#94a3b8" />
            <TextInput
              style={styles.input}
              placeholder="मोबाईल नंबर (10 अंक)"
              placeholderTextColor="#64748b"
              keyboardType="phone-pad"
              value={regPhone}
              onChangeText={setRegPhone}
              maxLength={10}
            />
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="location-outline" size={20} color="#94a3b8" />
            <TextInput
              style={styles.input}
              placeholder="जिल्हा (उदा. Wardha, Nashik, Pune)"
              placeholderTextColor="#64748b"
              value={regDistrict}
              onChangeText={setRegDistrict}
            />
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="map-outline" size={20} color="#94a3b8" />
            <TextInput
              style={styles.input}
              placeholder="जमीन (एकरमध्ये, उदा. 5)"
              placeholderTextColor="#64748b"
              keyboardType="numeric"
              value={regAcres}
              onChangeText={setRegAcres}
            />
          </View>

          <Text style={styles.cropSelectLabel}>
            {language === "mr" ? "आपली मुख्य पिके निवडा:" : "Select Your Crops:"}
          </Text>
          <View style={styles.cropPillWrap}>
            {["Cotton", "Soybean", "Wheat", "Onion", "Sugarcane", "Tomato"].map((c) => {
              const active = selectedCrops.includes(c);
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.cropPill, active && styles.cropPillActive]}
                  onPress={() => toggleCrop(c)}
                >
                  <Text style={[styles.cropPillText, active && styles.cropPillTextActive]}>
                    {c === "Cotton"
                      ? "🌱 कापूस"
                      : c === "Soybean"
                      ? "🌿 सोयाबीन"
                      : c === "Wheat"
                      ? "🌾 गहू"
                      : c === "Onion"
                      ? "🧅 कांदा"
                      : c === "Sugarcane"
                      ? "🎋 ऊस"
                      : "🍅 टोमॅटो"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleRegisterSubmit} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>
              {language === "mr" ? "नोंदणी पूर्ण करून अ‍ॅप सुरू करा" : "Register & Start App"}
            </Text>
            <Ionicons name="checkmark-done-circle" size={18} color="#ffffff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Security & Safety Note */}
      <View style={styles.securityBadge}>
        <Ionicons name="shield-checkmark" size={16} color="#10b981" />
        <Text style={styles.securityText}>
          {language === "mr"
            ? "१००% सुरक्षित व शासकीय अनुदानाशी संलग्न (MahaDBT / KCC)"
            : "100% Secure & Integrated with Official Agro-Advisories"}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#09130e",
  },
  contentContainer: {
    padding: 20,
    paddingTop: Platform.OS === "android" ? 35 : 20,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  langSelector: {
    flexDirection: "row",
    backgroundColor: "#13231a",
    borderRadius: 20,
    padding: 3,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  langChipActive: {
    backgroundColor: "#22c55e",
  },
  langChipText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#94a3b8",
  },
  langChipTextActive: {
    color: "#052e16",
  },
  voiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#13231a",
    borderWidth: 1,
    borderColor: "#22c55e40",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  voiceText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#22c55e",
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#166534",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#22c55e",
    marginBottom: 10,
  },
  logoEmoji: {
    fontSize: 32,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: "#86efac",
    textAlign: "center",
    marginTop: 4,
    maxWidth: 280,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#13231a",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: "#22c55e",
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#94a3b8",
  },
  tabButtonTextActive: {
    color: "#052e16",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#7f1d1d30",
    borderWidth: 1,
    borderColor: "#ef444450",
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    flex: 1,
  },
  section: {
    backgroundColor: "#101f16",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#e2e8f0",
    marginBottom: 14,
  },
  farmerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16281e",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22c55e30",
    marginBottom: 12,
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#22c55e20",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 22,
  },
  farmerDetails: {
    flex: 1,
  },
  farmerName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#ffffff",
  },
  farmerMeta: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  farmerCrops: {
    fontSize: 11,
    color: "#86efac",
    marginTop: 2,
    fontWeight: "600",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16281e",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "android" ? 4 : 10,
    borderWidth: 1,
    borderColor: "#1e3a2b",
    marginBottom: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: "#ffffff",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22c55e",
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 8,
    gap: 8,
  },
  primaryBtnText: {
    color: "#052e16",
    fontSize: 14,
    fontWeight: "bold",
  },
  otpSection: {
    marginTop: 10,
  },
  otpHint: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 8,
  },
  cropSelectLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#cbd5e1",
    marginTop: 4,
    marginBottom: 8,
  },
  cropPillWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  cropPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#16281e",
    borderWidth: 1,
    borderColor: "#1e3a2b",
  },
  cropPillActive: {
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  cropPillText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  cropPillTextActive: {
    color: "#052e16",
    fontWeight: "bold",
  },
  securityBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    gap: 6,
  },
  securityText: {
    fontSize: 11,
    color: "#6ee7b7",
    fontWeight: "500",
  },
});
