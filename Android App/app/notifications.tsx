import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  Trash2,
  ChevronRight,
  ShieldCheck,
  BellRing,
  CheckCircle2,
  AlertCircle,
  Settings,
  Sprout,
  MailOpen,
  Mail,
} from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { StatusPill } from "../src/components/ui/StatusPill";
import { FilterChipRow } from "../src/components/ui/FilterChipRow";
import { EmptyState, SkeletonCard } from "../src/components/ui/EmptyState";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import {
  fetchNotificationsApi,
  markNotificationsReadApi,
  markNotificationReadApi,
  deleteNotificationApi,
  type AgriNotificationItem,
} from "../src/services/dataSyncService";
import {
  getNotificationPermissionState,
  registerForLocalNotifications,
  scheduleAdvisoryNotification,
} from "../src/services/nativeService";
import { formatIndianTimestamp } from "../src/utils/dateUtils";

const CATEGORY_LABELS: Record<string, string> = {
  daily_farm_action: "Daily Farm Action",
  weather_alert: "Weather Alert",
  irrigation_reminder: "Irrigation",
  fertilizer_reminder: "Fertilizer",
  pest_disease_alert: "Pest & Disease",
  crop_growth_stage: "Crop Stage",
  farm_activity_reminder: "Farm Activity",
};

function pickLocalizedText(
  val: string | { en?: string; mr?: string; hi?: string } | undefined | null,
  lang: "mr" | "hi" | "en"
): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  return val[lang] || val.en || val.mr || val.hi || "";
}

function resolveNotificationRoute(n: AgriNotificationItem): string {
  if (n.targetRoute) return n.targetRoute;
  if (n.actionUrl) {
    if (n.actionUrl.includes("weather")) return "/weather";
    if (n.actionUrl.includes("crops")) return "/(tabs)/crops";
    if (n.actionUrl.includes("fertilizer")) return "/fertilizer";
    if (n.actionUrl.includes("disease") || n.actionUrl.includes("pest")) return "/(tabs)/scanner";
  }
  const cat = (n.category || n.type || "").toLowerCase();
  if (cat === "weather_alert") return "/weather";
  if (cat === "pest_disease_alert") return "/(tabs)/scanner";
  if (cat === "fertilizer_reminder") return "/fertilizer";
  if (cat === "crop_growth_stage") return "/(tabs)/crops";
  return "/(tabs)";
}

function resolvePriorityTone(priority?: string): "error" | "warning" | "success" | "neutral" {
  const p = String(priority || "").toUpperCase();
  if (p === "HIGH") return "error";
  if (p === "MEDIUM") return "warning";
  if (p === "LOW") return "success";
  return "neutral";
}

export default function NotificationsRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);
  const user = useAppStore((s) => s.user);
  const uid = user?.uid || "user-001";

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [permState, setPermState] = useState<{ granted: boolean; status: string; note?: string }>({
    granted: false,
    status: "checking",
  });
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    getNotificationPermissionState().then((st) => setPermState(st));
  }, []);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["notifications", uid],
    queryFn: () => fetchNotificationsApi(uid),
  });

  const handleRequestPerm = async () => {
    const report = await registerForLocalNotifications(true);
    setPermState({ granted: report.granted, status: report.status, note: report.tokenStatus });
    setBanner({
      type: report.granted ? "success" : "error",
      text: report.granted
        ? report.tokenStatus
        : "Permission denied. Enable notifications for KhetiSaathi in Android Settings.",
    });
  };

  const handleSendTestAlert = async () => {
    const sent = await scheduleAdvisoryNotification(
      "KhetiSaathi Smart Farm Alert",
      "Daily farm action, weather & crop reminders are active on your device.",
      "/(tabs)"
    );
    setBanner({
      type: sent ? "success" : "error",
      text: sent
        ? "Test notification displayed on Android notification tray."
        : "Unable to dispatch device alert. Check permission or use KhetiSaathi standalone APK.",
    });
  };

  const handleMarkAll = async () => {
    const res = await markNotificationsReadApi(uid);
    if (!res.ok) {
      setBanner({ type: "error", text: res.error || "Failed marking notifications read." });
      return;
    }
    setBanner({ type: "success", text: "All smart farming notifications marked as read." });
    await queryClient.invalidateQueries({ queryKey: ["notifications", uid] });
  };

  const handleToggleRead = async (n: AgriNotificationItem) => {
    if (!n.id) return;
    await markNotificationReadApi(n.id, uid, !n.isRead).catch(() => {});
    await queryClient.invalidateQueries({ queryKey: ["notifications", uid] });
  };

  const handleOpenNotification = async (n: AgriNotificationItem) => {
    if (!n.isRead && n.id) {
      await markNotificationReadApi(n.id, uid, true).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["notifications", uid] }).catch(() => {});
    }
    const target = resolveNotificationRoute(n);
    router.push(target as any);
  };

  const handleDeleteNotification = (n: AgriNotificationItem) => {
    Alert.alert("Delete Notification?", "Remove this farming notification from your history?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const res = await deleteNotificationApi(n.id, uid);
          if (!res.ok) {
            setBanner({ type: "error", text: res.error || "Failed deleting notification." });
            return;
          }
          await queryClient.invalidateQueries({ queryKey: ["notifications", uid] });
        },
      },
    ]);
  };

  const notifications = useMemo(() => {
    const raw = data?.notifications || [];
    if (categoryFilter === "all") return raw;
    return raw.filter((n) => (n.category || n.type) === categoryFilter);
  }, [data?.notifications, categoryFilter]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "शेती सूचना केंद्र" : language === "hi" ? "स्मार्ट कृषि सूचनाएं" : "Smart Notifications"}
        subtitle={`${data?.unreadCount || 0} unread farming alerts`}
        onBack={() => router.back()}
        rightAction={
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={handleMarkAll}
              accessibilityLabel="Mark all notifications read"
              style={[styles.readBtn, { backgroundColor: palette.surfaceElevated }]}
            >
              <CheckCheck size={18} color={palette.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/notification-settings" as any)}
              accessibilityLabel="Notification Preferences"
              style={[styles.readBtn, { backgroundColor: palette.surfaceElevated }]}
            >
              <Settings size={18} color={palette.primary} />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 10) }]}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />
        }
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
              <CheckCircle2 size={15} color={palette.success} />
            ) : (
              <AlertCircle size={15} color={palette.error} />
            )}
            <Text style={{ flex: 1, fontSize: 12, color: palette.text }}>{banner.text}</Text>
          </View>
        ) : null}

        {/* Android Permission & Preferences Quick Card */}
        <PremiumCard padding={14} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={18} color={permState.granted ? palette.success : palette.warning} />
            <Text style={{ flex: 1, fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
              {permState.granted
                ? "Android Push Alerts Enabled"
                : "Enable Android Farming Alerts"}
            </Text>
            <StatusPill label={permState.granted ? "ON" : "OFF"} tone={permState.granted ? "success" : "warning"} />
          </View>
          {permState.note ? (
            <Text style={{ fontSize: 11.5, color: palette.textSecondary }}>{permState.note}</Text>
          ) : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {permState.status === "unavailable" ? null : !permState.granted ? (
              <View style={{ flex: 1 }}>
                <PrimaryButton title="Allow Notifications" onPress={handleRequestPerm} fullWidth />
              </View>
            ) : (
              <TouchableOpacity
                onPress={handleSendTestAlert}
                style={[styles.testBtn, { backgroundColor: palette.surfaceElevated, flex: 1 }]}
              >
                <BellRing size={15} color={palette.primary} />
                <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                  Test Tray Alert
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => router.push("/notification-settings" as any)}
              style={[styles.testBtn, { backgroundColor: palette.surfaceElevated, flex: 1 }]}
            >
              <Settings size={15} color={palette.primary} />
              <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                Preferences
              </Text>
            </TouchableOpacity>
          </View>
        </PremiumCard>

        <FilterChipRow
          selectedId={categoryFilter}
          onSelect={setCategoryFilter}
          options={[
            { id: "all", label: "All" },
            { id: "daily_farm_action", label: "Daily Action" },
            { id: "weather_alert", label: "Weather" },
            { id: "irrigation_reminder", label: "Irrigation" },
            { id: "fertilizer_reminder", label: "Fertilizer" },
            { id: "pest_disease_alert", label: "Pest & Disease" },
            { id: "crop_growth_stage", label: "Crop Stage" },
            { id: "farm_activity_reminder", label: "Farm Activity" },
          ]}
        />

        {isLoading ? (
          <View style={{ gap: 10 }}>
            <SkeletonCard height={92} />
            <SkeletonCard height={92} />
            <SkeletonCard height={92} />
          </View>
        ) : notifications.length === 0 ? (
          <EmptyState
            title="No Smart Notifications"
            description="No farming advisories match this filter right now. Pull down to refresh your daily farm action & crop reminders."
          />
        ) : (
          notifications.map((n, index) => {
            const cat = n.category || n.type || "daily_farm_action";
            const priority = (n.priority || (n.severity === "high" ? "HIGH" : "MEDIUM")).toUpperCase();
            return (
              <TouchableOpacity
                key={n.id || `notif-${index}`}
                activeOpacity={0.85}
                onPress={() => handleOpenNotification(n)}
              >
                <PremiumCard
                  padding={14}
                  style={{
                    gap: 8,
                    borderColor: !n.isRead ? palette.primary : palette.border,
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", flex: 1 }}>
                      <Bell size={14} color={palette.primary} />
                      <StatusPill
                        label={CATEGORY_LABELS[cat] || "Farm Alert"}
                        tone={n.isRead ? "neutral" : "olive"}
                      />
                      <StatusPill label={priority} tone={resolvePriorityTone(priority)} />
                      {n.crop ? (
                        <View style={[styles.cropTag, { backgroundColor: palette.surfaceMuted }]}>
                          <Sprout size={11} color={palette.primary} />
                          <Text style={{ fontSize: 10, color: palette.text, fontFamily: font("bold") }}>
                            {n.crop}
                          </Text>
                        </View>
                      ) : null}
                      {!n.isRead ? (
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.primary }} />
                      ) : null}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => handleToggleRead(n)}
                        accessibilityLabel={n.isRead ? "Mark unread" : "Mark read"}
                        hitSlop={8}
                      >
                        {n.isRead ? (
                          <MailOpen size={14} color={palette.textMuted} />
                        ) : (
                          <Mail size={14} color={palette.primary} />
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteNotification(n)}
                        accessibilityLabel="Delete notification"
                        hitSlop={8}
                      >
                        <Trash2 size={14} color={palette.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
                    {pickLocalizedText(n.title, language)}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: palette.textSecondary, lineHeight: 18 }}>
                    {pickLocalizedText(n.message || n.description, language)}
                  </Text>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}>
                    <Text style={{ fontSize: 10.5, color: palette.textMuted }}>
                      {formatIndianTimestamp(n.createdAt || n.timestamp)}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                      <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                        Open Today's Action
                      </Text>
                      <ChevronRight size={13} color={palette.primary} />
                    </View>
                  </View>
                </PremiumCard>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, gap: 12 },
  readBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  banner: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 12, borderWidth: 1, gap: 8 },
  testBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  cropTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
});
