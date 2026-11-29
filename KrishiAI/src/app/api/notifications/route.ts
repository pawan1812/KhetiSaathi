import { NextRequest, NextResponse } from "next/server";
import { findUserByUid } from "@/lib/serverAuth";
import { adminRtdb, RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import {
  getDistrictCoordinates,
  getISTDateKey,
  runFarmActionAgent,
} from "@/lib/agent/farmAgent";
import { get_crop_stage, get_weather_forecast } from "@/lib/agent/tools";
import {
  ALLOWED_NOTIFICATION_CATEGORIES,
  generateSmartNotificationsForFarmer,
  isCategoryAllowed,
  loadNotificationPreferences,
  persistSmartNotificationsForUser,
  readUserNotificationsMeta,
  saveUserNotificationsMeta,
  sendExpoPushNotifications,
  type NotificationCategory,
  type SmartAgriNotification,
} from "@/lib/agent/notification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function resolveUid(req: NextRequest, bodyUid?: string): string {
  const { searchParams } = new URL(req.url);
  return (
    bodyUid ||
    searchParams.get("uid") ||
    req.headers.get("x-khetisaathi-uid") ||
    req.cookies.get("khetisaathi_uid")?.value ||
    "user-001"
  );
}

async function ensureTodaysSmartNotifications(uid: string) {
  const prefs = await loadNotificationPreferences(uid);
  if (!prefs.enabled) return prefs;

  const dateKey = getISTDateKey();
  const meta = await readUserNotificationsMeta(uid);
  const alreadyHasDailyForToday =
    meta.custom.some((n) => n.id.includes(`notif_${dateKey}_daily_farm_action`)) ||
    meta.deletedIds.some((id) => id.includes(`notif_${dateKey}_daily_farm_action`));

  if (alreadyHasDailyForToday) return prefs;

  // Build real smart alerts from farmer's profile, crops & Open-Meteo weather
  const user = await findUserByUid(uid);
  let cropsList: Array<{ cropName?: string; cropId?: string; sowingDate?: string; status?: string }> = [];
  if (adminRtdb) {
    try {
      const snap = await adminRtdb.ref(`users/${uid}/crops`).once("value");
      if (snap.exists()) {
        const val = snap.val();
        cropsList = Array.isArray(val) ? val : Object.values(val || {});
      }
    } catch {}
  } else {
    try {
      const r = await fetch(`${RTDB_BASE_URL}/users/${uid}/crops.json`, { signal: AbortSignal.timeout(2000) });
      if (r.ok) {
        const val = await r.json();
        if (val) cropsList = Array.isArray(val) ? val : Object.values(val);
      }
    } catch {}
  }

  const activeCrop = cropsList.find((c) => c?.status === "active") || cropsList[0];
  const cropName = activeCrop?.cropName || activeCrop?.cropId || user?.crops?.[0] || "Cotton";
  const sowingDate = activeCrop?.sowingDate || null;
  const district = user?.district || "Nashik";
  const coords = getDistrictCoordinates(district);
  const stageInfo = get_crop_stage(cropName, sowingDate);
  const weatherInfo = await get_weather_forecast(coords.lat, coords.lon).catch(() => null);

  let dailyAction = await (async () => {
    if (adminRtdb) {
      try {
        const snap = await adminRtdb.ref(`users/${uid}/farmActionDaily/${dateKey}`).once("value");
        if (snap.exists()) return snap.val();
      } catch {}
    }
    return null;
  })();

  if (!dailyAction) {
    const res = await runFarmActionAgent(
      {
        uid,
        name: user?.name,
        language: prefs.language,
        crop: cropName,
        sowing_date: sowingDate,
        district,
        latitude: coords.lat,
        longitude: coords.lon,
        acres: user?.acres,
      },
      7000
    );
    dailyAction = res.action;
  }

  const generated = generateSmartNotificationsForFarmer({
    uid,
    dateKey,
    crop: cropName,
    cropStage: stageInfo.stage_name_en,
    daysAfterSowing: stageInfo.days_after_sowing,
    district,
    rainProb: weatherInfo?.rain_probability_max_next_24h,
    tempMax: weatherInfo?.temp_max,
    windMaxKmh: weatherInfo?.wind_speed_max_kmh,
    dailyAction,
    prefs,
  });

  await persistSmartNotificationsForUser(uid, generated);
  return prefs;
}

export async function GET(req: NextRequest) {
  try {
    const uid = resolveUid(req);
    const { searchParams } = new URL(req.url);
    const categoryFilter = (searchParams.get("category") || searchParams.get("type") || "all").toLowerCase();

    const prefs = await ensureTodaysSmartNotifications(uid);
    const meta = await readUserNotificationsMeta(uid);
    const deletedSet = new Set(meta.deletedIds);
    const readSet = new Set(meta.readIds);

    const visibleAll: SmartAgriNotification[] = (meta.custom || [])
      .filter((n) => {
        if (!n || !n.id || deletedSet.has(n.id)) return false;
        const cat = (n.category || n.type) as NotificationCategory;
        if (!ALLOWED_NOTIFICATION_CATEGORIES.includes(cat)) return false;
        return isCategoryAllowed(cat, prefs);
      })
      .map((n) => ({
        ...n,
        isRead: Boolean(n.isRead || readSet.has(n.id)),
      }))
      .sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));

    const filtered =
      categoryFilter && categoryFilter !== "all"
        ? visibleAll.filter(
            (n) => (n.category || n.type).toLowerCase() === categoryFilter
          )
        : visibleAll;

    const unreadCount = visibleAll.filter((n) => !n.isRead).length;

    return NextResponse.json({
      success: true,
      uid,
      unreadCount,
      notifications: filtered,
      preferences: prefs,
      registeredTokensCount: meta.pushTokens.length,
    });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const meta = await readUserNotificationsMeta(uid);

    if (body.action === "register_token" && body.token) {
      const cleanToken = String(body.token).trim();
      const platform =
        body.platform === "android" || body.platform === "ios" || body.platform === "web"
          ? body.platform
          : "android";
      const nowIso = new Date().toISOString();
      meta.pushTokens = [
        {
          token: cleanToken,
          platform,
          deviceName: body.deviceName ? String(body.deviceName) : undefined,
          updatedAt: nowIso,
        },
        ...meta.pushTokens.filter((t) => t.token !== cleanToken),
      ].slice(0, 8);

      await saveUserNotificationsMeta(uid, meta);
      return NextResponse.json({
        success: true,
        message: "Push token registered",
        registeredTokensCount: meta.pushTokens.length,
      });
    }

    if (body.action === "unregister_token" && body.token) {
      const cleanToken = String(body.token).trim();
      meta.pushTokens = meta.pushTokens.filter((t) => t.token !== cleanToken);
      await saveUserNotificationsMeta(uid, meta);
      return NextResponse.json({
        success: true,
        registeredTokensCount: meta.pushTokens.length,
      });
    }

    if (body.action === "send_test_push") {
      const pushRes = await sendExpoPushNotifications(uid, {
        id: `test_push_${Date.now()}`,
        title: "KhetiSaathi Farm Alert",
        body: "Push notifications are connected. Tap to open Today's Farm Action.",
        category: "daily_farm_action",
        route: "/(tabs)",
      });
      return NextResponse.json({
        success: pushRes.status === "delivered",
        pushResult: pushRes,
      });
    }

    if (body.action === "generate_smart") {
      await ensureTodaysSmartNotifications(uid);
      const updated = await readUserNotificationsMeta(uid);
      return NextResponse.json({
        success: true,
        notifications: updated.custom,
      });
    }

    if (body.action === "create" && body.title && (body.description || body.message)) {
      const cat: NotificationCategory = ALLOWED_NOTIFICATION_CATEGORIES.includes(body.category || body.type)
        ? (body.category || body.type)
        : "farm_activity_reminder";
      const msgVal = body.description || body.message;
      const item: SmartAgriNotification = {
        id: `notif_${Date.now()}_${uid.slice(-4)}`,
        uid,
        category: cat,
        type: cat,
        title: typeof body.title === "string" ? { en: body.title, mr: body.title, hi: body.title } : body.title,
        description:
          typeof msgVal === "string" ? { en: msgVal, mr: msgVal, hi: msgVal } : msgVal,
        priority: body.priority === "high" || body.priority === "low" ? body.priority : "medium",
        severity: body.severity === "alert" || body.severity === "warning" ? body.severity : "info",
        crop: body.crop ? String(body.crop) : undefined,
        dateKey: getISTDateKey(),
        timestamp: new Date().toISOString(),
        isRead: false,
        actionUrl: body.actionUrl ? String(body.actionUrl) : "/dashboard#today-farm-action",
        targetRoute: body.targetRoute ? String(body.targetRoute) : "/(tabs)",
      };
      meta.custom = [item, ...meta.custom].slice(0, 60);
      await saveUserNotificationsMeta(uid, meta);
      return NextResponse.json({ success: true, notification: item });
    }

    // Default POST action: mark all visible notifications as read
    const allIds = (meta.custom || []).map((n) => n.id).filter(Boolean);
    meta.readIds = Array.from(new Set([...meta.readIds, ...allIds]));
    await saveUserNotificationsMeta(uid, meta);

    return NextResponse.json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error("POST /api/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update notifications" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const id = body.id ? String(body.id) : "";
    const isRead = body.isRead !== undefined ? Boolean(body.isRead) : true;

    if (!id) {
      return NextResponse.json({ success: false, error: "Notification id is required" }, { status: 400 });
    }

    const meta = await readUserNotificationsMeta(uid);
    if (isRead) {
      if (!meta.readIds.includes(id)) meta.readIds.push(id);
    } else {
      meta.readIds = meta.readIds.filter((r) => r !== id);
    }
    meta.custom = (meta.custom || []).map((n) => (n.id === id ? { ...n, isRead } : n));
    await saveUserNotificationsMeta(uid, meta);

    return NextResponse.json({
      success: true,
      id,
      isRead,
    });
  } catch (error) {
    console.error("PATCH /api/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update notification" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = resolveUid(req);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Notification id is required" }, { status: 400 });
    }

    const meta = await readUserNotificationsMeta(uid);
    if (!meta.deletedIds.includes(id)) meta.deletedIds.push(id);
    meta.custom = meta.custom.filter((n) => n.id !== id);
    await saveUserNotificationsMeta(uid, meta);

    return NextResponse.json({
      success: true,
      deletedId: id,
    });
  } catch (error) {
    console.error("DELETE /api/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete notification" },
      { status: 500 }
    );
  }
}
