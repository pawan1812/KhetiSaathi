import type { APMCMandi } from "../constants/mandiData";
import { MSP_BENCHMARKS } from "../constants/mandiData";
import type { ExpenseRecord, UserCropRecord } from "../services/dataSyncService";
import type { AuthenticatedFarmer } from "../store/useAppStore";

export interface CropFinancialItem {
  cropId: string;
  cropName: string;
  areaAcres: number;
  expectedYieldQtl: number;
  pricePerQtl: number;
  estimatedRevenue: number;
  loggedExpenses: number;
  projectedNetProfit: number;
}

export interface DashboardFinancials {
  activeCropsCount: number;
  totalAcresFromCrops: number;
  hasRealCropData: boolean;
  hasRealExpenseData: boolean;
  totalLoggedExpenses: number;
  monthlyExpenses: number;
  estimatedGrossRevenue: number | null;
  projectedNetProfit: number | null;
  cropLoanEligibility: number | null;
  schemeBenefits: number | null;
  categoryTotals: { category: string; amount: number }[];
  cropWiseTotals: { cropKey: string; cropName: string; amount: number }[];
  perCropForecasts: CropFinancialItem[];
}

// Conservative ICAR/State average yield per acre in quintals & fallback price/qtl if live mandi missing
const CROP_YIELD_QTL_PER_ACRE: Record<string, number> = {
  cotton: 11,
  soybean: 9,
  onion: 110,
  wheat: 18,
  rice: 22,
  sugarcane: 380,
  gram: 8,
  chickpea: 8,
  tur: 7,
  maize: 20,
  mustard: 7,
  tomato: 140,
  potato: 95,
  grapes: 75,
  orange: 60,
  citrus: 60,
};

const FALLBACK_UNIT_PRICE_INR: Record<string, number> = {
  cotton: MSP_BENCHMARKS.cotton || 7121,
  soybean: MSP_BENCHMARKS.soybean || 4892,
  wheat: MSP_BENCHMARKS.wheat || 2275,
  rice: MSP_BENCHMARKS.rice || 2300,
  gram: MSP_BENCHMARKS.gram || 5440,
  chickpea: MSP_BENCHMARKS.gram || 5440,
  tur: MSP_BENCHMARKS.tur || 7550,
  onion: 2150,
  sugarcane: 340,
  maize: 2180,
  mustard: 5650,
  tomato: 1850,
  potato: 1650,
  grapes: 4500,
  orange: 3200,
  citrus: 3200,
};

function convertToAcres(area: number, unit?: string): number {
  const val = Number.isFinite(area) && area > 0 ? area : 0;
  if (unit === "hectare") return val * 2.471;
  if (unit === "guntha") return val / 40;
  return val;
}

function normalizeCropKey(rawNameOrId: string): string {
  const low = (rawNameOrId || "").toLowerCase();
  for (const k of Object.keys(CROP_YIELD_QTL_PER_ACRE)) {
    if (low.includes(k)) return k;
  }
  return low.split(/[\s(/]+/)[0] || "crop";
}

function resolveLiveMandiPrice(cropKey: string, mandis: APMCMandi[]): number {
  const prices: number[] = [];
  for (const m of mandis || []) {
    const rawComms: unknown = m?.commodities;
    const comms = Array.isArray(rawComms)
      ? rawComms
      : rawComms && typeof rawComms === "object"
        ? Object.values(rawComms)
        : [];
    for (const c of comms) {
      const cId = (c.id || "").toLowerCase();
      const cName = typeof c.name === "string" ? c.name.toLowerCase() : (c.name?.en || "").toLowerCase();
      if (cId === cropKey || cName.includes(cropKey) || (cropKey === "orange" && cId === "citrus")) {
        if (typeof c.modalPrice === "number" && c.modalPrice > 0) prices.push(c.modalPrice);
      }
    }
  }
  if (prices.length > 0) {
    return Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
  }
  return FALLBACK_UNIT_PRICE_INR[cropKey] || 3200;
}

export function calculateDashboardFinancials(
  crops: UserCropRecord[],
  expenses: ExpenseRecord[],
  mandis: APMCMandi[] = [],
  user: AuthenticatedFarmer | null = null
): DashboardFinancials {
  const activeCrops = crops.filter((c) => c.status !== "archived");
  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  let totalLoggedExpenses = 0;
  let monthlyExpenses = 0;
  const catMap = new Map<string, number>();
  const cropExpMap = new Map<string, { cropName: string; amount: number }>();

  for (const ex of expenses) {
    const amt = Number(ex.amount) || 0;
    if (amt <= 0) continue;
    totalLoggedExpenses += amt;

    if (typeof ex.date === "string" && ex.date.startsWith(currentMonthPrefix)) {
      monthlyExpenses += amt;
    }

    const cat = ex.category || "Other";
    catMap.set(cat, (catMap.get(cat) || 0) + amt);

    const cropKey = ex.cropId || (ex.cropName ? normalizeCropKey(ex.cropName) : "general");
    const cropLabel = ex.cropName || (cropKey === "general" ? "General Farm" : cropKey);
    const prev = cropExpMap.get(cropKey) || { cropName: cropLabel, amount: 0 };
    cropExpMap.set(cropKey, { cropName: prev.cropName, amount: prev.amount + amt });
  }

  const categoryTotals = Array.from(catMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const cropWiseTotals = Array.from(cropExpMap.entries())
    .map(([cropKey, v]) => ({ cropKey, cropName: v.cropName, amount: v.amount }))
    .sort((a, b) => b.amount - a.amount);

  const totalAcresFromCrops = Number(
    activeCrops.reduce((sum, c) => sum + convertToAcres(c.area, c.areaUnit), 0).toFixed(2)
  );

  const perCropForecasts: CropFinancialItem[] = activeCrops.map((crop) => {
    const areaAcres = convertToAcres(crop.area, crop.areaUnit);
    const cropKey = normalizeCropKey(crop.cropId || crop.cropName);
    const yieldPerAcre = CROP_YIELD_QTL_PER_ACRE[cropKey] || 12;
    const expectedYieldQtl = Math.round(areaAcres * yieldPerAcre * 10) / 10;
    const pricePerQtl = resolveLiveMandiPrice(cropKey, mandis);
    const estimatedRevenue = Math.round(expectedYieldQtl * pricePerQtl);

    // Match expenses linked directly by crop id or crop name
    const linkedExpenses = expenses
      .filter((e) => {
        if (e.cropId && e.cropId === crop.id) return true;
        if (e.cropId && e.cropId.toLowerCase() === cropKey) return true;
        if (e.cropName && normalizeCropKey(e.cropName) === cropKey) return true;
        return false;
      })
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      areaAcres,
      expectedYieldQtl,
      pricePerQtl,
      estimatedRevenue,
      loggedExpenses: linkedExpenses,
      projectedNetProfit: Math.round(estimatedRevenue - linkedExpenses),
    };
  });

  const hasRealCropData = activeCrops.length > 0;
  const hasRealExpenseData = expenses.length > 0;

  let estimatedGrossRevenue: number | null = null;
  let projectedNetProfit: number | null = null;

  if (hasRealCropData) {
    estimatedGrossRevenue = perCropForecasts.reduce((s, c) => s + c.estimatedRevenue, 0);
    projectedNetProfit = Math.round(estimatedGrossRevenue - totalLoggedExpenses);
  } else if (hasRealExpenseData) {
    estimatedGrossRevenue = 0;
    projectedNetProfit = Math.round(-totalLoggedExpenses);
  }

  const effectiveAcres = totalAcresFromCrops > 0 ? totalAcresFromCrops : Number(user?.acres || 0);
  const cropLoanEligibility =
    user?.kpi?.totalLoanAmount && user.kpi.totalLoanAmount > 0
      ? user.kpi.totalLoanAmount
      : effectiveAcres > 0
        ? Math.round(effectiveAcres * 38000)
        : null;

  const schemeBenefits =
    typeof user?.kpi?.schemeBenefits === "number" && user.kpi.schemeBenefits > 0
      ? user.kpi.schemeBenefits
      : null;

  return {
    activeCropsCount: activeCrops.length,
    totalAcresFromCrops: effectiveAcres,
    hasRealCropData,
    hasRealExpenseData,
    totalLoggedExpenses,
    monthlyExpenses,
    estimatedGrossRevenue,
    projectedNetProfit,
    cropLoanEligibility,
    schemeBenefits,
    categoryTotals,
    cropWiseTotals,
    perCropForecasts,
  };
}

