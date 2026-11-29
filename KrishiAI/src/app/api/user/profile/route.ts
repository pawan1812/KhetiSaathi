import { NextRequest, NextResponse } from "next/server";
import { getUserExpenses, getUserProfile, saveUserProfile } from "@/lib/firebaseService";
import { adminDb, adminRtdb, RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import { getLiveMandis } from "@/lib/agent/dataSyncAgent";
import { calculateUnifiedFarmFinancials, type UnifiedCropInput } from "@/lib/farmMetrics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function readUserCropsQuick(uid: string): Promise<UnifiedCropInput[]> {
  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/crops.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const raw = await res.json();
      if (raw) {
        const list = Array.isArray(raw) ? raw : Object.values(raw);
        return list.filter((c): c is UnifiedCropInput => Boolean(c && typeof c === "object"));
      }
    }
  } catch {}
  if (adminRtdb) {
    try {
      const snap = await adminRtdb.ref(`users/${uid}/crops`).once("value");
      if (snap.exists()) {
        const raw = snap.val();
        return (Array.isArray(raw) ? raw : Object.values(raw || {})) as UnifiedCropInput[];
      }
    } catch {}
  }
  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(uid).collection("crops").get();
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UnifiedCropInput, "id">) }));
      }
    } catch {}
  }
  return [];
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get("uid") || "user-001";

    const [profile, crops, expenses] = await Promise.all([
      getUserProfile(uid),
      readUserCropsQuick(uid),
      getUserExpenses(uid),
    ]);

    const mandis = getLiveMandis();
    const financials = calculateUnifiedFarmFinancials(crops, expenses, mandis, profile);

    const syncedProfile = {
      ...profile,
      acres: financials.effectiveAcres || profile.acres,
      crops: financials.activeCropNames.length > 0 ? financials.activeCropNames : profile.crops,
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
    };

    return NextResponse.json({
      success: true,
      profile: syncedProfile,
      financials,
    });
  } catch (err: unknown) {
    console.error("[API Profile GET]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const uid = body.uid || "user-001";

    const updated = await saveUserProfile(uid, body);
    return NextResponse.json({ success: true, profile: updated });
  } catch (err: unknown) {
    console.error("[API Profile POST]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}
