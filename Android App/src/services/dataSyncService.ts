import { apiFetch, API_BASE_URL } from "./apiClient";
import { CACHE_KEYS, getCachedData, setCachedData } from "./offlineCache";
import { APMC_MANDIS, type APMCMandi } from "../constants/mandiData";
import { GOVT_SCHEMES_DATA, type GovtScheme } from "../constants/schemesData";
import { WAREHOUSE_DIRECTORY, type WarehouseItem } from "../constants/agriServicesData";
import { useAppStore } from "../store/useAppStore";

export interface SyncStatusResponse {
  success: boolean;
  status: string;
  lastSync: string;
  nextScheduledSync: string;
  counts: {
    apmcMandis: number;
    governmentSchemes: number;
    weatherHubsAlerts: number;
  };
}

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
  pendingSync?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExpenseRecord {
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
  pendingSync?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExpertQuestion {
  id: string;
  question: { en: string; mr: string; hi: string };
  askedBy: string;
  location: string;
  date: string;
  crop: string;
  status: string;
  expertName: string;
  expertTitle: string;
  answer: { en: string; mr: string; hi: string };
  upvotes: number;
}

export type NotificationCategoryType =
  | "daily_farm_action"
  | "weather_alert"
  | "irrigation_reminder"
  | "fertilizer_reminder"
  | "pest_disease_alert"
  | "crop_growth_stage"
  | "farm_activity_reminder";

export interface AgriNotificationItem {
  id: string;
  type?: string;
  category?: NotificationCategoryType | string;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  crop?: string;
  dateKey?: string;
  title: { en: string; mr: string; hi: string } | string;
  description?: { en: string; mr: string; hi: string } | string;
  message?: { en: string; mr: string; hi: string } | string;
  timestamp?: string;
  createdAt?: string;
  isRead: boolean;
  severity?: "high" | "medium" | "low" | "info" | "warning" | "alert";
  actionUrl?: string;
  targetRoute?: string;
  source?: string;
}

export interface MobileNotificationPreferences {
  enabled: boolean;
  dailyFarmAction: boolean;
  weatherAlerts: boolean;
  irrigationReminders: boolean;
  cropReminders: boolean;
  fertilizerReminders: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  language: "en" | "hi" | "mr";
  updatedAt?: string;
}

export const DEFAULT_MOBILE_NOTIFICATION_PREFS: MobileNotificationPreferences = {
  enabled: true,
  dailyFarmAction: true,
  weatherAlerts: true,
  irrigationReminders: true,
  cropReminders: true,
  fertilizerReminders: true,
  morningTime: "07:00",
  eveningEnabled: false,
  eveningTime: "18:00",
  language: "mr",
};

export interface CHCCentreItem {
  id: string;
  name: string;
  district: string;
  taluka: string;
  village: string;
  contactPerson: string;
  phone: string;
  distanceKm: number;
  lat: number;
  lng: number;
  machinery: {
    type: string;
    model: string;
    hourlyRate: number;
    dailyRate: number;
    available: boolean;
  }[];
}

export async function fetchLiveMandiPrices(district?: string): Promise<{
  mandis: APMCMandi[];
  updatedAt: string | null;
  fromCache: boolean;
}> {
  const query = district ? `?district=${encodeURIComponent(district)}` : "";
  const res = await apiFetch<any>(`/api/mandi${query}`, { timeoutMs: 8000 });

  if (res.ok && res.data?.success && Array.isArray(res.data.mandis) && res.data.mandis.length > 0) {
    const mapped: APMCMandi[] = res.data.mandis.map((m: any) => ({
      id: m.id,
      name: {
        mr: m.nameMr || m.name,
        hi: m.nameHi || m.name,
        en: m.name,
      },
      district: m.district,
      state: m.state,
      latitude: m.lat,
      longitude: m.lon,
      phone: m.phone || "1800-233-0244",
      distanceKm: m.distanceKm,
      commodities: Object.values(m.commodities || {}).map((c: any) => ({
        id: c.cropKey || c.name.toLowerCase(),
        name: {
          mr: c.nameMr || c.name,
          hi: c.nameHi || c.name,
          en: c.name,
        },
        modalPrice: c.modalPrice,
        minPrice: c.minPrice,
        maxPrice: c.maxPrice,
        arrivalsQtl: c.arrivalsQtl || 1500,
        trend: (c.trendPct || 0) > 0 ? "up" : (c.trendPct || 0) < 0 ? "down" : "stable",
        trendAmount: Math.abs(Math.round((c.modalPrice * (c.trendPct || 1)) / 100)),
      })),
    }));

    const env = await setCachedData(CACHE_KEYS.MANDI_PRICES, mapped);
    useAppStore.getState().setLastGlobalSyncAt(env.updatedAt);
    return { mandis: mapped, updatedAt: env.updatedAt, fromCache: false };
  }

  const cached = await getCachedData<APMCMandi[]>(CACHE_KEYS.MANDI_PRICES);
  if (cached?.data?.length) {
    return { mandis: cached.data, updatedAt: cached.updatedAt, fromCache: true };
  }
  return { mandis: APMC_MANDIS, updatedAt: null, fromCache: true };
}

export async function fetchLiveSchemes(): Promise<{
  schemes: GovtScheme[];
  updatedAt: string | null;
  fromCache: boolean;
}> {
  const res = await apiFetch<any>("/api/schemes", { timeoutMs: 8000 });
  if (res.ok && res.data?.success && Array.isArray(res.data.schemes) && res.data.schemes.length > 0) {
    const mapped: GovtScheme[] = res.data.schemes.map((s: any) => {
      const localMatch = GOVT_SCHEMES_DATA.find((g) => g.id === s.id);
      if (localMatch) {
        return {
          ...localMatch,
          applyUrl: s.applyUrl || localMatch.applyUrl,
        };
      }
      return {
        id: s.id,
        name: { en: s.name, hi: s.name, mr: s.name },
        badge: {
          en: s.benefit || "Verified Scheme",
          hi: s.benefit || "सरकारी योजना",
          mr: s.benefit || "शासकीय योजना",
        },
        benefit: {
          en: s.benefit || "Government Assistance",
          hi: s.benefit || "सरकारी सहायता",
          mr: s.benefit || "शासकीय सहाय्य",
        },
        summary: {
          en: s.description || "",
          hi: s.description || "",
          mr: s.description || "",
        },
        category:
          s.category === "insurance"
            ? "insurance"
            : s.category === "equipment"
            ? "subsidy"
            : s.type === "Credit"
            ? "loan"
            : "subsidy",
        eligibility: {
          en: [s.eligibility || "Registered farmers"],
          hi: [s.eligibility || "पंजीकृत किसान"],
          mr: [s.eligibility || "नोंदणीकृत शेतकरी"],
        },
        documents: {
          en: s.documents || ["Aadhaar Card", "7/12 Land Extract"],
          hi: s.documents || ["आधार कार्ड", "खतौनी"],
          mr: s.documents || ["आधार कार्ड", "७/१२ उतारा"],
        },
        applyUrl: s.applyUrl || "https://pmkisan.gov.in",
      };
    });

    const env = await setCachedData(CACHE_KEYS.GOVT_SCHEMES, mapped);
    return { schemes: mapped, updatedAt: env.updatedAt, fromCache: false };
  }

  const cached = await getCachedData<GovtScheme[]>(CACHE_KEYS.GOVT_SCHEMES);
  if (cached?.data?.length) {
    return { schemes: cached.data, updatedAt: cached.updatedAt, fromCache: true };
  }
  return { schemes: GOVT_SCHEMES_DATA, updatedAt: null, fromCache: true };
}

export async function fetchWarehouses(): Promise<{
  warehouses: WarehouseItem[];
  fromCache: boolean;
}> {
  const res = await apiFetch<{ success: boolean; warehouses: WarehouseItem[] }>("/api/warehouses");
  if (res.ok && res.data?.success && Array.isArray(res.data.warehouses)) {
    await setCachedData(CACHE_KEYS.WAREHOUSES, res.data.warehouses);
    return { warehouses: res.data.warehouses, fromCache: false };
  }
  const cached = await getCachedData<WarehouseItem[]>(CACHE_KEYS.WAREHOUSES);
  return { warehouses: cached?.data || WAREHOUSE_DIRECTORY, fromCache: true };
}

export async function fetchChcCentres(): Promise<{
  centres: CHCCentreItem[];
  fromCache: boolean;
}> {
  const res = await apiFetch<{ success: boolean; centres: CHCCentreItem[] }>("/api/chc");
  if (res.ok && res.data?.success && Array.isArray(res.data.centres)) {
    await setCachedData(CACHE_KEYS.CHC_CENTRES, res.data.centres);
    return { centres: res.data.centres, fromCache: false };
  }
  const cached = await getCachedData<CHCCentreItem[]>(CACHE_KEYS.CHC_CENTRES);
  if (cached?.data?.length) return { centres: cached.data, fromCache: true };
  return {
    centres: [
      {
        id: "chc-1",
        name: "Shri Ganesh Shetkari Avajare Bank (CHC)",
        district: "Wardha",
        taluka: "Deoli",
        village: "Deoli",
        contactPerson: "Sachin Deshmukh",
        phone: "1800-233-0244",
        distanceKm: 6.4,
        lat: 20.66,
        lng: 78.48,
        machinery: [
          { type: "Tractor 45 HP", model: "Mahindra 575 DI", hourlyRate: 550, dailyRate: 3800, available: true },
          { type: "Rotavator", model: "Shaktiman 6ft", hourlyRate: 800, dailyRate: 5200, available: true },
        ],
      },
    ],
    fromCache: true,
  };
}

// ------------------------------------------------------------------
// CROPS (uid-scoped cache + Firebase-backed API CRUD + offline/500 resilience)
// ------------------------------------------------------------------
export async function fetchUserCrops(uid: string): Promise<{
  crops: UserCropRecord[];
  fromCache: boolean;
  updatedAt?: string | null;
  error?: string;
}> {
  const cacheKey = `${CACHE_KEYS.USER_CROPS}_${uid}`;
  const cached = await getCachedData<UserCropRecord[]>(cacheKey);
  const pendingLocal = (cached?.data || []).filter((c) => c.pendingSync);

  const res = await apiFetch<{ success: boolean; crops: UserCropRecord[]; error?: string }>(
    `/api/crops?uid=${encodeURIComponent(uid)}`,
    { timeoutMs: 9000 }
  );

  if (res.ok && res.data?.success && Array.isArray(res.data.crops)) {
    let serverCrops = res.data.crops;
    // Automatically flush any locally queued pendingSync crops once backend recovers
    for (const p of pendingLocal) {
      const pushRes = await apiFetch<{ success: boolean; crops?: UserCropRecord[] }>("/api/crops", {
        method: "POST",
        body: JSON.stringify({ uid, ...p, pendingSync: undefined }),
        timeoutMs: 8000,
      });
      if (pushRes.ok && pushRes.data?.success && Array.isArray(pushRes.data.crops)) {
        serverCrops = pushRes.data.crops;
      }
    }
    const stillPending = pendingLocal.filter(
      (p) => !serverCrops.some((s) => s.clientRequestId && s.clientRequestId === p.clientRequestId)
    );
    const merged = [...stillPending, ...serverCrops];
    const env = await setCachedData(cacheKey, merged);
    return { crops: merged, fromCache: false, updatedAt: env.updatedAt };
  }

  return {
    crops: cached?.data || [],
    fromCache: true,
    updatedAt: cached?.updatedAt || null,
    error: res.error,
  };
}

export async function addUserCrop(uid: string, payload: Omit<UserCropRecord, "id">) {
  const cacheKey = `${CACHE_KEYS.USER_CROPS}_${uid}`;
  const res = await apiFetch<{
    success: boolean;
    crop?: UserCropRecord;
    crops?: UserCropRecord[];
    profile?: any;
    pendingSync?: boolean;
    error?: string;
  }>("/api/crops", {
    method: "POST",
    body: JSON.stringify({ uid, ...payload }),
    timeoutMs: 10000,
  });

  if (res.ok && res.data?.success) {
    if (Array.isArray(res.data.crops)) {
      await setCachedData(cacheKey, res.data.crops);
    }
    if (res.data.profile) {
      useAppStore.getState().updateUserProfile(res.data.profile);
    }
    return res;
  }

  // Fallback local persistence ONLY on network/server outage (HTTP >= 500 or offline), marked pendingSync
  if (res.isNetworkError || res.status >= 500) {
    const cached = await getCachedData<UserCropRecord[]>(cacheKey);
    const existing = cached?.data || [];
    const localRecord: UserCropRecord = {
      ...payload,
      id: `local_crop_${Date.now()}`,
      pendingSync: true,
      createdAt: new Date().toISOString(),
    };
    const nextList = [localRecord, ...existing];
    await setCachedData(cacheKey, nextList);
    return {
      ok: true,
      status: res.status,
      data: {
        success: true,
        crop: localRecord,
        crops: nextList,
        pendingSync: true,
        error: res.error,
      },
    };
  }

  return res;
}

export async function updateUserCropApi(uid: string, id: string, updates: Partial<UserCropRecord>) {
  const cacheKey = `${CACHE_KEYS.USER_CROPS}_${uid}`;
  const isLocalOnly = id.startsWith("local_crop_");
  if (!isLocalOnly) {
    const res = await apiFetch<{
      success: boolean;
      crop?: UserCropRecord;
      crops?: UserCropRecord[];
      profile?: any;
      pendingSync?: boolean;
      error?: string;
    }>("/api/crops", {
      method: "PATCH",
      body: JSON.stringify({ uid, id, ...updates }),
      timeoutMs: 10000,
    });
    if (res.ok && res.data?.success) {
      if (Array.isArray(res.data.crops)) {
        await setCachedData(cacheKey, res.data.crops);
      }
      if (res.data.profile) {
        useAppStore.getState().updateUserProfile(res.data.profile);
      }
      return res;
    }
    if (!res.isNetworkError && res.status < 500) {
      return res;
    }
  }

  const cached = await getCachedData<UserCropRecord[]>(cacheKey);
  const nextList = (cached?.data || []).map((c) =>
    c.id === id ? { ...c, ...updates, pendingSync: true, updatedAt: new Date().toISOString() } : c
  );
  await setCachedData(cacheKey, nextList);
  return {
    ok: true,
    status: 200,
    data: { success: true, crops: nextList, pendingSync: true },
  };
}

export async function deleteUserCropApi(uid: string, id: string) {
  const cacheKey = `${CACHE_KEYS.USER_CROPS}_${uid}`;
  const isLocalOnly = id.startsWith("local_crop_");
  if (!isLocalOnly) {
    const res = await apiFetch<{
      success: boolean;
      crops?: UserCropRecord[];
      profile?: any;
      pendingSync?: boolean;
      error?: string;
    }>(`/api/crops?uid=${encodeURIComponent(uid)}&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      timeoutMs: 10000,
    });
    if (res.ok && res.data?.success) {
      if (Array.isArray(res.data.crops)) {
        await setCachedData(cacheKey, res.data.crops);
      }
      if (res.data.profile) {
        useAppStore.getState().updateUserProfile(res.data.profile);
      }
      return res;
    }
    if (!res.isNetworkError && res.status < 500) {
      return res;
    }
  }

  const cached = await getCachedData<UserCropRecord[]>(cacheKey);
  const nextList = (cached?.data || []).filter((c) => c.id !== id);
  await setCachedData(cacheKey, nextList);
  return {
    ok: true,
    status: 200,
    data: { success: true, crops: nextList, pendingSync: !isLocalOnly },
  };
}

// ------------------------------------------------------------------
// EXPENSES (uid-scoped cache + Firebase-backed API CRUD + offline/500 resilience)
// ------------------------------------------------------------------
export async function fetchUserExpenses(uid: string): Promise<{
  expenses: ExpenseRecord[];
  fromCache: boolean;
  updatedAt?: string | null;
  error?: string;
}> {
  const cacheKey = `${CACHE_KEYS.USER_EXPENSES}_${uid}`;
  const cached = await getCachedData<ExpenseRecord[]>(cacheKey);
  const pendingLocal = (cached?.data || []).filter((e) => e.pendingSync);

  const res = await apiFetch<{ success: boolean; expenses: ExpenseRecord[]; error?: string }>(
    `/api/user/expenses?uid=${encodeURIComponent(uid)}`,
    { timeoutMs: 9000 }
  );
  if (res.ok && res.data?.success && Array.isArray(res.data.expenses)) {
    let serverExpenses = res.data.expenses;
    for (const p of pendingLocal) {
      const pushRes = await apiFetch<{ success: boolean; expenses?: ExpenseRecord[] }>("/api/user/expenses", {
        method: "POST",
        body: JSON.stringify({ uid, ...p, pendingSync: undefined }),
        timeoutMs: 8000,
      });
      if (pushRes.ok && pushRes.data?.success && Array.isArray(pushRes.data.expenses)) {
        serverExpenses = pushRes.data.expenses;
      }
    }
    const stillPending = pendingLocal.filter(
      (p) => !serverExpenses.some((s) => s.clientRequestId && s.clientRequestId === p.clientRequestId)
    );
    const merged = [...stillPending, ...serverExpenses];
    const env = await setCachedData(cacheKey, merged);
    return { expenses: merged, fromCache: false, updatedAt: env.updatedAt };
  }
  return {
    expenses: cached?.data || [],
    fromCache: true,
    updatedAt: cached?.updatedAt || null,
    error: res.error,
  };
}

export async function addUserExpenseApi(uid: string, payload: Omit<ExpenseRecord, "id">) {
  const cacheKey = `${CACHE_KEYS.USER_EXPENSES}_${uid}`;
  const res = await apiFetch<{
    success: boolean;
    expense?: ExpenseRecord;
    expenses?: ExpenseRecord[];
    pendingSync?: boolean;
    error?: string;
  }>("/api/user/expenses", {
    method: "POST",
    body: JSON.stringify({ uid, ...payload }),
    timeoutMs: 10000,
  });
  if (res.ok && res.data?.success && Array.isArray(res.data.expenses)) {
    await setCachedData(cacheKey, res.data.expenses);
    return res;
  }
  if (res.isNetworkError || res.status >= 500) {
    const cached = await getCachedData<ExpenseRecord[]>(cacheKey);
    const localExp: ExpenseRecord = {
      ...payload,
      id: `local_exp_${Date.now()}`,
      pendingSync: true,
      createdAt: new Date().toISOString(),
    };
    const nextList = [localExp, ...(cached?.data || [])];
    await setCachedData(cacheKey, nextList);
    return {
      ok: true,
      status: res.status,
      data: { success: true, expense: localExp, expenses: nextList, pendingSync: true, error: res.error },
    };
  }
  return res;
}

export async function updateUserExpenseApi(
  uid: string,
  id: string,
  updates: Partial<Omit<ExpenseRecord, "id">>
) {
  const cacheKey = `${CACHE_KEYS.USER_EXPENSES}_${uid}`;
  const isLocalOnly = id.startsWith("local_exp_");
  if (!isLocalOnly) {
    const res = await apiFetch<{
      success: boolean;
      expense?: ExpenseRecord;
      expenses?: ExpenseRecord[];
      pendingSync?: boolean;
      error?: string;
    }>("/api/user/expenses", {
      method: "PATCH",
      body: JSON.stringify({ uid, id, ...updates }),
      timeoutMs: 10000,
    });
    if (res.ok && res.data?.success && Array.isArray(res.data.expenses)) {
      await setCachedData(cacheKey, res.data.expenses);
      return res;
    }
    if (!res.isNetworkError && res.status < 500) {
      return res;
    }
  }
  const cached = await getCachedData<ExpenseRecord[]>(cacheKey);
  const nextList = (cached?.data || []).map((e) =>
    e.id === id ? { ...e, ...updates, pendingSync: true, updatedAt: new Date().toISOString() } : e
  );
  await setCachedData(cacheKey, nextList);
  return { ok: true, status: 200, data: { success: true, expenses: nextList, pendingSync: true } };
}

export async function deleteUserExpenseApi(uid: string, id: string) {
  const cacheKey = `${CACHE_KEYS.USER_EXPENSES}_${uid}`;
  const isLocalOnly = id.startsWith("local_exp_");
  if (!isLocalOnly) {
    const res = await apiFetch<{
      success: boolean;
      expenses?: ExpenseRecord[];
      pendingSync?: boolean;
      error?: string;
    }>(`/api/user/expenses?uid=${encodeURIComponent(uid)}&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      timeoutMs: 10000,
    });
    if (res.ok && res.data?.success && Array.isArray(res.data.expenses)) {
      await setCachedData(cacheKey, res.data.expenses);
      return res;
    }
    if (!res.isNetworkError && res.status < 500) {
      return res;
    }
  }
  const cached = await getCachedData<ExpenseRecord[]>(cacheKey);
  const nextList = (cached?.data || []).filter((e) => e.id !== id);
  await setCachedData(cacheKey, nextList);
  return { ok: true, status: 200, data: { success: true, expenses: nextList, pendingSync: !isLocalOnly } };
}

// ------------------------------------------------------------------
// EXPERTS & NOTIFICATIONS
// ------------------------------------------------------------------
export async function fetchExpertsQA(): Promise<{ questions: ExpertQuestion[]; fromCache: boolean }> {
  const res = await apiFetch<{ success: boolean; questions: ExpertQuestion[] }>("/api/experts");
  if (res.ok && res.data?.success && Array.isArray(res.data.questions)) {
    await setCachedData(CACHE_KEYS.EXPERTS_QA, res.data.questions);
    return { questions: res.data.questions, fromCache: false };
  }
  const cached = await getCachedData<ExpertQuestion[]>(CACHE_KEYS.EXPERTS_QA);
  return { questions: cached?.data || [], fromCache: true };
}

export async function postExpertQuestion(payload: {
  question: string;
  crop: string;
  farmerName?: string;
  location?: string;
}) {
  return apiFetch<{ success: boolean; question?: ExpertQuestion; error?: string }>("/api/experts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchNotificationsApi(
  uid?: string,
  category?: string
): Promise<{
  notifications: AgriNotificationItem[];
  unreadCount: number;
  preferences?: MobileNotificationPreferences;
  fromCache: boolean;
  error?: string;
}> {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  const cacheKey = `${CACHE_KEYS.NOTIFICATIONS}_${activeUid}`;
  const catParam = category && category !== "all" ? `&category=${encodeURIComponent(category)}` : "";
  const res = await apiFetch<{
    success: boolean;
    unreadCount: number;
    notifications: AgriNotificationItem[];
    preferences?: MobileNotificationPreferences;
    error?: string;
  }>(`/api/notifications?uid=${encodeURIComponent(activeUid)}${catParam}`, { timeoutMs: 9000 });

  if (res.ok && res.data?.success && Array.isArray(res.data.notifications)) {
    if (!category || category === "all") {
      await setCachedData(cacheKey, res.data.notifications);
    }
    return {
      notifications: res.data.notifications,
      unreadCount: res.data.unreadCount || 0,
      preferences: res.data.preferences,
      fromCache: false,
    };
  }
  const cached = await getCachedData<AgriNotificationItem[]>(cacheKey);
  const allItems = cached?.data || [];
  const filtered =
    category && category !== "all"
      ? allItems.filter((n) => (n.category || n.type) === category)
      : allItems;
  return {
    notifications: filtered,
    unreadCount: allItems.filter((n) => !n.isRead).length,
    fromCache: true,
    error: res.error,
  };
}

export async function markNotificationsReadApi(uid?: string) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean }>("/api/notifications", {
    method: "POST",
    body: JSON.stringify({ uid: activeUid, action: "mark_all_read" }),
  });
}

export async function markNotificationReadApi(id: string, uid?: string, isRead = true) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean; unreadCount: number; notifications: AgriNotificationItem[] }>(
    "/api/notifications",
    {
      method: "PATCH",
      body: JSON.stringify({ uid: activeUid, id, isRead }),
    }
  );
}

export async function deleteNotificationApi(id: string, uid?: string) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean; unreadCount: number; notifications: AgriNotificationItem[] }>(
    `/api/notifications?uid=${encodeURIComponent(activeUid)}&id=${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function registerNotificationTokenApi(
  token: string,
  uid?: string,
  platform = "android",
  deviceName = "Android Device"
) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean }>("/api/notifications", {
    method: "POST",
    body: JSON.stringify({ uid: activeUid, action: "register_token", token, platform, deviceName }),
  });
}

export async function unregisterNotificationTokenApi(token: string, uid?: string) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean }>("/api/notifications", {
    method: "POST",
    body: JSON.stringify({ uid: activeUid, action: "unregister_token", token }),
  });
}

export async function fetchNotificationPreferencesApi(uid?: string): Promise<{
  preferences: MobileNotificationPreferences;
  fromCache: boolean;
}> {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  const cacheKey = `ks_notif_prefs_${activeUid}`;
  const res = await apiFetch<{ success: boolean; preferences?: MobileNotificationPreferences }>(
    `/api/notifications/preferences?uid=${encodeURIComponent(activeUid)}`,
    { timeoutMs: 8000 }
  );
  if (res.ok && res.data?.success && res.data.preferences) {
    await setCachedData(cacheKey, res.data.preferences);
    return { preferences: res.data.preferences, fromCache: false };
  }
  const cached = await getCachedData<MobileNotificationPreferences>(cacheKey);
  return {
    preferences: cached?.data || DEFAULT_MOBILE_NOTIFICATION_PREFS,
    fromCache: true,
  };
}

export async function saveNotificationPreferencesApi(
  prefs: Partial<MobileNotificationPreferences>,
  uid?: string
) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  const cacheKey = `ks_notif_prefs_${activeUid}`;
  const res = await apiFetch<{ success: boolean; preferences?: MobileNotificationPreferences; error?: string }>(
    "/api/notifications/preferences",
    {
      method: "POST",
      body: JSON.stringify({ uid: activeUid, ...prefs }),
      timeoutMs: 9000,
    }
  );
  if (res.ok && res.data?.success && res.data.preferences) {
    await setCachedData(cacheKey, res.data.preferences);
  }
  return res;
}

export async function sendTestPushNotificationApi(uid?: string) {
  const activeUid = uid || useAppStore.getState().user?.uid || "user-001";
  return apiFetch<{ success: boolean; pushedCount?: number; message?: string; error?: string }>(
    "/api/notifications",
    {
      method: "POST",
      body: JSON.stringify({ uid: activeUid, action: "send_test_push" }),
      timeoutMs: 10000,
    }
  );
}

export async function calculateFertilizerApi(payload: {
  cropId: string;
  area: number;
  areaUnit: "acre" | "hectare" | "guntha";
  productOption: "conventional" | "nano_package" | "ssp_package";
  soilTest: {
    hasSoilReport: boolean;
    ph: number;
    ec: number;
    oc: number;
    n: number;
    p: number;
    k: number;
    zinc?: number;
  };
}) {
  return apiFetch<{ success: boolean; result?: any; error?: string }>("/api/fertilizer", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchLiveSyncStatus(): Promise<SyncStatusResponse | null> {
  const res = await apiFetch<SyncStatusResponse>("/api/sync", { timeoutMs: 5000 });
  if (res.ok && res.data?.success) {
    await setCachedData(CACHE_KEYS.SYNC_STATUS, res.data);
    return res.data;
  }
  const cached = await getCachedData<SyncStatusResponse>(CACHE_KEYS.SYNC_STATUS);
  return cached?.data || null;
}

export { API_BASE_URL };
