import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Speech from "expo-speech";
import {
  Sprout,
  User,
  Lock,
  Phone,
  MapPin,
  Volume2,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
} from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import {
  loginFarmer,
  registerFarmerAccount,
  VERIFIED_DEMO_ACCOUNTS,
} from "../src/services/authService";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { Language } from "../src/constants/translations";

export default function AuthRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("rajesh");
  const [password, setPassword] = useState("demo123");
  const [showPassword, setShowPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regDistrict, setRegDistrict] = useState("Nagpur");
  const [regState, setRegState] = useState("Maharashtra");
  const [regAcres, setRegAcres] = useState("5");
  const [regCrops, setRegCrops] = useState<string[]>(["Cotton", "Soybean"]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [forgotVisible, setForgotVisible] = useState(false);

  const speakHelp = () => {
    const msg =
      language === "mr"
        ? "शेतीसाथी मध्ये स्वागत आहे. आपले युजरनेम किंवा १० अंकी मोबाईल नंबर आणि पासवर्ड टाकून प्रवेश करा, किंवा नवीन शेतकरी नोंदणी निवडा."
        : language === "hi"
        ? "खेतीसाथी में आपका स्वागत है। अपना यूजरनेम या मोबाइल नंबर और पासवर्ड डालकर लॉगिन करें, या नया पंजीकरण करें।"
        : "Welcome to KhetiSaathi. Sign in with your username or mobile number and password, or register a new farmer profile.";
    Speech.stop();
    Speech.speak(msg, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.92,
    });
  };

  const handleLogin = async () => {
    setErrorMsg("");
    setLoading(true);
    const res = await loginFarmer(identifier, password);
    setLoading(false);
    if (res.success) {
      router.replace("/(tabs)");
    } else {
      setErrorMsg(res.error || "Login failed");
    }
  };

  const handleDemoFill = async (acc: (typeof VERIFIED_DEMO_ACCOUNTS)[0]) => {
    setIdentifier(acc.username);
    setPassword(acc.passwordHint);
    setErrorMsg("");
    setLoading(true);
    const res = await loginFarmer(acc.username, acc.passwordHint);
    setLoading(false);
    if (res.success) {
      router.replace("/(tabs)");
    } else {
      setErrorMsg(res.error || "Unable to sign in");
    }
  };

  const handleRegister = async () => {
    setErrorMsg("");
    setLoading(true);
    const res = await registerFarmerAccount({
      username: regUsername.trim() || regPhone.trim(),
      name: regName,
      phone: regPhone,
      password: regPassword,
      district: regDistrict || "Nagpur",
      state: regState || "Maharashtra",
      acres: Math.max(1, parseFloat(regAcres) || 3),
      crops: regCrops,
    });
    setLoading(false);
    if (res.success) {
      router.replace("/(tabs)");
    } else {
      setErrorMsg(res.error || "Registration failed");
    }
  };

  const toggleCrop = (crop: string) => {
    if (regCrops.includes(crop)) {
      if (regCrops.length > 1) setRegCrops(regCrops.filter((c) => c !== crop));
    } else {
      setRegCrops([...regCrops, crop]);
    }
  };

  const topPad = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12);

  return (
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: palette.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 8, paddingBottom: Math.max(insets.bottom, 24) + 16 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* Top language & voice bar */}
        <View style={styles.topRow}>
          <View style={styles.langRow}>
            {(["mr", "hi", "en"] as Language[]).map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setLanguage(l)}
                style={[
                  styles.langPill,
                  {
                    backgroundColor: language === l ? palette.primary : palette.surface,
                    borderColor: language === l ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: language === l ? "#FFFFFF" : palette.textSecondary,
                    fontFamily: font("bold"),
                  }}
                >
                  {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "EN"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={speakHelp}
            style={[styles.voiceBtn, { backgroundColor: palette.surfaceElevated }]}
          >
            <Volume2 size={18} color={palette.primary} />
          </TouchableOpacity>
        </View>

        {/* Brand */}
        <View style={styles.brandBox}>
          <View style={[styles.logoBox, { backgroundColor: palette.primary }]}>
            <Sprout size={32} color="#FFFFFF" />
          </View>
          <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
            {language === "mr" ? "शेतीसाथी" : language === "hi" ? "खेतीसाथी" : "KhetiSaathi"}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary, fontFamily: font("regular") }]}>
            {language === "mr"
              ? "शेतकऱ्यांसाठी AI व कृषी विज्ञान आधारित अ‍ॅप"
              : language === "hi"
              ? "किसानों के लिए AI व कृषि विज्ञान आधारित ऐप"
              : "AI-Powered Precision Agriculture Platform"}
          </Text>
        </View>

        {/* Auth Mode Switcher */}
        <View style={[styles.switcher, { backgroundColor: palette.surfaceMuted }]}>
          <TouchableOpacity
            onPress={() => {
              setMode("login");
              setErrorMsg("");
            }}
            style={[
              styles.switchBtn,
              mode === "login" && { backgroundColor: palette.surface },
            ]}
          >
            <Text
              style={{
                fontSize: 13,
                color: mode === "login" ? palette.primary : palette.textSecondary,
                fontFamily: font("bold"),
              }}
            >
              {language === "mr" ? "लॉगिन करा" : language === "hi" ? "लॉगिन" : "Sign In"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setMode("register");
              setErrorMsg("");
            }}
            style={[
              styles.switchBtn,
              mode === "register" && { backgroundColor: palette.surface },
            ]}
          >
            <Text
              style={{
                fontSize: 13,
                color: mode === "register" ? palette.primary : palette.textSecondary,
                fontFamily: font("bold"),
              }}
            >
              {language === "mr" ? "नवीन नोंदणी" : language === "hi" ? "पंजीकरण" : "Register"}
            </Text>
          </TouchableOpacity>
        </View>

        {errorMsg ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: palette.errorBg, borderColor: palette.error },
            ]}
          >
            <AlertCircle size={18} color={palette.error} />
            <Text style={[styles.errorText, { color: palette.error, fontFamily: font("medium") }]}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        {mode === "login" ? (
          <View style={{ gap: 16 }}>
            <PremiumCard padding={18} style={{ gap: 12 }}>
              <Text style={[styles.cardHeading, { color: palette.text, fontFamily: font("bold") }]}>
                {language === "mr"
                  ? "शेतकरी खाते प्रवेश"
                  : language === "hi"
                  ? "किसान खाता लॉगिन"
                  : "Farmer Account Login"}
              </Text>

              <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
                <User size={18} color={palette.textSecondary} />
                <TextInput
                  style={[styles.input, { color: palette.text, fontFamily: font("medium") }]}
                  placeholder={language === "mr" ? "युजरनेम किंवा मोबाईल नंबर" : "Username or 10-digit Mobile"}
                  placeholderTextColor={palette.textMuted}
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                />
              </View>

              <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
                <Lock size={18} color={palette.textSecondary} />
                <TextInput
                  style={[styles.input, { color: palette.text, fontFamily: font("medium") }]}
                  placeholder={language === "mr" ? "पासवर्ड" : "Password"}
                  placeholderTextColor={palette.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? (
                    <EyeOff size={18} color={palette.textSecondary} />
                  ) : (
                    <Eye size={18} color={palette.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => setForgotVisible(true)}
                style={{ alignSelf: "flex-end" }}
              >
                <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("semiBold") }}>
                  {language === "mr" ? "पासवर्ड विसरलात?" : language === "hi" ? "पासवर्ड भूल गए?" : "Forgot Password?"}
                </Text>
              </TouchableOpacity>

              <PrimaryButton
                title={language === "mr" ? "सुरक्षित लॉगिन करा" : language === "hi" ? "लॉगिन करें" : "Sign In Securely"}
                onPress={handleLogin}
                loading={loading}
                fullWidth
              />
            </PremiumCard>

            {/* Verified Demo Farmers */}
            <PremiumCard variant="elevated" padding={16} style={{ gap: 10 }}>
              <View style={styles.demoHeader}>
                <StatusPill
                  label={language === "mr" ? "एक-टॅप डेमो खाती" : "Verified Demo Accounts"}
                  tone="olive"
                />
              </View>
              {VERIFIED_DEMO_ACCOUNTS.map((acc) => (
                <TouchableOpacity
                  key={acc.uid}
                  activeOpacity={0.8}
                  onPress={() => handleDemoFill(acc)}
                  style={[
                    styles.demoCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.demoName, { color: palette.text, fontFamily: font("bold") }]}>
                      {acc.name} (@{acc.username})
                    </Text>
                    <Text style={[styles.demoMeta, { color: palette.textSecondary, fontFamily: font("regular") }]}>
                      {acc.district}, {acc.state} • {acc.acres} Acres • {acc.crops.join(", ")}
                    </Text>
                  </View>
                  <Text style={{ color: palette.primary, fontSize: 12, fontFamily: font("bold") }}>
                    {language === "mr" ? "प्रवेश" : "Enter"} →
                  </Text>
                </TouchableOpacity>
              ))}
            </PremiumCard>
          </View>
        ) : (
          <PremiumCard padding={18} style={{ gap: 12 }}>
            <Text style={[styles.cardHeading, { color: palette.text, fontFamily: font("bold") }]}>
              {language === "mr" ? "नवीन शेतकरी खाते तयार करा" : "Create New Farmer Profile"}
            </Text>

            <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
              <User size={18} color={palette.textSecondary} />
              <TextInput
                style={[styles.input, { color: palette.text }]}
                placeholder="Full Name (पूर्ण नाव)"
                placeholderTextColor={palette.textMuted}
                value={regName}
                onChangeText={setRegName}
              />
            </View>

            <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
              <User size={18} color={palette.textSecondary} />
              <TextInput
                style={[styles.input, { color: palette.text }]}
                placeholder="Username (e.g. ramesh_patil)"
                placeholderTextColor={palette.textMuted}
                value={regUsername}
                onChangeText={setRegUsername}
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
              <Phone size={18} color={palette.textSecondary} />
              <TextInput
                style={[styles.input, { color: palette.text }]}
                placeholder="10-Digit Mobile Number"
                placeholderTextColor={palette.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                value={regPhone}
                onChangeText={setRegPhone}
              />
            </View>

            <View style={[styles.inputBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
              <Lock size={18} color={palette.textSecondary} />
              <TextInput
                style={[styles.input, { color: palette.text }]}
                placeholder="Password (min 6 chars)"
                placeholderTextColor={palette.textMuted}
                secureTextEntry
                value={regPassword}
                onChangeText={setRegPassword}
              />
            </View>

            <View style={styles.row2}>
              <View style={[styles.inputBox, styles.half, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
                <MapPin size={16} color={palette.textSecondary} />
                <TextInput
                  style={[styles.input, { color: palette.text }]}
                  placeholder="District"
                  placeholderTextColor={palette.textMuted}
                  value={regDistrict}
                  onChangeText={setRegDistrict}
                />
              </View>
              <View style={[styles.inputBox, styles.half, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
                <TextInput
                  style={[styles.input, { color: palette.text }]}
                  placeholder="Acres (e.g. 5)"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="numeric"
                  value={regAcres}
                  onChangeText={setRegAcres}
                />
              </View>
            </View>

            <Text style={{ fontSize: 12, color: palette.textSecondary, fontFamily: font("bold") }}>
              {language === "mr" ? "मुख्य पिके निवडा:" : "Select Primary Crops:"}
            </Text>
            <View style={styles.cropsWrap}>
              {["Cotton", "Soybean", "Onion", "Wheat", "Sugarcane", "Tomato", "Rice"].map((c) => {
                const active = regCrops.includes(c);
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => toggleCrop(c)}
                    style={[
                      styles.cropPill,
                      {
                        backgroundColor: active ? palette.primary : palette.surfaceMuted,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: active ? "#FFFFFF" : palette.textSecondary,
                        fontFamily: font("bold"),
                      }}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <PrimaryButton
              title={language === "mr" ? "नोंदणी पूर्ण करा" : "Create Account & Continue"}
              onPress={handleRegister}
              loading={loading}
              fullWidth
            />
          </PremiumCard>
        )}

        <View style={styles.securityNote}>
          <ShieldCheck size={15} color={palette.success} />
          <Text style={[styles.securityText, { color: palette.textMuted, fontFamily: font("medium") }]}>
            Secured with bcrypt backend auth & Android Keystore token encryption
          </Text>
        </View>
      </ScrollView>

      {/* Forgot Password Modal */}
      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <PremiumCard padding={20} style={{ width: "90%", gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <HelpCircle size={20} color={palette.primary} />
              <Text style={[styles.cardHeading, { color: palette.text, fontFamily: font("bold") }]}>
                {language === "mr" ? "पासवर्ड मदत" : "Password Recovery"}
              </Text>
            </View>
            <Text style={{ fontSize: 13, color: palette.textSecondary, lineHeight: 20 }}>
              {language === "mr"
                ? "सुरक्षिततेसाठी पासवर्ड रिसेट वेब अ‍ॅडमिन किंवा नोंदणीकृत मोबाईल पडताळणीद्वारे केला जातो. आपण वरील डेमो खात्याने (rajesh / demo123) त्वरित प्रवेश करू शकता किंवा नवीन खाते नोंदवू शकता."
                : "Account recovery is processed securely via the KhetiSaathi Web Portal administrator or verified support desk (1800-180-1551). You can also create a new farmer account or sign in with the verified demo profiles above."}
            </Text>
            <PrimaryButton title="OK" onPress={() => setForgotVisible(false)} fullWidth />
          </PremiumCard>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40, gap: 16 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  langRow: { flexDirection: "row", gap: 6 },
  langPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  voiceBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  brandBox: { alignItems: "center", marginVertical: 4 },
  logoBox: { width: 64, height: 64, borderRadius: 22, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 13, textAlign: "center", marginTop: 2 },
  switcher: { flexDirection: "row", borderRadius: 16, padding: 4 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  errorText: { fontSize: 12, flex: 1 },
  cardHeading: { fontSize: 16, fontWeight: "700" },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 46,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14 },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  cropsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cropPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  demoHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  demoCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  demoName: { fontSize: 13 },
  demoMeta: { fontSize: 11, marginTop: 2 },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  securityText: { fontSize: 11 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
});
