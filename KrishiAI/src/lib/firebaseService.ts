import { adminDb, adminRtdb, RTDB_BASE_URL } from "./firebaseAdmin.ts";
import { DEMO_USERS, type DemoUser } from "./userAuth.ts";

export interface UserExpense {
  id: string;
  title?: string;
  category: string;
  amount: number;
  date: string;
  cropId?: string;
  cropName?: string;
  quantity?: number;
  unit?: string;
  vendor?: string;
  paymentMethod?: string;
  description?: string;
  notes: string;
  receiptUri?: string;
  clientRequestId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserCropPrediction {
  id: string;
  crop: string;
  acres: number;
  season: string;
  soil: string;
  projectedYieldQtl: number;
  projectedRevenue: number;
  projectedCost: number;
  netProfit: number;
  roi: number;
  timestamp: string;
  recommendation: string;
}

export interface MandiAlert {
  id: string;
  crop: string;
  targetPrice: number;
  currentPrice: number;
  mandi: string;
  active: boolean;
  createdAt: string;
}

// Fallback in-memory stores (used only when Firebase RTDB & Firestore are both unavailable)
const inMemoryUserCache: Record<string, DemoUser> = {};
const inMemoryPredictions: Record<string, UserCropPrediction[]> = {};
const inMemoryAlerts: Record<string, MandiAlert[]> = {};

function getDefaultDemoAlert(u: DemoUser): MandiAlert {
  return {
    id: "alt-1",
    crop: u.crops[0] || "Wheat",
    targetPrice: 2450,
    currentPrice: 2330,
    mandi: "APMC Main Mandi",
    active: true,
    createdAt: new Date().toISOString(),
  };
}

// Dynamic KPI Calculator based on user's real acreage and crops
export function calculateDynamicKPI(acres: number, crops: string[], baseUser?: DemoUser) {
  const cropProfitPerAcre: Record<string, number> = {
    Wheat: 35000,
    Rice: 42000,
    Cotton: 48000,
    Soybean: 38000,
    Sugarcane: 65000,
    Mustard: 32000,
    Maize: 30000,
    Onion: 75000,
    Grapes: 120000,
    Tomato: 70000,
    Potato: 60000,
    Gram: 32000,
  };

  // Average profit per acre based on selected crops
  let avgRate = 40000;
  if (crops && crops.length > 0) {
    const totalRate = crops.reduce((acc, c) => acc + (cropProfitPerAcre[c] || 38000), 0);
    avgRate = Math.round(totalRate / crops.length);
  }

  const netProfitForecast = Math.round(acres * avgRate);
  const landCoverage = acres;
  const landUtilization = Math.min(98, Math.max(75, Math.round(85 + (acres % 10))));

  const activeLoans = baseUser?.kpi?.activeLoans ?? (acres > 10 ? 2 : 1);
  const totalLoanAmount = baseUser?.kpi?.totalLoanAmount ?? Math.round(acres * 25000);
  const schemeBenefits = baseUser?.kpi?.schemeBenefits ?? (acres <= 5 ? 12000 : 25000);
  const schemesApplied = baseUser?.kpi?.schemesApplied ?? 3;

  return {
    netProfitForecast,
    netProfitChange: baseUser?.kpi?.netProfitChange ?? 14.2,
    landCoverage,
    landUtilization,
    activeLoans,
    totalLoanAmount,
    schemeBenefits,
    schemesApplied,
  };
}

// -------------------------------------------------------------
// USER PROFILE METHODS (Firestore + Realtime DB + REST Fallback)
// Always read from live Firebase DB first so Web & Mobile stay synced.
// -------------------------------------------------------------
export async function getUserProfile(uid: string): Promise<DemoUser> {
  // 1. Realtime Database REST API (Authoritative fast cross-client read on Vercel)
  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/profile.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.uid) {
        inMemoryUserCache[uid] = data;
        return data;
      }
    }
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Read user profile failed for ${uid}:`, (err as Error)?.message);
  }

  // 2. Check Firestore
  if (adminDb) {
    try {
      const doc = await adminDb.collection("users").doc(uid).get();
      if (doc.exists) {
        const data = doc.data() as DemoUser;
        inMemoryUserCache[uid] = data;
        return data;
      }
    } catch (err: unknown) {
      console.warn(`[Firestore] Read user profile failed for ${uid}:`, (err as Error)?.message);
    }
  }

  // 3. Check Realtime Database SDK
  if (adminRtdb) {
    try {
      const snapshot = await adminRtdb.ref(`users/${uid}/profile`).once("value");
      if (snapshot.exists()) {
        const data = snapshot.val() as DemoUser;
        inMemoryUserCache[uid] = data;
        return data;
      }
    } catch (err: unknown) {
      console.warn(`[RTDB] Read user profile failed for ${uid}:`, (err as Error)?.message);
    }
  }

  // 4. Process cache or default Demo User only if DB has no record / is offline
  if (inMemoryUserCache[uid]) {
    return inMemoryUserCache[uid];
  }
  const defaultUser = DEMO_USERS.find((u) => u.uid === uid) || DEMO_USERS[0];
  inMemoryUserCache[uid] = { ...defaultUser, uid };
  return inMemoryUserCache[uid];
}

export async function saveUserProfile(uid: string, updates: Partial<DemoUser>): Promise<DemoUser> {
  const current = await getUserProfile(uid);

  // Recalculate dynamic KPIs if acres or crops change
  const newAcres = typeof updates.acres === "number" ? updates.acres : current.acres;
  const newCrops = updates.crops || current.crops;
  const dynamicKpi = calculateDynamicKPI(newAcres, newCrops, current);

  const updated: DemoUser = {
    ...current,
    ...updates,
    acres: newAcres,
    crops: newCrops,
    kpi: {
      ...current.kpi,
      ...dynamicKpi,
      ...(updates.kpi || {}),
    },
  };

  inMemoryUserCache[uid] = updated;

  // 1. Awaited direct REST PUT to Realtime Database (prevents Vercel serverless drop)
  try {
    await fetch(`${RTDB_BASE_URL}/users/${uid}/profile.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
      signal: AbortSignal.timeout(3000),
    });
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Save failed for ${uid}:`, (err as Error)?.message);
  }

  // 2. Write to Firestore
  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).set(updated, { merge: true });
      console.log(`[Firestore] User ${uid} saved successfully.`);
    } catch (err: unknown) {
      console.warn(`[Firestore] Save failed for ${uid}:`, (err as Error)?.message);
    }
  }

  // 3. Write to Realtime Database SDK
  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/profile`).set(updated);
      console.log(`[RTDB] User ${uid} profile synced.`);
    } catch (err: unknown) {
      console.warn(`[RTDB] Sync failed for ${uid}:`, (err as Error)?.message);
    }
  }

  return updated;
}

// -------------------------------------------------------------
// EXPENSES METHODS (Firestore + Realtime DB)
// -------------------------------------------------------------
function normalizeExpenseList(raw: unknown): UserExpense[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : Object.values(raw as Record<string, unknown>);
  return items
    .filter((item): item is UserExpense => Boolean(item && typeof item === "object" && (item as UserExpense).id))
    .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function getUserExpenses(uid: string): Promise<UserExpense[]> {
  const byId = new Map<string, UserExpense>();

  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(uid).collection("expenses").orderBy("date", "desc").get();
      if (!snap.empty) {
        snap.docs.forEach((d) => {
          const item = { id: d.id, ...(d.data() as Omit<UserExpense, "id">) };
          byId.set(item.id, item);
        });
      }
    } catch (err: unknown) {
      console.warn(`[Firestore] Read expenses failed:`, (err as Error)?.message);
    }
  }

  // Also check Realtime Database REST endpoint
  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/expenses.json`, {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const rtdbRaw = await res.json();
      if (rtdbRaw) {
        normalizeExpenseList(rtdbRaw).forEach((item) => {
          if (!byId.has(item.id)) byId.set(item.id, item);
        });
      }
    }
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Read expenses failed:`, (err as Error)?.message);
  }

  if (byId.size > 0) {
    return Array.from(byId.values()).sort(
      (a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || "")
    );
  }

  // Fallback to profile expenses only if collection has never been populated
  const profile = await getUserProfile(uid);
  return normalizeExpenseList(profile.expenses || []);
}

export async function addUserExpense(uid: string, expense: Omit<UserExpense, "id">): Promise<UserExpense> {
  const existing = await getUserExpenses(uid);
  if (expense.clientRequestId) {
    const dup = existing.find((e) => e.clientRequestId === expense.clientRequestId);
    if (dup) return dup;
  }

  const nowIso = new Date().toISOString();
  const id = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const fullExpense: UserExpense = {
    id,
    ...expense,
    notes: expense.notes || expense.description || "",
    createdAt: expense.createdAt || nowIso,
    updatedAt: nowIso,
  };

  let persisted = false;

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("expenses").doc(id).set(fullExpense);
      persisted = true;
    } catch (err: unknown) {
      console.warn(`[Firestore] Add expense failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/expenses/${id}`).set(fullExpense);
      persisted = true;
    } catch (err: unknown) {
      console.warn(`[RTDB] Add expense failed:`, (err as Error)?.message);
    }
  }

  // Direct RTDB REST backup write (works reliably on serverless)
  try {
    const rtdbRes = await fetch(`${RTDB_BASE_URL}/users/${uid}/expenses/${id}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fullExpense),
      signal: AbortSignal.timeout(3000),
    });
    if (rtdbRes.ok) persisted = true;
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Add expense failed:`, (err as Error)?.message);
  }

  const merged = [fullExpense, ...existing.filter((e) => e.id !== id)];
  await saveUserProfile(uid, { expenses: merged.map((e) => ({ id: e.id, category: e.category, amount: e.amount, date: e.date, notes: e.notes })) });

  if (!persisted) {
    throw new Error("Unable to confirm Firebase persistence for expense record.");
  }

  return fullExpense;
}

export async function updateUserExpense(
  uid: string,
  expenseId: string,
  updates: Partial<Omit<UserExpense, "id">>
): Promise<UserExpense> {
  const existing = await getUserExpenses(uid);
  const current = existing.find((e) => e.id === expenseId);
  if (!current) {
    throw new Error("Expense record not found");
  }

  const updated: UserExpense = {
    ...current,
    ...updates,
    id: expenseId,
    notes: updates.notes ?? updates.description ?? current.notes ?? "",
    updatedAt: new Date().toISOString(),
  };

  let persisted = false;

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("expenses").doc(expenseId).set(updated, { merge: true });
      persisted = true;
    } catch (err: unknown) {
      console.warn(`[Firestore] Update expense failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/expenses/${expenseId}`).set(updated);
      persisted = true;
    } catch (err: unknown) {
      console.warn(`[RTDB] Update expense failed:`, (err as Error)?.message);
    }
  }

  try {
    const rtdbRes = await fetch(`${RTDB_BASE_URL}/users/${uid}/expenses/${expenseId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
      signal: AbortSignal.timeout(3000),
    });
    if (rtdbRes.ok) persisted = true;
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Update expense failed:`, (err as Error)?.message);
  }

  const nextList = existing.map((e) => (e.id === expenseId ? updated : e));
  await saveUserProfile(uid, {
    expenses: nextList.map((e) => ({ id: e.id, category: e.category, amount: e.amount, date: e.date, notes: e.notes })),
  });

  if (!persisted) {
    throw new Error("Unable to confirm Firebase update for expense record.");
  }

  return updated;
}

export async function deleteUserExpense(uid: string, expenseId: string): Promise<boolean> {
  let deletedSomewhere = false;

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("expenses").doc(expenseId).delete();
      deletedSomewhere = true;
    } catch (err: unknown) {
      console.warn(`[Firestore] Delete expense failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/expenses/${expenseId}`).remove();
      deletedSomewhere = true;
    } catch (err: unknown) {
      console.warn(`[RTDB] Delete expense failed:`, (err as Error)?.message);
    }
  }

  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/expenses/${expenseId}.json`, {
      method: "DELETE",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) deletedSomewhere = true;
  } catch (err: unknown) {
    console.warn(`[RTDB REST] Delete expense failed:`, (err as Error)?.message);
  }

  const existing = await getUserExpenses(uid);
  const remaining = existing.filter((e) => e.id !== expenseId);
  await saveUserProfile(uid, {
    expenses: remaining.map((e) => ({ id: e.id, category: e.category, amount: e.amount, date: e.date, notes: e.notes })),
  });

  return deletedSomewhere;
}

// -------------------------------------------------------------
// CROP PREDICTIONS HISTORY (Firestore + Realtime DB)
// -------------------------------------------------------------
export async function savePredictionHistory(uid: string, prediction: Omit<UserCropPrediction, "id" | "timestamp">): Promise<UserCropPrediction> {
  const id = "pred_" + Date.now();
  const fullPrediction: UserCropPrediction = {
    id,
    timestamp: new Date().toISOString(),
    ...prediction,
  };

  if (!inMemoryPredictions[uid]) {
    inMemoryPredictions[uid] = [];
  }
  inMemoryPredictions[uid].unshift(fullPrediction);

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("predictions").doc(id).set(fullPrediction);
    } catch (err: unknown) {
      console.warn(`[Firestore] Save prediction failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/predictions/${id}`).set(fullPrediction);
    } catch (err: unknown) {
      console.warn(`[RTDB] Save prediction failed:`, (err as Error)?.message);
    }
  }

  return fullPrediction;
}

export async function getPredictionHistory(uid: string): Promise<UserCropPrediction[]> {
  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(uid).collection("predictions").orderBy("timestamp", "desc").limit(10).get();
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserCropPrediction, "id">) }));
      }
    } catch (err: unknown) {
      console.warn(`[Firestore] Get predictions failed:`, (err as Error)?.message);
    }
  }

  return inMemoryPredictions[uid] || [];
}

// -------------------------------------------------------------
// MANDI ALERTS (Firestore + Realtime DB)
// -------------------------------------------------------------

export async function addMandiAlert(uid: string, alert: Omit<MandiAlert, "id" | "createdAt">): Promise<MandiAlert> {
  const id = "alt_" + Date.now();
  const fullAlert: MandiAlert = {
    id,
    createdAt: new Date().toISOString(),
    ...alert,
  };

  if (!inMemoryAlerts[uid]) inMemoryAlerts[uid] = [];
  inMemoryAlerts[uid].unshift(fullAlert);

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("mandi_alerts").doc(id).set(fullAlert);
    } catch (err: unknown) {
      console.warn(`[Firestore] Add alert failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/mandi_alerts/${id}`).set(fullAlert);
    } catch (err: unknown) {
      console.warn(`[RTDB] Add alert failed:`, (err as Error)?.message);
    }
  }

  try {
    await fetch(`${RTDB_BASE_URL}/users/${uid}/mandi_alerts/${id}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fullAlert),
      signal: AbortSignal.timeout(2500),
    });
  } catch {}

  return fullAlert;
}

export async function getMandiAlerts(uid: string): Promise<MandiAlert[]> {
  try {
    const res = await fetch(`${RTDB_BASE_URL}/users/${uid}/mandi_alerts.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const raw = await res.json();
      if (raw && typeof raw === "object") {
        const list = Object.values(raw) as MandiAlert[];
        if (list.length > 0) return list;
      }
    }
  } catch {}

  if (adminDb) {
    try {
      const snap = await adminDb.collection("users").doc(uid).collection("mandi_alerts").get();
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MandiAlert, "id">) }));
      }
    } catch (err: unknown) {
      console.warn(`[Firestore] Get alerts failed:`, (err as Error)?.message);
    }
  }

  if (inMemoryAlerts[uid]?.length) return inMemoryAlerts[uid];
  const fallbackUser = DEMO_USERS.find((u) => u.uid === uid) || DEMO_USERS[0];
  return [getDefaultDemoAlert(fallbackUser)];
}

export async function deleteMandiAlert(uid: string, alertId: string): Promise<boolean> {
  if (inMemoryAlerts[uid]) {
    inMemoryAlerts[uid] = inMemoryAlerts[uid].filter((a) => a.id !== alertId);
  }

  if (adminDb) {
    try {
      await adminDb.collection("users").doc(uid).collection("mandi_alerts").doc(alertId).delete();
    } catch (err: unknown) {
      console.warn(`[Firestore] Delete alert failed:`, (err as Error)?.message);
    }
  }

  if (adminRtdb) {
    try {
      await adminRtdb.ref(`users/${uid}/mandi_alerts/${alertId}`).remove();
    } catch (err: unknown) {
      console.warn(`[RTDB] Delete alert failed:`, (err as Error)?.message);
    }
  }

  return true;
}
