import { NextRequest, NextResponse } from "next/server";
import {
  getUserExpenses,
  getUserProfile,
  saveUserProfile,
  addUserExpense,
  updateUserExpense,
  deleteUserExpense,
  type UserExpense,
} from "@/lib/firebaseService";
import { RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import { getLiveMandis } from "@/lib/agent/dataSyncAgent";
import { calculateUnifiedFarmFinancials, type UnifiedCropInput } from "@/lib/farmMetrics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function syncExpensesToProfileKPI(uid: string, expenses: UserExpense[]) {
  try {
    const profile = await getUserProfile(uid);
    let crops: UnifiedCropInput[] = [];
    const r = await fetch(`${RTDB_BASE_URL}/users/${uid}/crops.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    }).catch(() => null);
    if (r?.ok) {
      const raw = await r.json().catch(() => null);
      if (raw) crops = Array.isArray(raw) ? raw : Object.values(raw);
    }
    const financials = calculateUnifiedFarmFinancials(crops, expenses, getLiveMandis(), profile);
    return await saveUserProfile(uid, {
      kpi: {
        ...profile.kpi,
        netProfitForecast: financials.projectedNetProfit ?? profile.kpi?.netProfitForecast ?? 0,
        landCoverage: financials.effectiveAcres,
        landUtilization: financials.landUtilization,
      },
    });
  } catch {
    return null;
  }
}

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

export async function GET(req: NextRequest) {
  try {
    const uid = resolveUid(req);
    const expenses = await getUserExpenses(uid);
    return NextResponse.json({ success: true, expenses });
  } catch (err: unknown) {
    console.error("[API Expenses GET]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const numericAmount = Number(body.amount);

    if (!body.category || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { success: false, error: "Category and positive numeric amount are required" },
        { status: 400 }
      );
    }

    const added = await addUserExpense(uid, {
      title: body.title ? String(body.title).trim() : String(body.category),
      category: String(body.category).trim(),
      amount: Math.round(numericAmount * 100) / 100,
      date: body.date ? String(body.date).trim() : new Date().toISOString().split("T")[0],
      cropId: body.cropId ? String(body.cropId) : undefined,
      cropName: body.cropName ? String(body.cropName) : undefined,
      quantity: body.quantity !== undefined && body.quantity !== "" ? Number(body.quantity) : undefined,
      unit: body.unit ? String(body.unit) : undefined,
      vendor: body.vendor ? String(body.vendor).trim() : undefined,
      paymentMethod: body.paymentMethod ? String(body.paymentMethod).trim() : undefined,
      description: body.description ? String(body.description).trim() : undefined,
      notes: String(body.notes || body.description || "").trim(),
      receiptUri: body.receiptUri ? String(body.receiptUri) : undefined,
      clientRequestId: body.clientRequestId ? String(body.clientRequestId) : undefined,
    });

    const expenses = await getUserExpenses(uid);
    const profile = await syncExpensesToProfileKPI(uid, expenses);
    return NextResponse.json({ success: true, expense: added, expenses, profile });
  } catch (err: unknown) {
    console.error("[API Expenses POST]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}

async function handleUpdate(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const id = body.id ? String(body.id) : "";

    if (!id) {
      return NextResponse.json({ success: false, error: "Expense ID is required" }, { status: 400 });
    }

    if (body.amount !== undefined && (!Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0)) {
      return NextResponse.json({ success: false, error: "Amount must be a positive number" }, { status: 400 });
    }

    const updated = await updateUserExpense(uid, id, {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.category !== undefined ? { category: String(body.category).trim() } : {}),
      ...(body.amount !== undefined ? { amount: Math.round(Number(body.amount) * 100) / 100 } : {}),
      ...(body.date !== undefined ? { date: String(body.date).trim() } : {}),
      ...(body.cropId !== undefined ? { cropId: body.cropId ? String(body.cropId) : undefined } : {}),
      ...(body.cropName !== undefined ? { cropName: body.cropName ? String(body.cropName) : undefined } : {}),
      ...(body.quantity !== undefined ? { quantity: body.quantity ? Number(body.quantity) : undefined } : {}),
      ...(body.unit !== undefined ? { unit: body.unit ? String(body.unit) : undefined } : {}),
      ...(body.vendor !== undefined ? { vendor: String(body.vendor).trim() } : {}),
      ...(body.paymentMethod !== undefined ? { paymentMethod: String(body.paymentMethod).trim() } : {}),
      ...(body.description !== undefined ? { description: String(body.description).trim() } : {}),
      ...(body.notes !== undefined ? { notes: String(body.notes).trim() } : {}),
      ...(body.receiptUri !== undefined ? { receiptUri: body.receiptUri ? String(body.receiptUri) : undefined } : {}),
    });

    const expenses = await getUserExpenses(uid);
    const profile = await syncExpensesToProfileKPI(uid, expenses);
    return NextResponse.json({ success: true, expense: updated, expenses, profile });
  } catch (err: unknown) {
    console.error("[API Expenses PATCH]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return handleUpdate(req);
}

export async function PUT(req: NextRequest) {
  return handleUpdate(req);
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = resolveUid(req);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Expense ID is required" }, { status: 400 });
    }

    await deleteUserExpense(uid, id);
    const expenses = await getUserExpenses(uid);
    const profile = await syncExpensesToProfileKPI(uid, expenses);
    return NextResponse.json({ success: true, message: "Expense deleted", expenses, profile });
  } catch (err: unknown) {
    console.error("[API Expenses DELETE]", err);
    return NextResponse.json({ success: false, error: (err as Error)?.message }, { status: 500 });
  }
}
