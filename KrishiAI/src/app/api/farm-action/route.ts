import { NextRequest, NextResponse } from "next/server";
import { findUserByUid } from "@/lib/serverAuth";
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
} from "@/lib/agent/notification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Rate limiting & duplicate-flight protection maps per uid
const refreshRateLimitMap: Record<string, number> = {};
const inflightGenerations = new Map<string, Promise<any>>();
const MANUAL_REFRESH_COOLDOWN_MS = 8000;

function resolveUid(req: NextRequest): string {
  const { searchParams } = new URL(req.url);
  return (
    searchParams.get("uid") ||
    req.headers.get("x-khetisaathi-uid") ||
    req.cookies.get("khetisaathi_uid")?.value ||
    "user-001"
  );
}

async function readRtdbOrFirestore<T>(rtdbPath: string, firestoreCollection?: string, firestoreDoc?: string): Promise<T | null> {
  if (adminRtdb) {
    try {
      const snap = await adminRtdb.ref(rtdbPath).once("value");
      if (snap.exists()) return snap.val() as T;
    } catch {}
  }
  if (adminDb && firestoreCollection && firestoreDoc) {
    try {
      const parts = rtdbPath.split("/");
      const doc = await adminDb.collection("users").doc(parts[1] || "user-001").collection(firestoreCollection).doc(firestoreDoc).get();
      if (doc.exists) return doc.data() as T;
    } catch {}
  }
  try {
    const res = await fetch(`${RTDB_BASE_URL}/${rtdbPath}.json`, {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const data = await res.json();
      if (data !== null && data !== undefined) return data as T;
    }
  } catch {}
  return null;
}

async function writeRtdbAndFirestore(
  rtdbPath: string,
  payload: unknown,
  firestoreCollection?: string,
  firestoreDoc?: string
): Promise<void> {
  const clean = JSON.parse(JSON.stringify(payload));
  if (adminRtdb) {
    await adminRtdb.ref(rtdbPath).set(clean).catch(() => {});
  }
  if (adminDb && firestoreCollection && firestoreDoc) {
    const parts = rtdbPath.split("/");
    await adminDb
      .collection("users")
      .doc(parts[1] || "user-001")
      .collection(firestoreCollection)
      .doc(firestoreDoc)
      .set(clean, { merge: true })
      .catch(() => {});
  }
  if (!adminRtdb) {
    await fetch(`${RTDB_BASE_URL}/${rtdbPath}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = resolveUid(req);
    const language = (searchParams.get("lang") as "mr" | "hi" | "en") || "mr";
    const forceRefresh = searchParams.get("refresh") === "true";
    const dateKey = getISTDateKey();

    // Rate limit manual refresh clicks
    if (forceRefresh) {
      const now = Date.now();
      const lastReq = refreshRateLimitMap[uid] || 0;
      if (now - lastReq < MANUAL_REFRESH_COOLDOWN_MS) {
        const waitSec = Math.ceil((MANUAL_REFRESH_COOLDOWN_MS - (now - lastReq)) / 1000);
        return NextResponse.json(
          {
            success: false,
            rateLimited: true,
            error: `Please wait ${waitSec}s before refreshing today's AI recommendation again.`,
          },
          { status: 429 }
        );
      }
      refreshRateLimitMap[uid] = now;
    }

    // Check today's Firebase daily cache first unless manual refresh requested
    const dailyCachePath = `users/${uid}/farmActionDaily/${dateKey}`;
    if (!forceRefresh) {
      const cachedDaily = await readRtdbOrFirestore<any>(dailyCachePath, "farmActionDaily", dateKey);
      if (cachedDaily && cachedDaily.message && cachedDaily.language === language) {
        return NextResponse.json({
          success: true,
          action: {
            urgency: cachedDaily.urgency || "medium",
            message: cachedDaily.message,
            reason: cachedDaily.reason,
          },
          metadata: {
            crop: cachedDaily.crop,
            cropStage: cachedDaily.cropStage,
            sowingDate: cachedDaily.sowingDate || null,
            district: cachedDaily.district,
            dateKey,
            updatedAt: cachedDaily.updatedAt,
            generatedAt: cachedDaily.generatedAt || cachedDaily.updatedAt,
            cached: true,
            completed: Boolean(cachedDaily.completed),
            helpfulVote: cachedDaily.helpfulVote ?? null,
            modelUsed: cachedDaily.modelUsed || "firebase-daily-cache",
            promptVersion: cachedDaily.promptVersion,
            fallbackUsed: Boolean(cachedDaily.fallbackUsed),
          },
        });
      }
    }

    // Prevent concurrent duplicate generation for the same user + date + language
    const flightKey = `${uid}:${dateKey}:${language}:${forceRefresh ? "r" : "d"}`;
    const existingFlight = inflightGenerations.get(flightKey);
    if (existingFlight) {
      const shared = await existingFlight;
      return NextResponse.json(shared);
    }

    const runner = (async () => {
      // Load full farmer context from Firebase
      const [user, rawCropsData, soilHealthData, historyData, feedbackMap] = await Promise.all([
        findUserByUid(uid),
        readRtdbOrFirestore<unknown>(`users/${uid}/crops`),
        readRtdbOrFirestore<any>(`users/${uid}/soil_health`),
        readRtdbOrFirestore<Record<string, any>>(`users/${uid}/farmActionHistory`),
        readRtdbOrFirestore<Record<string, any>>(`farm_action_feedback`),
      ]);

      const farmerName = user?.name || "Farmer Partner";
      const district = user?.district || "Nashik";
      const state = user?.state || "Maharashtra";
      const rawCrops = user?.crops || ["Cotton"];

      const cropsList: any[] = Array.isArray(rawCropsData)
        ? rawCropsData
        : rawCropsData && typeof rawCropsData === "object"
        ? Object.values(rawCropsData)
        : [];

      const activeCrop = cropsList.find((c) => c?.status === "active") || cropsList[0];
      const selectedCrop = activeCrop?.cropName || activeCrop?.cropId || rawCrops[0] || "Cotton";
      const sowingDate: string | null =
        activeCrop?.sowingDate || searchParams.get("sowing_date") || null;

      // 7-day history for non-repetition
      const recentRecommendations = historyData
        ? Object.values(historyData)
            .filter((h: any) => h && h.dateKey && h.dateKey !== dateKey)
            .sort((a: any, b: any) => String(b.dateKey).localeCompare(String(a.dateKey)))
            .slice(0, 7)
            .map((h: any) => ({
              dateKey: String(h.dateKey),
              message: String(h.message || ""),
              crop: h.crop,
              urgency: h.urgency,
            }))
        : [];

      // Previous user feedback & completed status
      const previousFeedback = feedbackMap
        ? Object.values(feedbackMap)
            .filter((f: any) => f && f.uid === uid)
            .sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
            .slice(0, 5)
            .map((f: any) => ({
              helpful: f.helpful,
              acted: f.acted,
              actionMessage: f.action?.message || f.actionMessage,
              createdAt: f.createdAt,
            }))
        : [];

      const soilSummary = soilHealthData
        ? `pH ${soilHealthData.ph || "?"}, OC ${soilHealthData.oc || "?"}%, NPK ${soilHealthData.n || "?"}/${soilHealthData.p || "?"}/${soilHealthData.k || "?"}`
        : activeCrop?.soilType || undefined;

      const coords = getDistrictCoordinates(district);
      const stageInfo = get_crop_stage(selectedCrop, sowingDate);

      const result = await runFarmActionAgent(
        {
          uid,
          name: farmerName,
          phone: user?.phone,
          language,
          crop: selectedCrop,
          sowing_date: sowingDate,
          district,
          state,
          latitude: coords.lat,
          longitude: coords.lon,
          acres: user?.acres || 5,
          soilType: activeCrop?.soilType,
          soilSummary,
          cropsList,
          recentActivities: user?.recentActivities || [],
          recentRecommendations,
          previousFeedback,
        },
        14000
      );

      const nowIso = new Date().toISOString();
      const stageLabel =
        language === "mr"
          ? stageInfo.stage_name_mr
          : language === "hi"
          ? stageInfo.stage_name_hi
          : stageInfo.stage_name_en;
      const actionRecord = {
        ...result.action,
        crop: selectedCrop,
        cropStage: stageLabel,
        daysAfterSowing: stageInfo.days_after_sowing,
        sowingDate,
        district,
        dateKey,
        language,
        completed: false,
        helpfulVote: null,
        modelUsed: result.modelUsed,
        promptVersion: result.promptVersion,
        fallbackUsed: result.fallbackUsed,
        generatedAt: nowIso,
        updatedAt: nowIso,
      };

      // Persist daily cache, latest pointer, and 14-day history
      await Promise.all([
        writeRtdbAndFirestore(dailyCachePath, actionRecord, "farmActionDaily", dateKey),
        writeRtdbAndFirestore(`users/${uid}/farmAction`, actionRecord),
        writeRtdbAndFirestore(`users/${uid}/farmActionHistory/${dateKey}`, {
          dateKey,
          crop: selectedCrop,
          urgency: result.action.urgency,
          message: result.action.message,
          reason: result.action.reason,
          updatedAt: nowIso,
        }),
      ]);

      // Generate & store contextual smart notifications (idempotent per dateKey + category)
      try {
        const [prefs, weatherToolOut] = await Promise.all([
          loadNotificationPreferences(uid),
          get_weather_forecast(coords.lat, coords.lon).catch(() => null),
        ]);
        const smartAlerts = generateSmartNotificationsForFarmer({
          uid,
          dateKey,
          crop: selectedCrop,
          cropStage: stageInfo.stage_name_en,
          daysAfterSowing: stageInfo.days_after_sowing,
          district,
          rainProb: weatherToolOut?.rain_probability_max_next_24h,
          tempMax: weatherToolOut?.temp_max,
          windMaxKmh: weatherToolOut?.wind_speed_max_kmh,
          dailyAction: result.action,
          prefs,
        });
        await persistSmartNotificationsForUser(uid, smartAlerts);
      } catch (notifErr) {
        console.warn("[FarmAction] Smart notification generation skipped:", (notifErr as Error)?.message);
      }

      return {
        success: true,
        action: result.action,
        metadata: {
          crop: selectedCrop,
          cropStage: actionRecord.cropStage,
          daysAfterSowing: stageInfo.days_after_sowing,
          sowingDate,
          district,
          dateKey,
          generatedAt: nowIso,
          updatedAt: nowIso,
          cached: false,
          completed: false,
          helpfulVote: null,
          modelUsed: result.modelUsed,
          promptVersion: result.promptVersion,
          stepsExecuted: result.stepsCount,
          durationMs: result.durationMs,
          fallbackUsed: result.fallbackUsed,
        },
      };
    })();

    inflightGenerations.set(flightKey, runner);
    try {
      const responsePayload = await runner;
      return NextResponse.json(responsePayload);
    } finally {
      inflightGenerations.delete(flightKey);
    }
  } catch (error: any) {
    console.error("GET /api/farm-action error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Farm action agent encountered an error.",
        fallback: {
          urgency: "medium",
          message:
            "शेतात योग्य ओलावा ठेवा. कीटकनाशक किंवा खताच्या अचूक प्रमाणासाठी कृषी विज्ञान केंद्राशी संपर्क साधा.",
          reason: "सर्व्हर त्रुटीमुळे प्रमाणित सुरक्षित सल्ला दाखवत आहे.",
        },
      },
      { status: 500 }
    );
  }
}
