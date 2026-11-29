/**
 * KHETISAATHI — SMART NOTIFICATION ENGINE & PUSH DELIVERY SERVICE
 *
 * Single unified notification layer handling:
 * - Only the 7 permitted agricultural notification categories
 * - Per-user notification preferences (Firebase RTDB + Firestore)
 * - Smart farm/weather/stage/irrigation/fertilizer/pest notification generation
 * - Push token registration, refresh & invalid token cleanup (Expo Push API)
 * - Idempotent delivery tracking & safe retry handling
 */

import { adminDb, adminRtdb, RTDB_BASE_URL } from "../firebaseAdmin.ts";
import type { FarmActionOutput } from "./validator.ts";

export type NotificationCategory =
  | "daily_farm_action"
  | "weather_alert"
  | "irrigation_reminder"
  | "fertilizer_reminder"
  | "pest_disease_alert"
  | "crop_growth_stage"
  | "farm_activity_reminder";

export const ALLOWED_NOTIFICATION_CATEGORIES: readonly NotificationCategory[] = [
  "daily_farm_action",
  "weather_alert",
  "irrigation_reminder",
  "fertilizer_reminder",
  "pest_disease_alert",
  "crop_growth_stage",
  "farm_activity_reminder",
] as const;

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface SmartAgriNotification {
  id: string;
  uid: string;
  category: NotificationCategory;
  type: NotificationCategory;
  title: LocalizedText;
  description: LocalizedText;
  priority: "high" | "medium" | "low";
  severity: "alert" | "warning" | "info";
  crop?: string;
  dateKey: string;
  timestamp: string;
  isRead: boolean;
  actionUrl: string;
  targetRoute: string;
  deliveryChannel?: "in_app" | "expo_push" | "whatsapp" | "sms";
}

export interface NotificationPreferences {
  enabled: boolean;
  dailyFarmAction: boolean;
  weatherAlerts: boolean;
  irrigationReminders: boolean;
  cropReminders: boolean;
  fertilizerReminders: boolean;
  morningTime: string; // HH:mm IST, default "07:00"
  eveningTime: string; // HH:mm IST, default "18:00"
  eveningEnabled: boolean;
  language: "mr" | "hi" | "en";
  updatedAt?: string;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: true,
  dailyFarmAction: true,
  weatherAlerts: true,
  irrigationReminders: true,
  cropReminders: true,
  fertilizerReminders: true,
  morningTime: "07:00",
  eveningTime: "18:00",
  eveningEnabled: false,
  language: "mr",
};

export interface PushTokenRecord {
  token: string;
  platform: "android" | "ios" | "web" | "unknown";
  deviceName?: string;
  updatedAt: string;
}

export interface UserNotificationsMeta {
  readIds: string[];
  deletedIds: string[];
  custom: SmartAgriNotification[];
  pushTokens: PushTokenRecord[];
}

export interface FarmerRecipient {
  uid: string;
  name: string;
  phone: string;
  language?: "mr" | "hi" | "en";
  district?: string;
}

export interface DeliveryLog {
  deliveryId: string;
  recipientId: string;
  phone: string;
  urgency: string;
  message: string;
  reason: string;
  channel: "in_app" | "expo_push" | "whatsapp" | "sms";
  category?: NotificationCategory;
  timestamp: string;
  status: "delivered" | "queued" | "failed" | "skipped_preference" | "no_token";
  error?: string;
}

const deliveryLogs: DeliveryLog[] = [];

async function withDbTimeout<T>(promise: Promise<T>, ms = 2500): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    if (typeof (timer as { unref?: () => void }).unref === "function") {
      (timer as { unref: () => void }).unref();
    }
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

export function sanitizePreferences(raw: Partial<NotificationPreferences> | null | undefined): NotificationPreferences {
  const timePattern = /^([01]?\d|2[0-3]):([0-5]\d)$/;
  return {
    enabled: raw?.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_NOTIFICATION_PREFERENCES.enabled,
    dailyFarmAction:
      raw?.dailyFarmAction !== undefined
        ? Boolean(raw.dailyFarmAction)
        : DEFAULT_NOTIFICATION_PREFERENCES.dailyFarmAction,
    weatherAlerts:
      raw?.weatherAlerts !== undefined
        ? Boolean(raw.weatherAlerts)
        : DEFAULT_NOTIFICATION_PREFERENCES.weatherAlerts,
    irrigationReminders:
      raw?.irrigationReminders !== undefined
        ? Boolean(raw.irrigationReminders)
        : DEFAULT_NOTIFICATION_PREFERENCES.irrigationReminders,
    cropReminders:
      raw?.cropReminders !== undefined
        ? Boolean(raw.cropReminders)
        : DEFAULT_NOTIFICATION_PREFERENCES.cropReminders,
    fertilizerReminders:
      raw?.fertilizerReminders !== undefined
        ? Boolean(raw.fertilizerReminders)
        : DEFAULT_NOTIFICATION_PREFERENCES.fertilizerReminders,
    morningTime:
      typeof raw?.morningTime === "string" && timePattern.test(raw.morningTime.trim())
        ? raw.morningTime.trim().padStart(5, "0")
        : DEFAULT_NOTIFICATION_PREFERENCES.morningTime,
    eveningTime:
      typeof raw?.eveningTime === "string" && timePattern.test(raw.eveningTime.trim())
        ? raw.eveningTime.trim().padStart(5, "0")
        : DEFAULT_NOTIFICATION_PREFERENCES.eveningTime,
    eveningEnabled:
      raw?.eveningEnabled !== undefined
        ? Boolean(raw.eveningEnabled)
        : DEFAULT_NOTIFICATION_PREFERENCES.eveningEnabled,
    language: raw?.language === "hi" || raw?.language === "en" || raw?.language === "mr" ? raw.language : "mr",
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
}

export async function loadNotificationPreferences(uid: string): Promise<NotificationPreferences> {
  if (adminRtdb) {
    const snap = await withDbTimeout(adminRtdb.ref(`users/${uid}/notification_preferences`).once("value"));
    if (snap && snap.exists()) return sanitizePreferences(snap.val());
  }
  if (adminDb) {
    const doc = await withDbTimeout(
      adminDb.collection("users").doc(uid).collection("meta").doc("notification_preferences").get()
    );
    if (doc && doc.exists) return sanitizePreferences(doc.data() as Partial<NotificationPreferences>);
  }
  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/notification_preferences.json`, {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "object") return sanitizePreferences(val);
    }
  } catch {}
  return { ...DEFAULT_NOTIFICATION_PREFERENCES };
}

export async function saveNotificationPreferences(
  uid: string,
  updates: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const current = await loadNotificationPreferences(uid);
  const merged = sanitizePreferences({
    ...current,
    ...updates,
    updatedAt: new Date().toISOString(),
  });
  const clean = JSON.parse(JSON.stringify(merged));

  if (adminRtdb) {
    await adminRtdb.ref(`users/${uid}/notification_preferences`).set(clean).catch(() => {});
  }
  if (adminDb) {
    await adminDb.collection("users").doc(uid).collection("meta").doc("notification_preferences").set(clean).catch(() => {});
  }
  await fetch(`${RTDB_BASE_URL}/users/${uid}/notification_preferences.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clean),
    signal: AbortSignal.timeout(3500),
  }).catch(() => {});

  return merged;
}

function normalizeTokensList(raw: unknown): PushTokenRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: PushTokenRecord[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const token = typeof item === "string" ? item.trim() : typeof (item as PushTokenRecord)?.token === "string" ? (item as PushTokenRecord).token.trim() : "";
    if (!token || seen.has(token)) continue;
    seen.add(token);
    if (typeof item === "string") {
      out.push({ token, platform: "android", updatedAt: new Date().toISOString() });
    } else {
      out.push({
        token,
        platform: (item as PushTokenRecord).platform || "android",
        deviceName: (item as PushTokenRecord).deviceName,
        updatedAt: (item as PushTokenRecord).updatedAt || new Date().toISOString(),
      });
    }
  }
  return out.slice(0, 8);
}

export async function readUserNotificationsMeta(uid: string): Promise<UserNotificationsMeta> {
  const empty: UserNotificationsMeta = { readIds: [], deletedIds: [], custom: [], pushTokens: [] };

  const normalizeMeta = (data: Record<string, unknown>): UserNotificationsMeta => ({
    readIds: Array.isArray(data.readIds) ? data.readIds.map(String) : [],
    deletedIds: Array.isArray(data.deletedIds) ? data.deletedIds.map(String) : [],
    custom: Array.isArray(data.custom) ? (data.custom as SmartAgriNotification[]) : [],
    pushTokens: normalizeTokensList(data.pushTokens),
  });

  if (adminRtdb) {
    const snap = await withDbTimeout(adminRtdb.ref(`users/${uid}/notifications_meta`).once("value"));
    if (snap && snap.exists() && typeof snap.val() === "object") {
      return normalizeMeta(snap.val());
    }
  }

  if (adminDb) {
    const doc = await withDbTimeout(
      adminDb.collection("users").doc(uid).collection("meta").doc("notifications").get()
    );
    if (doc && doc.exists) {
      return normalizeMeta(doc.data() as Record<string, unknown>);
    }
  }

  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/notifications_meta.json`, {
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === "object") {
        return normalizeMeta(data as Record<string, unknown>);
      }
    }
  } catch {}

  return empty;
}

export async function saveUserNotificationsMeta(uid: string, meta: UserNotificationsMeta): Promise<void> {
  const clean = JSON.parse(JSON.stringify(meta));
  let saved = false;
  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/notifications_meta`).set(clean);
      saved = true;
    } catch {}
  }
  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("meta").doc("notifications").set(clean);
      saved = true;
    } catch {}
  }
  if (!saved) {
    await fetch(`${RTDB_BASE_URL}/users/${uid}/notifications_meta.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean),
      signal: AbortSignal.timeout(4000),
    });
  }
}

export function isCategoryAllowed(category: NotificationCategory, prefs: NotificationPreferences): boolean {
  if (!prefs.enabled) return false;
  switch (category) {
    case "daily_farm_action":
      return prefs.dailyFarmAction;
    case "weather_alert":
      return prefs.weatherAlerts;
    case "irrigation_reminder":
      return prefs.irrigationReminders;
    case "fertilizer_reminder":
      return prefs.fertilizerReminders;
    case "crop_growth_stage":
    case "farm_activity_reminder":
    case "pest_disease_alert":
      return prefs.cropReminders;
    default:
      return true;
  }
}

export interface SmartNotifGenerationInput {
  uid: string;
  dateKey: string;
  crop: string;
  cropStage?: string;
  daysAfterSowing?: number | null;
  district?: string;
  rainProb?: number;
  tempMax?: number;
  windMaxKmh?: number;
  dailyAction?: FarmActionOutput | null;
  prefs: NotificationPreferences;
  isEveningSlot?: boolean;
}

/**
 * Generates contextual, idempotent smart farming notifications strictly from real farm data.
 */
export function generateSmartNotificationsForFarmer(input: SmartNotifGenerationInput): SmartAgriNotification[] {
  const { uid, dateKey, crop, cropStage, daysAfterSowing, district, rainProb, tempMax, windMaxKmh, dailyAction, prefs, isEveningSlot } = input;
  if (!prefs.enabled) return [];

  const nowIso = new Date().toISOString();
  const list: SmartAgriNotification[] = [];
  const cropLabel = crop || "Crop";

  // 1. Daily Farm Action Notification (Morning / Optional Evening reminder)
  if (isCategoryAllowed("daily_farm_action", prefs) && dailyAction) {
    const slotSuffix = isEveningSlot ? "evening" : "morning";
    list.push({
      id: `notif_${dateKey}_daily_farm_action_${slotSuffix}_${uid}`,
      uid,
      category: "daily_farm_action",
      type: "daily_farm_action",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: dailyAction.urgency,
      severity: dailyAction.urgency === "high" ? "alert" : dailyAction.urgency === "medium" ? "warning" : "info",
      actionUrl: "/dashboard#today-farm-action",
      targetRoute: "/(tabs)",
      title: isEveningSlot
        ? {
            en: `Evening Check: ${cropLabel} Farm Action`,
            hi: `शाम की जांच: ${cropLabel} कृषि सलाह`,
            mr: `संध्याकाळची आठवण: ${cropLabel} कृषी सल्ला`,
          }
        : {
            en: `Good morning! Today's ${cropLabel} farm action is ready`,
            hi: `सुप्रभात! आपकी ${cropLabel} फसल की आज की सलाह तैयार है`,
            mr: `सुप्रभात! आजचा ${cropLabel} पिकाचा कृषी सल्ला तयार आहे`,
          },
      description: {
        en: dailyAction.message,
        hi: dailyAction.message,
        mr: dailyAction.message,
      },
    });
  }

  // 2. Weather Alert (only when real Open-Meteo forecast indicates rainfall/heat/wind threshold)
  if (isCategoryAllowed("weather_alert", prefs) && typeof rainProb === "number" && rainProb >= 55) {
    list.push({
      id: `notif_${dateKey}_weather_alert_rain_${uid}`,
      uid,
      category: "weather_alert",
      type: "weather_alert",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: rainProb >= 70 ? "high" : "medium",
      severity: rainProb >= 70 ? "alert" : "warning",
      actionUrl: "/dashboard#today-farm-action",
      targetRoute: "/weather",
      title: {
        en: `Rain Forecast Alert (${rainProb}%) — ${district || "Your Area"}`,
        hi: `बारिश चेतावनी (${rainProb}%) — ${district || "आपका क्षेत्र"}`,
        mr: `पावसाचा इशारा (${rainProb}%) — ${district || "तुमचा परिसर"}`,
      },
      description: {
        en: `Rain (${rainProb}%) is forecast in ${district || "your area"}. Review field drainage conditions before spraying or fertilizing ${cropLabel}.`,
        hi: `${district || "आपके क्षेत्र"} में ${rainProb}% बारिश की संभावना है। ${cropLabel} में जल निकासी की जांच करें और छिड़काव टालें।`,
        mr: `${district || "तुमच्या परिसरात"} ${rainProb}% पावसाची शक्यता आहे. ${cropLabel} शेतातील निचरा तपासा आणि फवारणी पुढे ढकला.`,
      },
    });
  } else if (isCategoryAllowed("weather_alert", prefs) && typeof tempMax === "number" && tempMax >= 38) {
    list.push({
      id: `notif_${dateKey}_weather_alert_heat_${uid}`,
      uid,
      category: "weather_alert",
      type: "weather_alert",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: "high",
      severity: "warning",
      actionUrl: "/dashboard#today-farm-action",
      targetRoute: "/weather",
      title: {
        en: `High Temperature Alert (${Math.round(tempMax)}°C)`,
        hi: `तेज गर्मी चेतावनी (${Math.round(tempMax)}°C)`,
        mr: `उष्णतेचा इशारा (${Math.round(tempMax)}°C)`,
      },
      description: {
        en: `Peak heat around ${Math.round(tempMax)}°C expected. Protect ${cropLabel} with evening moisture management.`,
        hi: `${Math.round(tempMax)}°C के आसपास तेज गर्मी संभावित है। ${cropLabel} के लिए शाम को नमी प्रबंधन करें।`,
        mr: `तापमान ${Math.round(tempMax)}°C पर्यंत जाण्याची शक्यता आहे. ${cropLabel} साठी संध्याकाळी ओलावा राखा.`,
      },
    });
  } else if (isCategoryAllowed("weather_alert", prefs) && typeof windMaxKmh === "number" && windMaxKmh >= 22) {
    list.push({
      id: `notif_${dateKey}_weather_alert_wind_${uid}`,
      uid,
      category: "weather_alert",
      type: "weather_alert",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: "medium",
      severity: "warning",
      actionUrl: "/weather",
      targetRoute: "/weather",
      title: {
        en: `Strong Wind Advisory (${Math.round(windMaxKmh)} km/h)`,
        hi: `तेज हवा सलाह (${Math.round(windMaxKmh)} किमी/घंटा)`,
        mr: `जोरदार वाऱ्याचा इशारा (${Math.round(windMaxKmh)} किमी/तास)`,
      },
      description: {
        en: `Wind speeds near ${Math.round(windMaxKmh)} km/h may cause spray drift. Avoid foliar sprays on ${cropLabel}.`,
        hi: `${Math.round(windMaxKmh)} किमी/घंटा हवा के कारण छिड़काव टालें।`,
        mr: `${Math.round(windMaxKmh)} किमी/तास वाऱ्यामुळे फवारणी टाळा.`,
      },
    });
  }

  // 3. Irrigation Reminder (when dry & crop actively growing)
  if (
    isCategoryAllowed("irrigation_reminder", prefs) &&
    (rainProb === undefined || rainProb < 40) &&
    typeof daysAfterSowing === "number"
  ) {
    list.push({
      id: `notif_${dateKey}_irrigation_${uid}`,
      uid,
      category: "irrigation_reminder",
      type: "irrigation_reminder",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: typeof tempMax === "number" && tempMax >= 35 ? "medium" : "low",
      severity: "info",
      actionUrl: "/dashboard#today-farm-action",
      targetRoute: "/(tabs)",
      title: {
        en: `Irrigation Check: ${cropLabel}`,
        hi: `सिंचाई जांच: ${cropLabel}`,
        mr: `सिंचन तपासणी: ${cropLabel}`,
      },
      description: {
        en: `Review root-zone soil moisture before scheduling irrigation for ${cropLabel} (${daysAfterSowing} DAS).`,
        hi: `${cropLabel} (${daysAfterSowing} दिन) के लिए सिंचाई से पहले मिट्टी की नमी की जांच करें।`,
        mr: `${cropLabel} (${daysAfterSowing} दिवस) साठी पाणी देण्यापूर्वी मुळांजवळील ओलावा तपासा.`,
      },
    });
  }

  // 4. Crop Growth Stage Reminder (at key stage milestones if DAS is known)
  if (
    isCategoryAllowed("crop_growth_stage", prefs) &&
    cropStage &&
    typeof daysAfterSowing === "number" &&
    daysAfterSowing > 0 &&
    daysAfterSowing % 7 <= 1
  ) {
    list.push({
      id: `notif_${dateKey}_crop_stage_${uid}`,
      uid,
      category: "crop_growth_stage",
      type: "crop_growth_stage",
      crop: cropLabel,
      dateKey,
      timestamp: nowIso,
      isRead: false,
      priority: "medium",
      severity: "info",
      actionUrl: "/dashboard#today-farm-action",
      targetRoute: "/(tabs)",
      title: {
        en: `${cropLabel} Growth Stage Milestone`,
        hi: `${cropLabel} वृद्धि चरण अपडेट`,
        mr: `${cropLabel} वाढीचा टप्पा अद्ययावत`,
      },
      description: {
        en: `Your registered ${cropLabel} plot is in ${cropStage} (${daysAfterSowing} DAS). Check today's farming advisory.`,
        hi: `आपकी पंजीकृत ${cropLabel} फसल '${cropStage}' (${daysAfterSowing} दिन) में है। आज की सलाह देखें।`,
        mr: `तुमचे ${cropLabel} पीक '${cropStage}' (${daysAfterSowing} दिवस) टप्प्यात आहे. आजचा सल्ला पहा.`,
      },
    });
  }

  return list;
}

/**
 * Persists newly generated smart notifications into Firebase without duplicates or reviving deleted IDs.
 */
export async function persistSmartNotificationsForUser(
  uid: string,
  newItems: SmartAgriNotification[]
): Promise<{ added: SmartAgriNotification[]; totalStored: number }> {
  if (!newItems || newItems.length === 0) {
    return { added: [], totalStored: 0 };
  }

  const meta = await readUserNotificationsMeta(uid);
  const existingIds = new Set(meta.custom.map((n) => n.id));
  const deletedSet = new Set(meta.deletedIds);

  const toAdd = newItems.filter((item) => !existingIds.has(item.id) && !deletedSet.has(item.id));
  if (toAdd.length === 0) {
    return { added: [], totalStored: meta.custom.length };
  }

  meta.custom = [...toAdd, ...meta.custom].slice(0, 60);
  await saveUserNotificationsMeta(uid, meta);
  return { added: toAdd, totalStored: meta.custom.length };
}

/**
 * Real Expo Push notification dispatcher with retries, token validation, and invalid-token cleanup.
 */
export async function sendExpoPushNotifications(
  uid: string,
  notification: {
    id: string;
    title: string;
    body: string;
    category: NotificationCategory;
    route?: string;
    data?: Record<string, unknown>;
  },
  prefs?: NotificationPreferences
): Promise<{
  status: "delivered" | "skipped_preference" | "no_token" | "failed";
  sentCount: number;
  removedInvalidTokens: string[];
  error?: string;
}> {
  const effectivePrefs = prefs || (await loadNotificationPreferences(uid));
  if (!isCategoryAllowed(notification.category, effectivePrefs)) {
    return { status: "skipped_preference", sentCount: 0, removedInvalidTokens: [] };
  }

  const meta = await readUserNotificationsMeta(uid);
  const tokens = meta.pushTokens.map((t) => t.token).filter((t) => t.startsWith("ExponentPushToken") || t.startsWith("ExpoPushToken"));

  if (tokens.length === 0) {
    return { status: "no_token", sentCount: 0, removedInvalidTokens: [] };
  }

  const messages = tokens.map((to) => ({
    to,
    sound: "default",
    title: notification.title,
    body: notification.body,
    channelId: "khetisaathi-alerts",
    data: {
      notificationId: notification.id,
      category: notification.category,
      route: notification.route || "/(tabs)",
      ...(notification.data || {}),
    },
  }));

  let lastError = "";
  const invalidTokens: string[] = [];
  let sentCount = 0;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        lastError = `Expo Push HTTP ${res.status}`;
        if (res.status >= 500 || res.status === 429) continue;
        break;
      }

      const json = (await res.json().catch(() => ({}))) as {
        data?: Array<{ status?: string; details?: { error?: string }; message?: string }>;
      };
      const tickets = Array.isArray(json?.data) ? json.data : [];

      tickets.forEach((ticket, i) => {
        const token = tokens[i];
        if (ticket?.status === "ok") {
          sentCount++;
        } else if (ticket?.details?.error === "DeviceNotRegistered" && token) {
          invalidTokens.push(token);
        } else if (ticket?.message) {
          lastError = ticket.message;
        }
      });

      if (invalidTokens.length > 0) {
        meta.pushTokens = meta.pushTokens.filter((t) => !invalidTokens.includes(t.token));
        await saveUserNotificationsMeta(uid, meta);
      }

      const finalStatus = sentCount > 0 ? "delivered" : "failed";
      await recordDeliveryStatus(uid, {
        deliveryId: `push_${Date.now()}_${uid.slice(-4)}`,
        recipientId: uid,
        phone: "",
        urgency: "medium",
        message: notification.body,
        reason: notification.title,
        channel: "expo_push",
        category: notification.category,
        timestamp: new Date().toISOString(),
        status: finalStatus,
        error: lastError || undefined,
      });

      return {
        status: finalStatus,
        sentCount,
        removedInvalidTokens: invalidTokens,
        error: lastError || undefined,
      };
    } catch (err) {
      lastError = (err as Error)?.message || "Expo Push request error";
    }
  }

  await recordDeliveryStatus(uid, {
    deliveryId: `push_err_${Date.now()}_${uid.slice(-4)}`,
    recipientId: uid,
    phone: "",
    urgency: "medium",
    message: notification.body,
    reason: notification.title,
    channel: "expo_push",
    category: notification.category,
    timestamp: new Date().toISOString(),
    status: "failed",
    error: lastError,
  });

  return {
    status: "failed",
    sentCount: 0,
    removedInvalidTokens: invalidTokens,
    error: lastError,
  };
}

async function recordDeliveryStatus(uid: string, log: DeliveryLog) {
  deliveryLogs.unshift(log);
  if (deliveryLogs.length > 100) deliveryLogs.pop();

  if (adminRtdb) {
    await adminRtdb.ref(`users/${uid}/notification_deliveries/${log.deliveryId}`).set(JSON.parse(JSON.stringify(log))).catch(() => {});
  }
}

/**
 * Isolated delivery function used by Cron & Smart Notification scheduler.
 * Dispatches in-app notification + Expo Push (when token registered and preference allows).
 */
export async function sendMessage(
  farmer: FarmerRecipient,
  action: FarmActionOutput,
  channel: "in_app" | "expo_push" | "whatsapp" | "sms" = "in_app"
): Promise<{ success: boolean; deliveryId: string; channel: string; pushStatus?: string }> {
  const deliveryId = `del-${Date.now()}-${farmer.uid.slice(-4)}`;

  const log: DeliveryLog = {
    deliveryId,
    recipientId: farmer.uid,
    phone: farmer.phone,
    urgency: action.urgency,
    message: action.message,
    reason: action.reason,
    channel,
    category: "daily_farm_action",
    timestamp: new Date().toISOString(),
    status: "delivered",
  };

  await recordDeliveryStatus(farmer.uid, log);

  let pushStatus: string | undefined;
  if (channel === "expo_push" || channel === "in_app") {
    const lang = farmer.language || "mr";
    const title =
      lang === "mr"
        ? "सुप्रभात! आजचा शेती सल्ला तयार आहे"
        : lang === "hi"
        ? "सुप्रभात! आज का कृषि कार्य तैयार है"
        : "Good morning! Today's Farm Action is ready";

    const pushRes = await sendExpoPushNotifications(farmer.uid, {
      id: deliveryId,
      title,
      body: action.message,
      category: "daily_farm_action",
      route: "/(tabs)",
      data: { urgency: action.urgency },
    });
    pushStatus = pushRes.status;
  }

  return {
    success: true,
    deliveryId,
    channel,
    pushStatus,
  };
}

export function getRecentDeliveries(): DeliveryLog[] {
  return [...deliveryLogs];
}
