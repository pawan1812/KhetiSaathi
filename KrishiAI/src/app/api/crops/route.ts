import { NextRequest, NextResponse } from "next/server";
import { CROP_MASTER_LIST } from "@/lib/agriServicesData";
import { adminDb, adminRtdb, RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import { getLiveMandis } from "@/lib/agent/dataSyncAgent";
import { calculateUnifiedFarmFinancials } from "@/lib/farmMetrics";
import { getUserExpenses, getUserProfile, saveUserProfile } from "@/lib/firebaseService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export interface UserCropRecord {
  id: string;
  cropId: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  plantingDate?: string;
  expectedHarvestDate?: string;
  actualHarvestDate?: string;
  plotName: string;
  gatNumber: string;
  area: number;
  areaUnit: "acre" | "hectare" | "guntha";
  irrigationType?: string;
  soilType?: string;
  location?: string;
  season?: string;
  status: "active" | "harvested" | "archived";
  notes?: string;
  clientRequestId?: string;
  createdAt: string;
  updatedAt?: string;
}

// Initial seed defaults used ONLY when a demo/profile account has never populated crops in Firebase yet
const INITIAL_DEMO_CROPS: Record<string, UserCropRecord[]> = {
  "user-003": [
    {
      id: "crop-001",
      cropId: "onion",
      cropName: "Onion (कांदा)",
      variety: "Bhima Kiran",
      sowingDate: "2026-01-15",
      expectedHarvestDate: "2026-05-15",
      plotName: "Niphad Farm Plot A",
      gatNumber: "142/2",
      area: 5,
      areaUnit: "acre",
      irrigationType: "Drip",
      soilType: "Medium Black",
      location: "Niphad, Nashik",
      season: "Rabi",
      status: "active",
      notes: "Drip irrigated, target yield 140 qtl/acre",
      createdAt: "2026-01-15T08:00:00Z",
    },
    {
      id: "crop-002",
      cropId: "cotton",
      cropName: "Cotton (कापूस)",
      variety: "Bt Cotton BG-II",
      sowingDate: "2025-11-20",
      expectedHarvestDate: "2026-04-20",
      plotName: "Bori River Plot B",
      gatNumber: "89/1",
      area: 8,
      areaUnit: "acre",
      irrigationType: "Canal",
      soilType: "Deep Black Cotton",
      location: "Niphad, Nashik",
      season: "Kharif",
      status: "active",
      notes: "Pheromone traps installed at 45 DAS",
      createdAt: "2025-11-20T08:00:00Z",
    },
  ],
  "user-001": [
    {
      id: "crop-003",
      cropId: "wheat",
      cropName: "Wheat (गहू)",
      variety: "HD-2967",
      sowingDate: "2025-12-05",
      expectedHarvestDate: "2026-04-10",
      plotName: "Canal Field Plot 1",
      gatNumber: "32/4",
      area: 6,
      areaUnit: "acre",
      irrigationType: "Canal",
      soilType: "Alluvial Loam",
      location: "Machhiwara, Ludhiana",
      season: "Rabi",
      status: "active",
      notes: "CRI irrigation applied at 21 DAS",
      createdAt: "2025-12-05T08:00:00Z",
    },
    {
      id: "crop-004",
      cropId: "rice",
      cropName: "Rice (तांदूळ / भात)",
      variety: "PR-126",
      sowingDate: "2025-07-10",
      expectedHarvestDate: "2025-11-05",
      actualHarvestDate: "2025-11-04",
      plotName: "Lowland Field Plot 2",
      gatNumber: "32/5",
      area: 4,
      areaUnit: "acre",
      irrigationType: "Borewell",
      soilType: "Clay Loam",
      location: "Machhiwara, Ludhiana",
      season: "Kharif",
      status: "harvested",
      notes: "Direct Seeded Rice (DSR) trial",
      createdAt: "2025-07-10T08:00:00Z",
    },
    {
      id: "crop-004b",
      cropId: "mustard",
      cropName: "Mustard (मोहरी / सरसो)",
      variety: "Pusa Bold",
      sowingDate: "2025-11-12",
      expectedHarvestDate: "2026-03-15",
      plotName: "North Bund Plot 3",
      gatNumber: "32/6",
      area: 2,
      areaUnit: "acre",
      irrigationType: "Canal",
      soilType: "Alluvial Loam",
      location: "Machhiwara, Ludhiana",
      season: "Rabi",
      status: "active",
      notes: "Rabi oilseed diversification plot",
      createdAt: "2025-11-12T08:00:00Z",
    },
  ],
  "user-002": [
    {
      id: "crop-005",
      cropId: "sugarcane",
      cropName: "Sugarcane (ऊस)",
      variety: "Co-0238",
      sowingDate: "2025-10-15",
      expectedHarvestDate: "2026-11-15",
      plotName: "Meerut Main Canal Plot",
      gatNumber: "56/1",
      area: 4,
      areaUnit: "acre",
      irrigationType: "Drip",
      soilType: "Loam",
      location: "Sardhana, Meerut",
      season: "Adsali",
      status: "active",
      notes: "Trench planting with drip fertigation",
      createdAt: "2025-10-15T08:00:00Z",
    },
    {
      id: "crop-006",
      cropId: "wheat",
      cropName: "Wheat (गहू)",
      variety: "PBW-343",
      sowingDate: "2025-12-01",
      expectedHarvestDate: "2026-04-05",
      plotName: "Tube-well Plot 2",
      gatNumber: "56/2",
      area: 3,
      areaUnit: "acre",
      irrigationType: "Borewell",
      soilType: "Loam",
      location: "Sardhana, Meerut",
      season: "Rabi",
      status: "active",
      notes: "Zero tillage rabi wheat",
      createdAt: "2025-12-01T08:00:00Z",
    },
  ],
};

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

function normalizeDateField(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") {
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(val.trim());
    return m ? m[1] : val.trim();
  }
  if (typeof val === "object") {
    const ts = val as { seconds?: number; _seconds?: number; toDate?: () => Date };
    if (typeof ts.toDate === "function") {
      return ts.toDate().toISOString().split("T")[0];
    }
    const sec = typeof ts.seconds === "number" ? ts.seconds : ts._seconds;
    if (typeof sec === "number") {
      return new Date(sec * 1000).toISOString().split("T")[0];
    }
  }
  return undefined;
}

function normalizeCropRecord(input: unknown): UserCropRecord | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (!raw.cropName) return null;
  const cropNameStr = String(raw.cropName);
  return {
    id: String(raw.id || `crop-${Date.now()}`),
    cropId: String(raw.cropId || cropNameStr.toLowerCase().replace(/[^a-z]/g, "")),
    cropName: cropNameStr,
    variety: String(raw.variety || "Standard Hybrid"),
    sowingDate: normalizeDateField(raw.sowingDate) || new Date().toISOString().split("T")[0],
    plantingDate: normalizeDateField(raw.plantingDate),
    expectedHarvestDate: normalizeDateField(raw.expectedHarvestDate),
    actualHarvestDate: normalizeDateField(raw.actualHarvestDate),
    plotName: String(raw.plotName || "Main Plot"),
    gatNumber: String(raw.gatNumber || "Gat-1"),
    area: Math.max(0.1, Number(raw.area) || 1),
    areaUnit: raw.areaUnit === "hectare" || raw.areaUnit === "guntha" ? raw.areaUnit : "acre",
    irrigationType: raw.irrigationType ? String(raw.irrigationType) : undefined,
    soilType: raw.soilType ? String(raw.soilType) : undefined,
    location: raw.location ? String(raw.location) : undefined,
    season: raw.season ? String(raw.season) : undefined,
    status: raw.status === "harvested" || raw.status === "archived" ? raw.status : "active",
    notes: raw.notes ? String(raw.notes) : "",
    clientRequestId: raw.clientRequestId ? String(raw.clientRequestId) : undefined,
    createdAt: raw.createdAt ? String(raw.createdAt) : new Date().toISOString(),
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
  };
}

function normalizeCropsCollection(raw: unknown): UserCropRecord[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : Object.values(raw as Record<string, unknown>);
  return list
    .map(normalizeCropRecord)
    .filter((c): c is UserCropRecord => c !== null);
}

function generateInitialCropsFromProfile(uid: string, crops: string[], totalAcres: number): UserCropRecord[] {
  if (!crops || crops.length === 0) return [];
  const acres = Math.max(1, totalAcres || 5);
  const perCropAcres = Math.max(1, Math.round((acres / crops.length) * 10) / 10);

  return crops.map((cropName, idx) => {
    const cropLower = cropName.toLowerCase().replace(/[^a-z]/g, "");
    const master =
      CROP_MASTER_LIST.find(
        (m) =>
          m.id.toLowerCase().includes(cropLower) ||
          cropLower.includes(m.id.toLowerCase()) ||
          m.name.en.toLowerCase().includes(cropLower)
      ) || CROP_MASTER_LIST[idx % CROP_MASTER_LIST.length];

    const daysAgo = 35 + idx * 20;
    const sowDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const harvestDate = new Date(Date.now() + (120 - daysAgo) * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    return {
      id: `crop-${uid}-${idx + 1}`,
      cropId: master.id,
      cropName: `${master.name.en} (${master.name.mr || master.name.hi || ""})`,
      variety: master.varieties[0]?.name || "Certified Hybrid",
      sowingDate: sowDate,
      expectedHarvestDate: harvestDate,
      plotName: `Farm Plot ${["A", "B", "C", "D", "E"][idx % 5]}`,
      gatNumber: `${100 + idx * 12}/${idx + 1}`,
      area:
        idx === crops.length - 1
          ? Math.max(1, Math.round((acres - perCropAcres * (crops.length - 1)) * 10) / 10)
          : perCropAcres,
      areaUnit: "acre",
      irrigationType: "Drip",
      soilType: "Medium Black",
      season: "Kharif",
      status: "active",
      notes: "Registered from farm profile",
      createdAt: new Date().toISOString(),
    };
  });
}

async function readUserCropsFromFirebase(uid: string): Promise<{ crops: UserCropRecord[]; initialized: boolean }> {
  const byId = new Map<string, UserCropRecord>();
  let initialized = false;

  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(uid).collection("crops").get();
      if (!snap.empty) {
        initialized = true;
        snap.docs.forEach((d) => {
          const item = normalizeCropRecord({ id: d.id, ...d.data() });
          if (item) byId.set(item.id, item);
        });
      }
    } catch (err) {
      console.warn("[Firestore] Read crops failed:", (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      const [cropsSnap, initSnap] = await Promise.all([
        adminRtdb.ref(`users/${uid}/crops`).once("value"),
        adminRtdb.ref(`users/${uid}/cropsInitialized`).once("value"),
      ]);
      if (initSnap.exists() && initSnap.val() === true) initialized = true;
      if (cropsSnap.exists()) {
        initialized = true;
        normalizeCropsCollection(cropsSnap.val()).forEach((c) => {
          if (!byId.has(c.id)) byId.set(c.id, c);
        });
      }
    } catch (err) {
      console.warn("[RTDB SDK] Read crops failed:", (err as Error)?.message);
    }
  } else {
    try {
      const [cropsRes, initRes] = await Promise.all([
        fetch(`${RTDB_BASE_URL}/users/${uid}/crops.json`, { signal: AbortSignal.timeout(4000) }),
        fetch(`${RTDB_BASE_URL}/users/${uid}/cropsInitialized.json`, { signal: AbortSignal.timeout(3000) }),
      ]);
      if (initRes.ok) {
        const flag = await initRes.json();
        if (flag === true) initialized = true;
      }
      if (cropsRes.ok) {
        const raw = await cropsRes.json();
        if (raw !== null && raw !== undefined) {
          initialized = true;
          normalizeCropsCollection(raw).forEach((c) => {
            if (!byId.has(c.id)) byId.set(c.id, c);
          });
        }
      }
    } catch (err) {
      console.warn("[RTDB REST] Read crops failed:", (err as Error)?.message);
    }
  }

  return {
    crops: Array.from(byId.values()).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")),
    initialized,
  };
}

async function persistCropsToFirebase(uid: string, crops: UserCropRecord[]): Promise<void> {
  const cleanList = JSON.parse(JSON.stringify(crops));
  let persisted = false;

  if (adminRtdb) {
    try {
      await Promise.all([
        adminRtdb.ref(`users/${uid}/crops`).set(cleanList),
        adminRtdb.ref(`users/${uid}/cropsInitialized`).set(true),
      ]);
      persisted = true;
    } catch (err) {
      console.warn("[RTDB SDK] Sync crops failed:", (err as Error)?.message);
    }
  }

  if (adminDb) {
    try {
      const col = adminDb.collection("users").doc(uid).collection("crops");
      const existingSnap = await col.get();
      const batch = adminDb.batch();
      const keepIds = new Set(crops.map((c) => c.id));
      existingSnap.docs.forEach((doc) => {
        if (!keepIds.has(doc.id)) batch.delete(doc.ref);
      });
      cleanList.forEach((crop: UserCropRecord) => {
        batch.set(col.doc(crop.id), crop);
      });
      await batch.commit();
      persisted = true;
    } catch (err) {
      console.warn("[Firestore] Sync crops failed:", (err as Error)?.message);
    }
  }

  if (!persisted) {
    const rtdbRes = await fetch(`${RTDB_BASE_URL}/users/${uid}/crops.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cleanList),
      signal: AbortSignal.timeout(5000),
    });
    await fetch(`${RTDB_BASE_URL}/users/${uid}/cropsInitialized.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(true),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
    if (rtdbRes.ok) persisted = true;
  }

  if (!persisted) {
    throw new Error("Failed saving crops to Firebase database.");
  }
}

async function syncCropsToUserProfile(uid: string, crops: UserCropRecord[]) {
  try {
    const [profile, expenses] = await Promise.all([getUserProfile(uid), getUserExpenses(uid)]);
    const mandis = getLiveMandis();
    const financials = calculateUnifiedFarmFinancials(crops, expenses, mandis, profile);
    const active = crops.filter((c) => c.status !== "archived");
    const uniqueCropNames = Array.from(
      new Set(
        active.map((c) => {
          const id = c.cropId || c.cropName.split(" ")[0] || "Crop";
          return id.charAt(0).toUpperCase() + id.slice(1);
        })
      )
    );
    const totalAcres = active.reduce((sum, c) => {
      const a = Number(c.area) || 0;
      return sum + (c.areaUnit === "hectare" ? a * 2.471 : c.areaUnit === "guntha" ? a / 40 : a);
    }, 0);

    return await saveUserProfile(uid, {
      crops: uniqueCropNames,
      acres: totalAcres > 0 ? Math.round(totalAcres * 10) / 10 : profile.acres,
      kpi: {
        ...profile.kpi,
        netProfitForecast: financials.projectedNetProfit ?? profile.kpi?.netProfitForecast ?? 0,
        landCoverage: financials.effectiveAcres,
        landUtilization: financials.landUtilization,
        activeLoans: financials.activeLoansCount,
        totalLoanAmount: financials.cropLoanEligibility ?? profile.kpi?.totalLoanAmount ?? 0,
        schemeBenefits: financials.schemeBenefits ?? profile.kpi?.schemeBenefits ?? 0,
        schemesApplied: financials.schemesAppliedCount,
      },
    });
  } catch (err) {
    console.warn("Profile sync warning for crops:", (err as Error)?.message);
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const uid = resolveUid(req);
    const { crops, initialized } = await readUserCropsFromFirebase(uid);

    if (initialized) {
      // Reconcile unedited legacy 2-crop seed for user-001 (6+4=10 acres -> 6+4+2=12 acres)
      if (
        uid === "user-001" &&
        crops.length === 2 &&
        crops.some((c) => c.id === "crop-003" && !c.updatedAt) &&
        crops.some((c) => c.id === "crop-004" && !c.updatedAt)
      ) {
        const mustardSeed = INITIAL_DEMO_CROPS["user-001"].find((c) => c.id === "crop-004b");
        if (mustardSeed) {
          const upgraded = [...crops, mustardSeed];
          await persistCropsToFirebase(uid, upgraded).catch(() => {});
          await syncCropsToUserProfile(uid, upgraded);
          return NextResponse.json({
            success: true,
            crops: upgraded,
            masterList: CROP_MASTER_LIST,
          });
        }
      }

      return NextResponse.json({
        success: true,
        crops,
        masterList: CROP_MASTER_LIST,
      });
    }

    // One-time initial seeding from verified demo/profile onboarding ONLY if Firebase has never been initialized for this uid
    let seed: UserCropRecord[] = INITIAL_DEMO_CROPS[uid] || [];
    if (seed.length === 0) {
      const profile = await getUserProfile(uid);
      if (profile?.crops?.length) {
        seed = generateInitialCropsFromProfile(uid, profile.crops, profile.acres || 5);
      }
    }

    if (seed.length > 0) {
      await persistCropsToFirebase(uid, seed).catch(() => {});
      await syncCropsToUserProfile(uid, seed);
    }

    return NextResponse.json({
      success: true,
      crops: seed,
      masterList: CROP_MASTER_LIST,
    });
  } catch (error) {
    console.error("GET /api/crops error:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch crops" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const numericArea = Number(body.area);

    if (!body.cropName || !body.sowingDate || !Number.isFinite(numericArea) || numericArea <= 0) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: cropName, sowingDate, positive area" },
        { status: 400 }
      );
    }

    const { crops: existing } = await readUserCropsFromFirebase(uid);
    if (body.clientRequestId) {
      const dup = existing.find((c) => c.clientRequestId === body.clientRequestId);
      if (dup) {
        return NextResponse.json({
          success: true,
          message: "Crop already recorded",
          crop: dup,
          crops: existing,
        });
      }
    }

    const nowIso = new Date().toISOString();
    const newRecord = normalizeCropRecord({
      ...body,
      id: `crop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      area: numericArea,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    if (!newRecord) {
      return NextResponse.json({ success: false, error: "Invalid crop payload" }, { status: 400 });
    }

    const nextCrops = [newRecord, ...existing];
    await persistCropsToFirebase(uid, nextCrops);
    const updatedProfile = await syncCropsToUserProfile(uid, nextCrops);

    return NextResponse.json({
      success: true,
      message: "Crop added successfully",
      crop: newRecord,
      crops: nextCrops,
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("POST /api/crops error:", error);
    return NextResponse.json({ success: false, error: "Failed to save crop to Firebase" }, { status: 500 });
  }
}

async function handleCropUpdate(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const id = body.id ? String(body.id) : "";

    if (!id) {
      return NextResponse.json({ success: false, error: "Crop id is required" }, { status: 400 });
    }

    const { crops: existing } = await readUserCropsFromFirebase(uid);
    const idx = existing.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json({ success: false, error: "Crop record not found" }, { status: 404 });
    }

    const merged = normalizeCropRecord({
      ...existing[idx],
      ...body,
      id,
      updatedAt: new Date().toISOString(),
    });
    if (!merged) {
      return NextResponse.json({ success: false, error: "Invalid updated crop fields" }, { status: 400 });
    }

    const nextCrops = existing.map((c) => (c.id === id ? merged : c));
    await persistCropsToFirebase(uid, nextCrops);
    const updatedProfile = await syncCropsToUserProfile(uid, nextCrops);

    return NextResponse.json({
      success: true,
      message: "Crop updated successfully",
      crop: merged,
      crops: nextCrops,
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("PATCH /api/crops error:", error);
    return NextResponse.json({ success: false, error: "Failed to update crop" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return handleCropUpdate(req);
}

export async function PUT(req: NextRequest) {
  return handleCropUpdate(req);
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const uid = resolveUid(req);

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing crop id" }, { status: 400 });
    }

    const { crops: existing } = await readUserCropsFromFirebase(uid);
    const nextCrops = existing.filter((c) => c.id !== id);
    await persistCropsToFirebase(uid, nextCrops);
    const updatedProfile = await syncCropsToUserProfile(uid, nextCrops);

    return NextResponse.json({
      success: true,
      message: "Crop record removed (historical expenses preserved)",
      crops: nextCrops,
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("DELETE /api/crops error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete crop record" }, { status: 500 });
  }
}
