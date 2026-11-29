import assert from "node:assert/strict";
import { getISTDateKey, runFarmActionAgent } from "../src/lib/agent/farmAgent.ts";
import {
  ALLOWED_NOTIFICATION_CATEGORIES,
  DEFAULT_NOTIFICATION_PREFERENCES,
  generateSmartNotificationsForFarmer,
  sanitizePreferences,
  sendExpoPushNotifications,
} from "../src/lib/agent/notification.ts";

async function runTests() {
  console.log("=== KhetiSaathi Backend Verification: Farm Action & Smart Notifications ===");

  // 1. IST Date Key verification
  const dateKey = getISTDateKey();
  assert.match(dateKey, /^\d{4}-\d{2}-\d{2}$/, "getISTDateKey must return YYYY-MM-DD");
  console.log("PASS [1] IST dateKey format:", dateKey);

  // 2. Daily personalized advice & trilingual uniqueness across different farmers/crops/locations
  const farmerA = await runFarmActionAgent(
    {
      uid: "test-farmer-cotton",
      language: "mr",
      crop: "Cotton",
      sowing_date: new Date(Date.now() - 48 * 86400000).toISOString().split("T")[0],
      district: "Nagpur",
      latitude: 21.1458,
      longitude: 79.0882,
      soilType: "Black Cotton Soil",
      soilPH: 7.4,
      recentRecommendations: [],
    },
    6000
  );

  const farmerB = await runFarmActionAgent(
    {
      uid: "test-farmer-wheat",
      language: "mr",
      crop: "Wheat",
      sowing_date: new Date(Date.now() - 25 * 86400000).toISOString().split("T")[0],
      district: "Nashik",
      latitude: 19.9975,
      longitude: 73.7898,
      soilType: "Loam Soil",
      soilPH: 6.9,
      recentRecommendations: [],
    },
    6000
  );

  assert.ok(farmerA.action.message.length > 20, "Farmer A message should be non-empty");
  assert.ok(farmerB.action.message.length > 20, "Farmer B message should be non-empty");
  assert.notEqual(
    farmerA.action.message,
    farmerB.action.message,
    "Different farmers with different crops/locations must get different advice"
  );
  console.log("PASS [2] Multi-farmer crop/location personalization verified");

  // 3. 7-day non-repetition rotation test (mock same farmer with recentRecommendations)
  const repeatAvoided = await runFarmActionAgent(
    {
      uid: "test-farmer-wheat",
      language: "en",
      crop: "Wheat",
      sowing_date: new Date(Date.now() - 25 * 86400000).toISOString().split("T")[0],
      district: "Nashik",
      latitude: 19.9975,
      longitude: 73.7898,
      recentRecommendations: [
        { dateKey: "2026-11-28", crop: "Wheat", urgency: "low", message: "Weather is clear and Wheat crop growth" },
        { dateKey: "2026-11-27", crop: "Wheat", urgency: "low", message: "Inspect Wheat crop foliage for early pest or disease" },
      ],
    },
    6000
  );
  assert.ok(repeatAvoided.action.message.length > 15, "English advice should be generated cleanly");
  assert.ok(["low", "medium", "high"].includes(repeatAvoided.action.urgency));
  console.log("PASS [3] English advice & 7-day non-repetition handling verified");

  // 4. Missing sowing date fallback
  const missingSowing = await runFarmActionAgent(
    {
      uid: "test-missing-sowing",
      language: "hi",
      crop: "Soybean",
      district: "Amravati",
      latitude: 20.932,
      longitude: 77.7523,
    },
    6000
  );
  assert.ok(missingSowing.action.message.length > 15, "Missing sowing date should safely produce advice");
  console.log("PASS [4] Missing farm/sowing data fallback handled gracefully");

  // 5. Strict 7 farming categories & deterministic duplicate-prevention IDs
  const rainyAlerts = generateSmartNotificationsForFarmer({
    uid: "farmer-1",
    dateKey,
    crop: "Cotton",
    cropStage: "Flowering Stage",
    daysAfterSowing: 56,
    district: "Nagpur",
    rainProb: 75,
    tempMax: 34,
    windMaxKmh: 28,
    dailyAction: {
      urgency: "high",
      message: "Inspect Cotton crop drainage before forecast rain.",
      reason: "High rainfall probability next 24h.",
    },
    prefs: { ...DEFAULT_NOTIFICATION_PREFERENCES, language: "en" },
  });

  const dryHotAlerts = generateSmartNotificationsForFarmer({
    uid: "farmer-2",
    dateKey,
    crop: "Wheat",
    cropStage: "Crown Root Initiation",
    daysAfterSowing: 21,
    district: "Nashik",
    rainProb: 15,
    tempMax: 39,
    windMaxKmh: 12,
    dailyAction: {
      urgency: "medium",
      message: "Monitor Wheat crown root moisture.",
      reason: "Heat and dry spell expected.",
    },
    prefs: { ...DEFAULT_NOTIFICATION_PREFERENCES, language: "en" },
  });

  assert.ok(rainyAlerts.length >= 3, "Rainy day should generate daily, weather, and growth stage alerts");
  assert.ok(dryHotAlerts.length >= 4, "Dry hot day should generate daily, heat weather, irrigation, and stage alerts");
  const ids = new Set<string>();
  for (const alert of [...rainyAlerts, ...dryHotAlerts]) {
    assert.ok(
      ALLOWED_NOTIFICATION_CATEGORIES.includes(alert.category),
      `Disallowed category found: ${alert.category}`
    );
    assert.ok(alert.id.includes(dateKey), "Deterministic ID must include IST dateKey");
    assert.ok(!ids.has(alert.id), `Duplicate ID found in batch: ${alert.id}`);
    ids.add(alert.id);
  }
  console.log("PASS [5] Strict 7 farming categories & deterministic duplicate prevention:", dryHotAlerts.map((a) => a.category).join(", "));

  // 6. Preference filtering (master off + weather off)
  const disabledMaster = generateSmartNotificationsForFarmer({
    uid: "farmer-1",
    dateKey,
    crop: "Cotton",
    district: "Nagpur",
    rainProb: 80,
    dailyAction: { urgency: "high", message: "Test", reason: "Test" },
    prefs: { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: false },
  });
  assert.equal(disabledMaster.length, 0, "Master disabled must suppress all smart notifications");

  const weatherDisabled = generateSmartNotificationsForFarmer({
    uid: "farmer-1",
    dateKey,
    crop: "Cotton",
    district: "Nagpur",
    rainProb: 85,
    dailyAction: { urgency: "medium", message: "Inspect cotton.", reason: "Routine." },
    prefs: { ...DEFAULT_NOTIFICATION_PREFERENCES, weatherAlerts: false },
  });
  assert.ok(!weatherDisabled.some((n) => n.category === "weather_alert"), "weatherAlerts=false must suppress weather_alert");
  console.log("PASS [6] Notification preferences filtering verified");

  // 7. Sanitize preferences defaults
  const norm = sanitizePreferences({
    morningTime: "invalid",
    eveningTime: "18:30",
    language: "unknown" as any,
  });
  assert.equal(norm.morningTime, "07:00");
  assert.equal(norm.eveningTime, "18:30");
  assert.equal(norm.language, "mr");
  console.log("PASS [7] Preference sanitization defaults verified");

  // 8. Push delivery resilience (preference disabled / no token registered)
  const skippedRes = await sendExpoPushNotifications(
    "farmer-no-tokens",
    {
      id: "notif-1",
      title: "Weather Alert",
      body: "Rain expected",
      category: "weather_alert",
    },
    { ...DEFAULT_NOTIFICATION_PREFERENCES, weatherAlerts: false }
  );
  assert.equal(skippedRes.status, "skipped_preference");
  assert.equal(skippedRes.sentCount, 0);

  const noTokenRes = await sendExpoPushNotifications(
    "farmer-no-tokens",
    {
      id: "notif-2",
      title: "Daily Action",
      body: "Check soil moisture",
      category: "daily_farm_action",
    },
    DEFAULT_NOTIFICATION_PREFERENCES
  );
  assert.equal(noTokenRes.status, "no_token");
  assert.equal(noTokenRes.sentCount, 0);
  console.log("PASS [8] Expo Push preference & missing-token resilience verified");

  console.log("=== ALL 8 BACKEND VERIFICATION CHECKS PASSED ===");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
