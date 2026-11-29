import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  Clock,
  CloudRain,
  Droplets,
  Sprout,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Send,
  ShieldCheck,
} from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { StatusPill } from "../src/components/ui/StatusPill";
import {
  DEFAULT_MOBILE_NOTIFICATION_PREFS,
  fetchNotificationPreferencesApi,
  saveNotificationPreferencesApi,
  sendTestPushNotificationApi,
  type MobileNotificationPreferences,
} from "../src/services/dataSyncService";
import {
  getNotificationPermissionState,
  registerForLocalNotifications,
  scheduleAdvisoryNotification,
  syncLocalScheduledNotifications,
} from "../src/services/nativeService";

const MORNING_PRESETS = ["06:00", "07:00", "08:00", "09:00"];
const EVENING_PRESETS = ["17:30", "18:00", "19:00"];

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const appLanguage = useAppStore((s) => s.language);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const uid = user?.uid || "user-001";

  const [prefs, setPrefs] = useState<MobileNotificationPreferences>({
    ...DEFAULT_MOBILE_NOTIFICATION_PREFS,
    language: appLanguage,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [permStatus, setPermStatus] = useState<{ granted: boolean; status: string; note?: string }>({
    granted: false,
    status: "checking",
  });
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchNotificationPreferencesApi(uid),
      getNotificationPermissionState(),
    ]).then(([prefRes, perm]) => {
      if (!active) return;
      setPrefs(prefRes.preferences);
      setPermStatus(perm);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);
    const res = await saveNotificationPreferencesApi(prefs, uid);
    setNotificationsEnabled(prefs.enabled);
    const localResult = await syncLocalScheduledNotifications(prefs);
    setSaving(false);

    if (res.ok && res.data?.success) {
      setBanner({
        type: "success",
        text: `Preferences saved to Firebase. ${localResult.note}`,
      });
    } else {
      setBanner({
        type: "error",
        text: res.error || res.data?.error || "Could not save preferences to Firebase.",
      });
    }
  };

  const handleEnableDeviceAlerts = async () => {
    const report = await registerForLocalNotifications(true);
    setPermStatus({ granted: report.granted, status: report.status, note: report.tokenStatus });
    setBanner({
      type: report.granted ? "success" : "error",
      text: report.tokenStatus,
    });
  };

  const handleSendTestPush = async () => {
    setTestingPush(true);
    const serverRes = await sendTestPushNotificationApi(uid);
    const localSent = await scheduleAdvisoryNotification(
      "KhetiSaathi Smart Farm Alert",
      "Daily farm action and weather alerts are configured on your device.",
      "/(tabs)"
    );
    setTestingPush(false);

    if (serverRes.ok && (serverRes.data?.pushedCount || 0) > 0) {
      setBanner({
        type: "success",
        text: serverRes.data?.message || "Test push notification sent to registered Android device.",
      });
    } else if (localSent) {
      setBanner({
        type: "success",
        text: "Local Android test notification delivered. Remote Expo push requires FCM projectId + dev/standalone build.",
      });
    } else {
      setBanner({
        type: "error",
        text: serverRes.data?.error || "No active device push token yet; remote push works in Development/Standalone APK.",
      });
    }
  };

  const renderToggleRow = (
    title: string,
    desc: string,
    icon: React.ReactNode,
    value: boolean,
    onValueChange: (val: boolean) => void
  ) => (
    <View style={styles.toggleRow}>
      <View style={[styles.iconBox, { backgroundColor: palette.surfaceElevated }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13.5, color: palette.text, fontFamily: font("bold") }}>{title}</Text>
        <Text style={{ fontSize: 11.5, color: palette.textSecondary, marginTop: 2 }}>{desc}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: palette.border, true: palette.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title="Notification Settings"
        subtitle="Customize daily AI farm alerts & push delivery"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 12) }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {banner ? (
          <View
            style={[
              styles.banner,
              {
                backgroundColor: banner.type === "success" ? palette.successBg : palette.errorBg,
                borderColor: banner.type === "success" ? palette.success : palette.error,
              },
            ]}
          >
            {banner.type === "success" ? (
              <CheckCircle2 size={16} color={palette.success} />
            ) : (
              <AlertCircle size={16} color={palette.error} />
            )}
            <Text style={{ flex: 1, fontSize: 12, color: palette.text }}>{banner.text}</Text>
          </View>
        ) : null}

        {/* Device Push Status */}
        <PremiumCard padding={14} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={18} color={permStatus.granted ? palette.success : palette.warning} />
            <Text style={{ flex: 1, fontSize: 13.5, color: palette.text, fontFamily: font("bold") }}>
              Android Push Delivery Status
            </Text>
            <StatusPill
              label={permStatus.granted ? "READY" : permStatus.status === "unavailable" ? "EXPO GO" : "OFF"}
              tone={permStatus.granted ? "success" : "warning"}
            />
          </View>
          {permStatus.note ? (
            <Text style={{ fontSize: 11.5, color: palette.textSecondary, lineHeight: 17 }}>
              {permStatus.note}
            </Text>
          ) : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {!permStatus.granted && permStatus.status !== "unavailable" ? (
              <TouchableOpacity
                onPress={handleEnableDeviceAlerts}
                style={[styles.secondaryBtn, { backgroundColor: palette.primary }]}
              >
                <Bell size={14} color="#FFFFFF" />
                <Text style={{ fontSize: 12, color: "#FFFFFF", fontFamily: font("bold") }}>
                  Allow Device Alerts
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={handleSendTestPush}
              disabled={testingPush}
              style={[styles.secondaryBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.border, borderWidth: 1 }]}
            >
              <Send size={14} color={palette.primary} />
              <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                {testingPush ? "Sending..." : "Test Notification"}
              </Text>
            </TouchableOpacity>
          </View>
        </PremiumCard>

        {/* Master & Category Toggles */}
        <PremiumCard padding={16} style={{ gap: 14 }}>
          {renderToggleRow(
            "Enable Notifications",
            "Master switch for all smart farming advisories and push delivery",
            <Bell size={17} color={palette.primary} />,
            prefs.enabled,
            (val) => setPrefs((p) => ({ ...p, enabled: val }))
          )}
          <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />
          {renderToggleRow(
            "Daily Farm Action Alerts",
            "Morning personalized AI farming guidance for your crops & weather",
            <Sparkles size={17} color={palette.primary} />,
            prefs.dailyFarmAction,
            (val) => setPrefs((p) => ({ ...p, dailyFarmAction: val }))
          )}
          {renderToggleRow(
            "Weather & Rain Warnings",
            "Rainfall >60%, storm, high wind & heat advisories",
            <CloudRain size={17} color={palette.info} />,
            prefs.weatherAlerts,
            (val) => setPrefs((p) => ({ ...p, weatherAlerts: val }))
          )}
          {renderToggleRow(
            "Irrigation Reminders",
            "Soil moisture & critical watering stage alerts",
            <Droplets size={17} color={palette.info} />,
            prefs.irrigationReminders,
            (val) => setPrefs((p) => ({ ...p, irrigationReminders: val }))
          )}
          {renderToggleRow(
            "Crop Stage, Pest & Farm Activity Alerts",
            "Growth milestones, pest scouting & farm activity reminders",
            <Sprout size={17} color={palette.success} />,
            prefs.cropReminders,
            (val) => setPrefs((p) => ({ ...p, cropReminders: val }))
          )}
          {renderToggleRow(
            "Fertilizer Timing Alerts",
            "Nutrient schedule & top-dressing reminders",
            <Sparkles size={17} color={palette.warning} />,
            prefs.fertilizerReminders,
            (val) => setPrefs((p) => ({ ...p, fertilizerReminders: val }))
          )}
        </PremiumCard>

        {/* Delivery Timing */}
        <PremiumCard padding={16} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Clock size={17} color={palette.primary} />
            <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
              Preferred Alert Time (IST)
            </Text>
          </View>

          <Text style={{ fontSize: 12, color: palette.textSecondary }}>
            Morning Daily Farm Action Time (Default 07:00 AM)
          </Text>
          <View style={styles.chipRow}>
            {MORNING_PRESETS.map((tm) => (
              <TouchableOpacity
                key={tm}
                onPress={() => setPrefs((p) => ({ ...p, morningTime: tm }))}
                style={[
                  styles.timeChip,
                  {
                    backgroundColor: prefs.morningTime === tm ? palette.primary : palette.surfaceMuted,
                    borderColor: prefs.morningTime === tm ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: prefs.morningTime === tm ? "#FFFFFF" : palette.text,
                    fontFamily: font("bold"),
                  }}
                >
                  {tm}
                </Text>
              </TouchableOpacity>
            ))}
            <TextInput
              value={prefs.morningTime}
              onChangeText={(txt) => setPrefs((p) => ({ ...p, morningTime: txt }))}
              placeholder="07:00"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.timeInput,
                { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted },
              ]}
              maxLength={5}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />

          {renderToggleRow(
            "Evening Reminder (6:00 PM)",
            "Optional evening reminder to mark completed farm tasks",
            <Clock size={17} color={palette.warning} />,
            prefs.eveningEnabled,
            (val) => setPrefs((p) => ({ ...p, eveningEnabled: val }))
          )}

          {prefs.eveningEnabled ? (
            <View style={styles.chipRow}>
              {EVENING_PRESETS.map((tm) => (
                <TouchableOpacity
                  key={tm}
                  onPress={() => setPrefs((p) => ({ ...p, eveningTime: tm }))}
                  style={[
                    styles.timeChip,
                    {
                      backgroundColor: prefs.eveningTime === tm ? palette.primary : palette.surfaceMuted,
                      borderColor: prefs.eveningTime === tm ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: prefs.eveningTime === tm ? "#FFFFFF" : palette.text,
                      fontFamily: font("bold"),
                    }}
                  >
                    {tm}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </PremiumCard>

        {/* Preferred Notification Language */}
        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
            Alert Language
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["mr", "hi", "en"] as const).map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setPrefs((p) => ({ ...p, language: l }))}
                style={[
                  styles.langBtn,
                  { backgroundColor: prefs.language === l ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: prefs.language === l ? "#FFFFFF" : palette.text,
                    fontFamily: font("bold"),
                  }}
                >
                  {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </PremiumCard>

        <PrimaryButton
          title={saving ? "Saving Preferences..." : loading ? "Loading..." : "Save Notification Preferences"}
          onPress={handleSave}
          disabled={saving || loading}
          fullWidth
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: { height: 1, width: "100%" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  timeInput: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 68,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
  },
  langBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: "center" },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
});
