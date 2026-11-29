import AsyncStorage from "@react-native-async-storage/async-storage";

export const CACHE_KEYS = {
  MANDI_PRICES: "khetisaathi_cache_mandis_v2",
  GOVT_SCHEMES: "khetisaathi_cache_schemes_v2",
  WEATHER_DATA: "khetisaathi_cache_weather_v2",
  FARM_ACTION: "khetisaathi_cache_farm_action_v2",
  USER_CROPS: "khetisaathi_cache_user_crops_v2",
  USER_EXPENSES: "khetisaathi_cache_user_expenses_v2",
  WAREHOUSES: "khetisaathi_cache_warehouses_v2",
  CHC_CENTRES: "khetisaathi_cache_chc_v2",
  EXPERTS_QA: "khetisaathi_cache_experts_v2",
  NOTIFICATIONS: "khetisaathi_cache_notifications_v2",
  SYNC_STATUS: "khetisaathi_cache_sync_status_v2",
} as const;

export interface CachedEnvelope<T> {
  data: T;
  updatedAt: string;
}

export async function setCachedData<T>(key: string, data: T): Promise<CachedEnvelope<T>> {
  const envelope: CachedEnvelope<T> = {
    data,
    updatedAt: new Date().toISOString(),
  };
  try {
    await AsyncStorage.setItem(key, JSON.stringify(envelope));
  } catch (err) {
    console.warn(`[OfflineCache] Failed writing ${key}:`, err);
  }
  return envelope;
}

export async function getCachedData<T>(key: string): Promise<CachedEnvelope<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as CachedEnvelope<T>;
  } catch (err) {
    console.warn(`[OfflineCache] Failed reading ${key}:`, err);
    return null;
  }
}

export function formatLastUpdated(isoString: string | null | undefined, lang: "mr" | "hi" | "en"): string {
  if (!isoString) {
    return lang === "mr" ? "ऑफलाइन संदर्भ डेटा" : lang === "hi" ? "ऑफलाइन डेटा" : "Offline Reference";
  }
  try {
    const dt = new Date(isoString);
    const timeStr = dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const dateStr = dt.toLocaleDateString([], { day: "2-digit", month: "short" });
    return `${dateStr}, ${timeStr}`;
  } catch {
    return isoString;
  }
}
