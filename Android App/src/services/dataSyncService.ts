/**
 * KHETISAATHI — EXPO MOBILE APP DATA SYNC SERVICE
 * 
 * Synchronizes real-time APMC Mandi rates, government schemes, and weather alerts
 * from the KhetiSaathi 24-Hour Continuous Intelligence Agent.
 * Features automatic resilient offline fallback for rural connectivity.
 */

import { APMC_MANDIS, type APMCMandi } from "../constants/mandiData";
import { SCHEMES, type Scheme } from "../constants/schemesData";

const DEFAULT_API_BASE = "https://kheti-saathi.vercel.app";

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

/**
 * Fetch real-time APMC Mandi rates synced within 24 hours.
 */
export async function fetchLiveMandiPrices(
  district?: string,
  apiBaseUrl = DEFAULT_API_BASE
): Promise<APMCMandi[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const query = district ? `?district=${encodeURIComponent(district)}` : "";
    const res = await fetch(`${apiBaseUrl}/api/mandi${query}`, {
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.mandis) && data.mandis.length > 0) {
        // Map web synced mandis format to mobile APMCMandi interface
        return data.mandis.map((m: any) => ({
          id: m.id,
          name: {
            mr: m.nameMr || m.name,
            hi: m.nameHi || m.name,
            en: m.name
          },
          district: m.district,
          state: m.state,
          latitude: m.lat,
          longitude: m.lon,
          phone: m.phone || "0712-2680412",
          distanceKm: m.distanceKm,
          commodities: Object.values(m.commodities || {}).map((c: any) => ({
            id: c.cropKey || c.name.toLowerCase(),
            name: {
              mr: c.nameMr || c.name,
              hi: c.nameHi || c.name,
              en: c.name
            },
            modalPrice: c.modalPrice,
            minPrice: c.minPrice,
            maxPrice: c.maxPrice,
            arrivalsQtl: c.arrivalsQtl || 1500,
            trend: (c.trendPct || 0) > 0 ? "up" : (c.trendPct || 0) < 0 ? "down" : "stable",
            trendAmount: Math.abs(Math.round((c.modalPrice * (c.trendPct || 1)) / 100))
          }))
        }));
      }
    }
  } catch (err) {
    console.warn("[Mobile DataSync] Remote Mandi sync unavailable, using cached APMC data:", err);
  }

  // Resilient offline fallback
  return APMC_MANDIS;
}

/**
 * Fetch real-time government schemes synced within 24 hours.
 */
export async function fetchLiveSchemes(apiBaseUrl = DEFAULT_API_BASE): Promise<Scheme[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(`${apiBaseUrl}/api/schemes`, {
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.schemes) && data.schemes.length > 0) {
        return data.schemes.map((s: any) => ({
          id: s.id,
          name: {
            en: s.name,
            hi: s.name,
            mr: s.name
          },
          category: s.category || "subsidy",
          description: {
            en: s.description,
            hi: s.description,
            mr: s.description
          },
          subsidyPercent: s.benefit?.includes("%") ? parseInt(s.benefit) : 50,
          maxAmount: 50000,
          eligibility: {
            en: s.eligibility || "All Farmers",
            hi: s.eligibility || "सभी किसान",
            mr: s.eligibility || "सर्व शेतकरी"
          },
          documents: s.documents || ["Aadhaar Card", "7/12 Extract"],
          applyUrl: s.applyUrl || "https://pmkisan.gov.in",
          deadline: s.deadline || "Ongoing"
        }));
      }
    }
  } catch (err) {
    console.warn("[Mobile DataSync] Remote schemes sync unavailable, using cached schemes:", err);
  }

  // Resilient offline fallback
  return SCHEMES;
}

/**
 * Check 24-Hour Sync Status of the KhetiSaathi Cloud Agent
 */
export async function fetchLiveSyncStatus(apiBaseUrl = DEFAULT_API_BASE): Promise<SyncStatusResponse | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${apiBaseUrl}/api/sync`, {
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("[Mobile DataSync] Status check failed:", err);
  }
  return null;
}
