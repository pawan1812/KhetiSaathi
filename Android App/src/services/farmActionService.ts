import { apiFetch } from "./apiClient";
import { CACHE_KEYS, getCachedData, setCachedData } from "./offlineCache";

export interface MobileFarmAction {
  urgency: "high" | "medium" | "low";
  message: string;
  reason: string;
  crop?: string;
  district?: string;
  stage?: string;
  cropStage?: string;
  daysAfterSowing?: number;
  sowingDate?: string;
  dateKey?: string;
  weatherContext?: string;
  updatedAt?: string;
  completed?: boolean;
  helpfulVote?: boolean | null;
  modelUsed?: string;
  fromCache?: boolean;
  rateLimited?: boolean;
  error?: string;
}

function getISTDateKeyLocal(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(parts)) return parts;
  } catch {
    // Fallback
  }
  return new Date().toISOString().split("T")[0];
}

function getOfflineFallback(lang: "mr" | "hi" | "en", dateKey: string): MobileFarmAction {
  if (lang === "hi") {
    return {
      urgency: "medium",
      message:
        "खेत में उचित नमी बनाए रखें और खरपतवार की निगरानी करें। किसी भी दवा या उर्वरक की मात्रा हेतु स्थानीय कृषि अधिकारी या केवीके से सलाह लें।",
      reason: "ऑफलाइन सुरक्षित मानक कृषि परामर्श।",
      dateKey,
      fromCache: true,
    };
  }
  if (lang === "en") {
    return {
      urgency: "medium",
      message:
        "Maintain balanced soil moisture and inspect fields regularly. For exact pesticide or fertilizer dosages, consult your local Agriculture Officer or KVK.",
      reason: "Standard verified offline agricultural advisory.",
      dateKey,
      fromCache: true,
    };
  }
  return {
    urgency: "medium",
    message:
      "शेतात योग्य ओलावा ठेवा आणि तणांचे नियंत्रण करा. कोणत्याही औषध किंवा खताच्या अचूक प्रमाणासाठी स्थानिक कृषी सहाय्यक किंवा केव्हीकेशी संपर्क साधा.",
    reason: "ऑफलाइन प्रमाणित सुरक्षित शेती सल्ला.",
    dateKey,
    fromCache: true,
  };
}

export async function fetchMobileFarmAction(
  uid = "user-003",
  lang: "mr" | "hi" | "en" = "mr",
  options?: { forceRefresh?: boolean }
): Promise<MobileFarmAction> {
  const dateKey = getISTDateKeyLocal();
  const refreshParam = options?.forceRefresh ? "&refresh=true" : "";
  const res = await apiFetch<any>(
    `/api/farm-action?uid=${encodeURIComponent(uid)}&lang=${lang}${refreshParam}`,
    { timeoutMs: 14000 }
  );

  if (res.ok && res.data?.success && res.data.action) {
    const meta = res.data.metadata || {};
    const record: MobileFarmAction = {
      ...res.data.action,
      urgency: String(res.data.action.urgency || "medium").toLowerCase() as "high" | "medium" | "low",
      crop: meta.crop,
      district: meta.district,
      stage: meta.cropStage || meta.stage,
      cropStage: meta.cropStage || meta.stage,
      daysAfterSowing: meta.daysAfterSowing,
      sowingDate: meta.sowingDate,
      dateKey: meta.dateKey || dateKey,
      weatherContext: meta.weatherSummary,
      updatedAt: meta.updatedAt || meta.generatedAt || new Date().toISOString(),
      completed: Boolean(meta.completed),
      helpfulVote: meta.helpfulVote ?? null,
      modelUsed: meta.modelUsed,
      fromCache: Boolean(meta.cached && !options?.forceRefresh),
    };
    await setCachedData(`${CACHE_KEYS.FARM_ACTION}_${uid}_${lang}`, record);
    return record;
  }

  const cached = await getCachedData<MobileFarmAction>(`${CACHE_KEYS.FARM_ACTION}_${uid}_${lang}`);
  if (res.status === 429) {
    return {
      ...(cached?.data || getOfflineFallback(lang, dateKey)),
      updatedAt: cached?.data?.updatedAt || cached?.updatedAt || new Date().toISOString(),
      rateLimited: true,
      error: res.data?.error || "Please wait a few seconds before refreshing again.",
    };
  }

  if (cached?.data) {
    return {
      ...cached.data,
      updatedAt: cached.data.updatedAt || cached.updatedAt,
      fromCache: true,
      error: res.error,
    };
  }

  const fallback = getOfflineFallback(lang, dateKey);
  if (res.error) fallback.error = res.error;
  return fallback;
}

export async function sendMobileActionFeedback(
  helpful: boolean | null,
  acted: boolean | null,
  uid = "user-003",
  meta?: {
    dateKey?: string;
    crop?: string;
    sowingDate?: string;
    district?: string;
    actionMessage?: string;
    actionReason?: string;
    urgency?: string;
    lang?: "mr" | "hi" | "en";
  }
): Promise<boolean> {
  const res = await apiFetch("/api/farm-action/feedback", {
    method: "POST",
    body: JSON.stringify({
      uid,
      farmer_id: uid,
      dateKey: meta?.dateKey || getISTDateKeyLocal(),
      helpful,
      acted,
      crop: meta?.crop,
      sowingDate: meta?.sowingDate,
      district: meta?.district,
      actionMessage: meta?.actionMessage,
      actionReason: meta?.actionReason,
      urgency: meta?.urgency,
      timestamp: new Date().toISOString(),
    }),
    timeoutMs: 8000,
  });

  if (res.ok) {
    const langs: Array<"mr" | "hi" | "en"> = meta?.lang ? [meta.lang] : ["mr", "hi", "en"];
    for (const l of langs) {
      const key = `${CACHE_KEYS.FARM_ACTION}_${uid}_${l}`;
      const cached = await getCachedData<MobileFarmAction>(key);
      if (cached?.data) {
        await setCachedData(key, {
          ...cached.data,
          ...(helpful !== null && helpful !== undefined ? { helpfulVote: helpful } : {}),
          ...(acted !== null && acted !== undefined ? { completed: acted } : {}),
        });
      }
    }
  }
  return res.ok;
}
