import { Platform } from "react-native";
import * as Network from "expo-network";
import Constants from "expo-constants";
import { useAppStore } from "../store/useAppStore";
import { fetchLiveMandiPrices, fetchLiveSchemes, registerNotificationTokenApi, type MobileNotificationPreferences } from "./dataSyncService";

export const BACKGROUND_SYNC_TASK = "KHETISAATHI_OPPORTUNISTIC_SYNC";
export const AGRI_CHANNEL_ID = "khetisaathi-alerts";
export const DAILY_ACTION_CHANNEL_ID = "daily_farm_action";
export const WEATHER_CHANNEL_ID = "weather_alert";
export const IRRIGATION_CHANNEL_ID = "irrigation_reminder";

type NotificationsMod = typeof import("expo-notifications");
type TaskManagerMod = typeof import("expo-task-manager");
type BackgroundTaskMod = typeof import("expo-background-task");

let cachedNotificationsMod: NotificationsMod | null | undefined;
let notificationHandlerConfigured = false;

function hasNativeModuleSafe(name: string): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const core = require("expo-modules-core");
    if (typeof core?.requireOptionalNativeModule === "function") {
      return Boolean(core.requireOptionalNativeModule(name));
    }
  } catch {
    // Fallback if expo-modules-core isn't present in test/mock environment
  }
  return true;
}

function getNotificationsModule(): NotificationsMod | null {
  if (cachedNotificationsMod !== undefined) return cachedNotificationsMod;
  try {
    // expo-notifications top-level imports expo-application -> ExpoApplication;
    // verify native module exists (or allow in Jest mocked env) before requiring.
    if (process.env.JEST_WORKER_ID === undefined && !hasNativeModuleSafe("ExpoApplication")) {
      cachedNotificationsMod = null;
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-notifications") as NotificationsMod;
    if (!notificationHandlerConfigured && typeof mod?.setNotificationHandler === "function") {
      mod.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
      notificationHandlerConfigured = true;
    }
    cachedNotificationsMod = mod;
    return mod;
  } catch (err) {
    console.warn("[Notifications] Native module unavailable in current host:", (err as Error)?.message);
    cachedNotificationsMod = null;
    return null;
  }
}

function getTaskManagerModule(): TaskManagerMod | null {
  try {
    if (process.env.JEST_WORKER_ID === undefined && !hasNativeModuleSafe("ExpoTaskManager")) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-task-manager") as TaskManagerMod;
  } catch {
    return null;
  }
}

function getBackgroundTaskModule(): BackgroundTaskMod | null {
  try {
    if (process.env.JEST_WORKER_ID === undefined && !hasNativeModuleSafe("ExpoBackgroundTask")) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-background-task") as BackgroundTaskMod;
  } catch {
    return null;
  }
}

// Lazy safe registration of opportunistic background refresh task
function ensureBackgroundTaskDefined() {
  try {
    const TaskManager = getTaskManagerModule();
    const BackgroundTask = getBackgroundTaskModule();
    if (!TaskManager || !BackgroundTask) return;
    if (!TaskManager.isTaskDefined(BACKGROUND_SYNC_TASK)) {
      TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
        try {
          await Promise.all([fetchLiveMandiPrices(), fetchLiveSchemes()]);
          return BackgroundTask.BackgroundTaskResult.Success;
        } catch {
          return BackgroundTask.BackgroundTaskResult.Failed;
        }
      });
    }
  } catch (err) {
    console.warn("[BackgroundTask] Definition skipped:", err);
  }
}

export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications || typeof Notifications.setNotificationChannelAsync !== "function") return;
    await Notifications.setNotificationChannelAsync(AGRI_CHANNEL_ID, {
      name: "KhetiSaathi Farm & Weather Alerts",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#304C04",
    });
    await Notifications.setNotificationChannelAsync(DAILY_ACTION_CHANNEL_ID, {
      name: "Daily Farm Action Advice",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: "#10B981",
    });
    await Notifications.setNotificationChannelAsync(WEATHER_CHANNEL_ID, {
      name: "Weather & Rain Warnings",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: "#F59E0B",
    });
    await Notifications.setNotificationChannelAsync(IRRIGATION_CHANNEL_ID, {
      name: "Irrigation & Crop Stage Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#0EA5E9",
    });
  } catch (err) {
    console.warn("[Notifications] Channel setup skipped:", err);
  }
}

export function subscribeForegroundNotifications(onReceive: () => void): () => void {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications || typeof Notifications.addNotificationReceivedListener !== "function") {
      return () => {};
    }
    const sub = Notifications.addNotificationReceivedListener(() => {
      try {
        onReceive();
      } catch {}
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

export function subscribePushTokenRefresh(uid?: string): () => void {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications || typeof Notifications.addPushTokenListener !== "function") {
      return () => {};
    }
    const sub = Notifications.addPushTokenListener(async (tokenObj) => {
      const token = typeof tokenObj?.data === "string" ? tokenObj.data : "";
      if (token) {
        const activeUid = uid || useAppStore.getState().user?.uid;
        if (activeUid) {
          await registerNotificationTokenApi(token, activeUid, Platform.OS, "Android Device").catch(() => {});
        }
      }
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

function parseTimeHHMM(hhmm: string, defaultHour: number, defaultMinute: number): { hour: number; minute: number } {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: defaultHour, minute: defaultMinute };
  const hour = Math.min(23, Math.max(0, Number(m[1])));
  const minute = Math.min(59, Math.max(0, Number(m[2])));
  return { hour, minute };
}

export async function syncLocalScheduledNotifications(
  prefs: MobileNotificationPreferences
): Promise<{ scheduled: number; note: string }> {
  if (Platform.OS === "web") return { scheduled: 0, note: "Web environment" };
  const Notifications = getNotificationsModule();
  if (!Notifications || typeof Notifications.scheduleNotificationAsync !== "function") {
    return {
      scheduled: 0,
      note: "Local alarm scheduling requires KhetiSaathi Development/Standalone Android build; preferences synced to server.",
    };
  }
  try {
    if (typeof Notifications.cancelAllScheduledNotificationsAsync === "function") {
      await Notifications.cancelAllScheduledNotificationsAsync();
    }
    if (!prefs.enabled || !prefs.dailyFarmAction) {
      return { scheduled: 0, note: "Scheduled reminders paused per user preference." };
    }

    await ensureAndroidNotificationChannel();
    const morning = parseTimeHHMM(prefs.morningTime, 7, 0);
    const titleMorning =
      prefs.language === "mr"
        ? "आजचे शेती काम तयार आहे"
        : prefs.language === "hi"
        ? "आज का कृषि कार्य तैयार है"
        : "Today's Farm Action Ready";
    const bodyMorning =
      prefs.language === "mr"
        ? "तुमच्या पिकासाठी आणि हवामानानुसार आजचा AI सल्ला पहा."
        : prefs.language === "hi"
        ? "अपनी फसल और मौसम के अनुसार आज की AI सलाह देखें।"
        : "Open KhetiSaathi to view your personalized crop & weather advice.";

    await Notifications.scheduleNotificationAsync({
      content: {
        title: titleMorning,
        body: bodyMorning,
        data: { route: "/(tabs)" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes?.DAILY ?? "daily",
        hour: morning.hour,
        minute: morning.minute,
        channelId: DAILY_ACTION_CHANNEL_ID,
      } as any,
    });

    let count = 1;
    if (prefs.eveningEnabled) {
      const evening = parseTimeHHMM(prefs.eveningTime, 18, 0);
      const titleEve =
        prefs.language === "mr"
          ? "संध्याकाळची शेती तपासणी"
          : prefs.language === "hi"
          ? "शाम की खेत जांच"
          : "Evening Farm Check-In";
      const bodyEve =
        prefs.language === "mr"
          ? "आजची कामे पूर्ण झाली असल्यास 'Done' नोंदवा आणि उद्याचे हवामान पहा."
          : prefs.language === "hi"
          ? "यदि आज का कार्य पूरा हो गया हो तो 'Done' चुनें और कल का मौसम देखें।"
          : "Mark today's farm action as Done if completed and check tomorrow's forecast.";

      await Notifications.scheduleNotificationAsync({
        content: {
          title: titleEve,
          body: bodyEve,
          data: { route: "/(tabs)" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes?.DAILY ?? "daily",
          hour: evening.hour,
          minute: evening.minute,
          channelId: DAILY_ACTION_CHANNEL_ID,
        } as any,
      });
      count += 1;
    }

    return { scheduled: count, note: `Scheduled ${count} daily Android reminder(s).` };
  } catch (err) {
    return {
      scheduled: 0,
      note: (err as Error)?.message || "Could not schedule local reminders",
    };
  }
}

export function subscribeNotificationTap(onRoute: (route: string) => void): () => void {
  try {
    const Notifications = getNotificationsModule();
    if (!Notifications || typeof Notifications.addNotificationResponseReceivedListener !== "function") {
      return () => {};
    }
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = response?.notification?.request?.content?.data?.route;
      if (typeof route === "string" && route.startsWith("/")) {
        onRoute(route);
      } else {
        onRoute("/notifications");
      }
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

export async function checkNetworkConnectivity(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    const online = Boolean(state.isConnected && state.isInternetReachable !== false);
    useAppStore.getState().setIsOnline(online);
    return online;
  } catch {
    return true;
  }
}

export interface NotificationPermissionReport {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
  pushToken?: string | null;
  tokenStatus: string;
}

export async function getNotificationPermissionState(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
  status: string;
  note?: string;
}> {
  if (Platform.OS === "web") {
    return { granted: false, canAskAgain: false, status: "web-unsupported" };
  }
  const Notifications = getNotificationsModule();
  if (!Notifications) {
    return {
      granted: false,
      canAskAgain: false,
      status: "unavailable",
      note: "In-app notification feed is active. Device tray alerts require KhetiSaathi standalone APK build.",
    };
  }
  try {
    const res = await Notifications.getPermissionsAsync();
    return {
      granted: res.status === "granted",
      canAskAgain: res.canAskAgain ?? true,
      status: res.status,
    };
  } catch {
    return { granted: false, canAskAgain: true, status: "unknown" };
  }
}

export async function registerForLocalNotifications(requestIfUndetermined = true): Promise<NotificationPermissionReport> {
  if (Platform.OS === "web") {
    return {
      granted: false,
      canAskAgain: false,
      status: "web-unsupported",
      tokenStatus: "Push tokens disabled on web",
    };
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) {
    return {
      granted: false,
      canAskAgain: false,
      status: "unavailable",
      pushToken: null,
      tokenStatus: "Native ExpoApplication/Notifications module unavailable in Expo Go; use KhetiSaathi APK for OS tray alerts.",
    };
  }

  try {
    await ensureAndroidNotificationChannel();

    const current = await Notifications.getPermissionsAsync();
    let finalStatus = current.status;
    let canAskAgain = current.canAskAgain ?? true;

    if (finalStatus !== "granted" && requestIfUndetermined) {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
      canAskAgain = requested.canAskAgain ?? true;
    }

    if (finalStatus !== "granted") {
      return {
        granted: false,
        canAskAgain,
        status: finalStatus,
        pushToken: null,
        tokenStatus: "Android notification permission denied",
      };
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId ||
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

    if (!projectId) {
      return {
        granted: true,
        canAskAgain,
        status: finalStatus,
        pushToken: null,
        tokenStatus: "Local notifications active (FCM/EAS projectId not configured for remote push)",
      };
    }

    try {
      const tokenResp = await Notifications.getExpoPushTokenAsync({ projectId });
      if (tokenResp.data) {
        const uid = useAppStore.getState().user?.uid;
        if (uid) {
          await registerNotificationTokenApi(tokenResp.data, uid).catch(() => {});
        }
        return {
          granted: true,
          canAskAgain,
          status: finalStatus,
          pushToken: tokenResp.data,
          tokenStatus: "Remote push + local notifications registered",
        };
      }
    } catch (tokenErr) {
      return {
        granted: true,
        canAskAgain,
        status: finalStatus,
        pushToken: null,
        tokenStatus: `Local alerts active; remote push requires google-services.json (${(tokenErr as Error)?.message || "unconfigured"})`,
      };
    }

    return {
      granted: true,
      canAskAgain,
      status: finalStatus,
      pushToken: null,
      tokenStatus: "Local notifications active",
    };
  } catch (err) {
    console.warn("[Notifications] Permission warning:", err);
    return {
      granted: false,
      canAskAgain: true,
      status: "error",
      pushToken: null,
      tokenStatus: (err as Error)?.message || "Notification error",
    };
  }
}

export async function scheduleAdvisoryNotification(
  title: string,
  body: string,
  targetRoute?: string
): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;
  try {
    const enabled = useAppStore.getState().notificationsEnabled;
    if (!enabled) return false;
    await ensureAndroidNotificationChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { route: targetRoute || "/notifications" },
      },
      trigger: null,
    });
    return true;
  } catch (err) {
    console.warn("[Notifications] Schedule skipped:", err);
    return false;
  }
}

export async function registerOpportunisticBackgroundSync(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    ensureBackgroundTaskDefined();
    const BackgroundTask = getBackgroundTaskModule();
    if (!BackgroundTask) return;
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Available) {
      await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, {
        minimumInterval: 60 * 12,
      });
    }
  } catch (err) {
    console.warn("[BackgroundTask] Registration skipped:", err);
  }
}
