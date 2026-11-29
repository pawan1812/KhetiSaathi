import { NextRequest, NextResponse } from "next/server";
import { DEMO_USERS } from "@/lib/userAuth";
import { adminDb, adminRtdb, RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import {
  runFarmActionAgent,
  getDistrictCoordinates,
  getISTDateKey,
} from "@/lib/agent/farmAgent";
import { get_crop_stage, get_weather_forecast } from "@/lib/agent/tools";
import {
  generateSmartNotificationsForFarmer,
  loadNotificationPreferences,
  persistSmartNotificationsForUser,
  sendMessage,
} from "@/lib/agent/notification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getCurrentISTHourMinute(): { hour: number; minute: number } {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return { hour: ist.getUTCHours(), minute: ist.getUTCMinutes() };
}

function isWithinScheduleWindow(targetHHMM: string, curHour: number): boolean {
  const [hStr] = targetHHMM.split(":");
  const h = Number(hStr);
  if (!Number.isFinite(h)) return false;
  return h === curHour;
}

/**
 * Morning & Optional Evening Scheduled Cron for Today's Farm Action + Smart Notifications.
 * Default morning schedule: 07:00 AM IST (configured as "30 1 * * *" in vercel.json).
 * Optional evening reminder: 18:00 IST (can be invoked with ?slot=evening or custom hourly cron).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && process.env.NODE_ENV === "production" && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ success: false, error: "Unauthorized cron request" }, { status: 401 });
    }

    const slotParam = searchParams.get("slot") || "auto";
    const force = searchParams.get("force") === "true";
    const dateKey = getISTDateKey();
    const { hour: istHour } = getCurrentISTHourMinute();

    const isEveningRun = slotParam === "evening" || (slotParam === "auto" && istHour >= 16);
    const activeSlot = isEveningRun ? "evening" : "morning";

    // Gather registered farmers from RTDB or DEMO_USERS
    let farmersList: any[] = [...DEMO_USERS];
    if (adminRtdb) {
      try {
        const snap = await adminRtdb.ref("users").once("value");
        if (snap.exists() && typeof snap.val() === "object") {
          const remoteUsers = Object.values(snap.val())
            .map((u: any) => u?.profile || u)
            .filter((u: any) => u && u.uid);
          if (remoteUsers.length > 0) farmersList = remoteUsers;
        }
      } catch {}
    } else {
      try {
        const res = await fetch(`${RTDB_BASE_URL}/users.json`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === "object") {
            const remoteUsers = Object.values(data)
              .map((u: any) => u?.profile || u)
              .filter((u: any) => u && u.uid);
            if (remoteUsers.length > 0) farmersList = remoteUsers;
          }
        }
      } catch {}
    }

    const summary: any[] = [];

    for (const farmer of farmersList.slice(0, 50)) {
      const uid = String(farmer.uid);
      try {
        const prefs = await loadNotificationPreferences(uid);
        const lockKey = `${uid}_${dateKey}_${activeSlot}`;

        // Skip evening run unless farmer enabled optional evening reminder or forced
        if (activeSlot === "evening" && !prefs.eveningEnabled && !force) {
          summary.push({ uid, status: "skipped_evening_disabled" });
          continue;
        }

        // Idempotent lock check so double cron triggers never duplicate daily messages
        if (!force && adminRtdb) {
          const lockSnap = await adminRtdb.ref(`cronLocks/${lockKey}`).once("value").catch(() => null);
          if (lockSnap?.exists()) {
            summary.push({ uid, status: "already_processed_today", slot: activeSlot });
            continue;
          }
        }

        // If running hourly auto-dispatch, match farmer's preferred hour
        if (slotParam === "hourly") {
          const matchMorning = isWithinScheduleWindow(prefs.morningTime, istHour);
          const matchEvening = prefs.eveningEnabled && isWithinScheduleWindow(prefs.eveningTime, istHour);
          if (!matchMorning && !matchEvening) {
            summary.push({ uid, status: "outside_user_schedule" });
            continue;
          }
        }

        // Fetch farmer crops & 7-day history
        let cropsList: any[] = [];
        let recentRecommendations: any[] = [];
        if (adminRtdb) {
          const [cSnap, hSnap] = await Promise.all([
            adminRtdb.ref(`users/${uid}/crops`).once("value").catch(() => null),
            adminRtdb.ref(`users/${uid}/farmActionHistory`).once("value").catch(() => null),
          ]);
          if (cSnap?.exists()) {
            const cv = cSnap.val();
            cropsList = Array.isArray(cv) ? cv : Object.values(cv || {});
          }
          if (hSnap?.exists() && typeof hSnap.val() === "object") {
            recentRecommendations = Object.values(hSnap.val())
              .filter((h: any) => h && h.dateKey && h.dateKey !== dateKey)
              .slice(-7);
          }
        }

        const activeCrop = cropsList.find((c) => c?.status === "active") || cropsList[0];
        const crop = activeCrop?.cropName || activeCrop?.cropId || farmer.crops?.[0] || "Cotton";
        const sowingDate = activeCrop?.sowingDate || null;
        const district = farmer.district || "Nashik";
        const coords = getDistrictCoordinates(district);
        const stageInfo = get_crop_stage(crop, sowingDate);
        const lang = prefs.language || "mr";

        // Reuse today's cached recommendation on evening slot if already generated in morning
        let actionToSend: any = null;
        if (adminRtdb) {
          const dailySnap = await adminRtdb.ref(`users/${uid}/farmActionDaily/${dateKey}`).once("value").catch(() => null);
          if (dailySnap?.exists()) {
            actionToSend = dailySnap.val();
          }
        }

        if (!actionToSend) {
          const agentRes = await runFarmActionAgent(
            {
              uid,
              name: farmer.name,
              phone: farmer.phone,
              language: lang,
              crop,
              sowing_date: sowingDate,
              district,
              latitude: coords.lat,
              longitude: coords.lon,
              acres: farmer.acres || 5,
              soilType: activeCrop?.soilType,
              cropsList,
              recentRecommendations,
            },
            9000
          );

          const nowIso = new Date().toISOString();
          const stageLabel =
            lang === "mr"
              ? stageInfo.stage_name_mr
              : lang === "hi"
              ? stageInfo.stage_name_hi
              : stageInfo.stage_name_en;
          const record = {
            ...agentRes.action,
            crop,
            cropStage: stageLabel,
            daysAfterSowing: stageInfo.days_after_sowing,
            sowingDate,
            district,
            dateKey,
            language: lang,
            completed: false,
            helpfulVote: null,
            modelUsed: agentRes.modelUsed,
            promptVersion: agentRes.promptVersion,
            fallbackUsed: agentRes.fallbackUsed,
            generatedAt: nowIso,
            updatedAt: nowIso,
          };

          actionToSend = record;
          const clean = JSON.parse(JSON.stringify(record));
          if (adminRtdb) {
            await Promise.all([
              adminRtdb.ref(`users/${uid}/farmActionDaily/${dateKey}`).set(clean),
              adminRtdb.ref(`users/${uid}/farmAction`).set(clean),
              adminRtdb.ref(`users/${uid}/farmActionHistory/${dateKey}`).set({
                dateKey,
                crop,
                urgency: agentRes.action.urgency,
                message: agentRes.action.message,
                reason: agentRes.action.reason,
                updatedAt: nowIso,
              }),
            ]);
          }
          if (adminDb) {
            await adminDb.collection("users").doc(uid).collection("farmActionDaily").doc(dateKey).set(clean, { merge: true }).catch(() => {});
          }
        }

        // Generate smart alerts & persist to Firebase Notification Center
        let smartAlertsCount = 0;
        if (prefs.enabled) {
          const weatherInfo = await get_weather_forecast(coords.lat, coords.lon).catch(() => null);
          const generated = generateSmartNotificationsForFarmer({
            uid,
            dateKey,
            crop,
            cropStage: stageInfo.stage_name_en,
            daysAfterSowing: stageInfo.days_after_sowing,
            district,
            rainProb: weatherInfo?.rain_probability_max_next_24h,
            tempMax: weatherInfo?.temp_max,
            windMaxKmh: weatherInfo?.wind_speed_max_kmh,
            dailyAction: {
              urgency: actionToSend.urgency || "medium",
              message: actionToSend.message,
              reason: actionToSend.reason,
            },
            prefs,
            isEveningSlot: isEveningRun,
          });
          const persistRes = await persistSmartNotificationsForUser(uid, generated);
          smartAlertsCount = persistRes.added.length;
        }

        // Dispatch notification via isolated sendMessage (in-app + Expo Push if registered)
        const delivery = await sendMessage(
          {
            uid,
            name: farmer.name || "Farmer",
            phone: farmer.phone || "",
            language: lang,
            district,
          },
          {
            urgency: actionToSend.urgency || "medium",
            message: actionToSend.message,
            reason: actionToSend.reason,
          },
          "expo_push"
        );

        // Set idempotent cron lock for today's slot
        if (adminRtdb) {
          await adminRtdb.ref(`cronLocks/${lockKey}`).set({
            uid,
            dateKey,
            slot: activeSlot,
            processedAt: new Date().toISOString(),
            deliveryId: delivery.deliveryId,
          }).catch(() => {});
        }

        summary.push({
          uid,
          name: farmer.name,
          crop,
          slot: activeSlot,
          urgency: actionToSend.urgency,
          smartAlertsAdded: smartAlertsCount,
          pushStatus: delivery.pushStatus || "recorded",
          status: "processed",
        });
      } catch (err: any) {
        console.warn(`[Cron] Error processing farmer ${uid}:`, err?.message);
        summary.push({ uid, status: "failed", error: err?.message });
      }
    }

    return NextResponse.json({
      success: true,
      dateKey,
      slot: activeSlot,
      timestamp: new Date().toISOString(),
      processedCount: summary.length,
      summary,
    });
  } catch (error: any) {
    console.error("[Cron Farm Action Fatal]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
