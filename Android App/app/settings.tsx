import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Switch, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, ShieldCheck, Globe, Sun, Bell, Save } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { logoutFarmer, saveFarmerProfileToBackend } from "../src/services/authService";
import { Language } from "../src/constants/translations";

export default function SettingsRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { palette, isDark, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themePreference = useAppStore((s) => s.themePreference);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const notificationsEnabled = useAppStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);

  const [name, setName] = useState(user?.name || "");
  const [district, setDistrict] = useState(user?.district || "");
  const [acres, setAcres] = useState(String(user?.acres || 5));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSavedMsg(null);
    const res = await saveFarmerProfileToBackend(user.uid, {
      name,
      district,
      acres: Math.max(0.5, parseFloat(acres) || 5),
    });
    setSaving(false);
    if (res.success) {
      setSavedMsg({ ok: true, text: "Profile synced with database." });
      await queryClient.invalidateQueries({ queryKey: ["farm-action", user.uid] });
      await queryClient.invalidateQueries({ queryKey: ["user-crops", user.uid] });
    } else {
      setSavedMsg({ ok: false, text: res.error || "Failed saving profile." });
    }
  };

  const handleLogout = async () => {
    queryClient.clear();
    await logoutFarmer();
    router.replace("/auth");
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "प्रोफाईल व सेटिंग्ज" : "Profile & Settings"}
        subtitle={`@${user?.username || "farmer"} • ${user?.phone || ""}`}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 10) }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={{ fontSize: 15, color: palette.text, fontFamily: font("bold") }}>
            {language === "mr" ? "शेतकरी व शेत तपशील" : "Farmer & Farm Details"}
          </Text>
          <TextInput
            style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
            placeholder="Name"
            placeholderTextColor={palette.textMuted}
            value={name}
            onChangeText={setName}
          />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1.4, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
              placeholder="District"
              placeholderTextColor={palette.textMuted}
              value={district}
              onChangeText={setDistrict}
            />
            <TextInput
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
              placeholder="Acres"
              placeholderTextColor={palette.textMuted}
              keyboardType="numeric"
              value={acres}
              onChangeText={setAcres}
            />
          </View>
          {savedMsg ? (
            <Text style={{ fontSize: 12, color: savedMsg.ok ? palette.success : palette.error }}>
              {savedMsg.text}
            </Text>
          ) : null}
          <PrimaryButton
            title={language === "mr" ? "बदल जतन करा" : "Save Profile"}
            onPress={handleSave}
            loading={saving}
            icon={<Save size={16} color="#FFFFFF" />}
            fullWidth
          />
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 10 }}>
          <View style={styles.rowHeader}>
            <Globe size={18} color={palette.primary} />
            <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
              {language === "mr" ? "भाषा निवडा (Language)" : "App Language"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["mr", "hi", "en"] as Language[]).map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setLanguage(l)}
                style={[
                  styles.choiceBtn,
                  { backgroundColor: language === l ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 12, color: language === l ? "#FFFFFF" : palette.text, fontFamily: font("bold") }}>
                  {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </PremiumCard>

        <PremiumCard padding={16} style={{ gap: 14 }}>
          <View style={styles.switchRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Sun size={18} color={palette.primary} />
              <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("semiBold") }}>
                Dark Mode ({themePreference})
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={(val) => setThemePreference(val ? "dark" : "light")}
              trackColor={{ false: palette.border, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.switchRow}>
            <TouchableOpacity
              onPress={() => router.push("/notification-settings" as any)}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}
            >
              <Bell size={18} color={palette.primary} />
              <View>
                <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("semiBold") }}>
                  Smart Farming Notifications
                </Text>
                <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                  Configure schedules, categories & push →
                </Text>
              </View>
            </TouchableOpacity>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: palette.border, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </PremiumCard>

        <TouchableOpacity
          onPress={() => router.push("/credits")}
          style={[styles.creditsBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <ShieldCheck size={18} color={palette.primary} />
          <Text style={{ flex: 1, fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
            Data Sources, Attributions & Open-Source Licenses
          </Text>
        </TouchableOpacity>

        <PrimaryButton
          title={language === "mr" ? "बाहेर पडा (Logout)" : "Logout"}
          onPress={handleLogout}
          variant="danger"
          icon={<LogOut size={16} color="#FFFFFF" />}
          fullWidth
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  rowHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  choiceBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  creditsBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
});
