import type { DemoUser } from "./userAuth";

export interface UnifiedCropInput {
  id: string;
  cropId?: string;
  cropName: string;
  area: number;
  areaUnit?: "acre" | "hectare" | "guntha" | string;
  status?: string;
}

export interface UnifiedExpenseInput {
  id: string;
  category?: string;
  amount: number;
  date?: string;
  cropId?: string;
  cropName?: string;
}

export interface UnifiedMandiCommodityInput {
  id?: string;
  name?: { en?: string } | string;
  modalPrice?: number;
}

export interface UnifiedMandiInput {
  commodities?: UnifiedMandiCommodityInput[] | Record<string, UnifiedMandiCommodityInput>;
}

export interface CropFinancialBreakdown {
  cropId: string;
  cropName: string;
  areaAcres: number;
  expectedYieldQtl: number;
  pricePerQtl: number;
  estimatedRevenue: number;
  loggedExpenses: number;
  projectedNetProfit: number;
}

export interface UnifiedDashboardFinancials {
  activeCropsCount: number;
  activeCropNames: string[];
  totalAcresFromCrops: number;
  effectiveAcres: number;
  hasRealCropData: boolean;
  hasRealExpenseData: boolean;
  totalLoggedExpenses: number;
  estimatedGrossRevenue: number | null;
  projectedNetProfit: number | null;
  landUtilization: number;
  activeLoansCount: number;
  cropLoanEligibility: number | null;
  schemeBenefits: number | null;
  schemesAppliedCount: number;
  perCropForecasts: CropFinancialBreakdown[];
}

export const CROP_YIELD_QTL_PER_ACRE: Record<string, number> = {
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

export const FALLBACK_UNIT_PRICE_INR: Record<string, number> = {
  cotton: 7121,
  soybean: 4892,
  wheat: 2275,
  rice: 2300,
  gram: 5440,
  chickpea: 5440,
  tur: 7550,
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

export function convertAreaToAcres(area: number, unit?: string): number {
  const val = Number.isFinite(area) && area > 0 ? area : 0;
  if (unit === "hectare") return val * 2.471;
  if (unit === "guntha") return val / 40;
  return val;
}

export function normalizeCropKey(rawNameOrId: string): string {
  const low = (rawNameOrId || "").toLowerCase();
  for (const k of Object.keys(CROP_YIELD_QTL_PER_ACRE)) {
    if (low.includes(k)) return k;
  }
  return low.split(/[\s(/]+/)[0] || "crop";
}

function resolveLiveMandiPrice(cropKey: string, mandis: UnifiedMandiInput[]): number {
  const prices: number[] = [];
  for (const m of mandis || []) {
    const rawComms = m?.commodities;
    const comms: UnifiedMandiCommodityInput[] = Array.isArray(rawComms)
      ? rawComms
      : rawComms && typeof rawComms === "object"
        ? Object.values(rawComms)
        : [];
    for (const c of comms) {
      const cId = (c.id || "").toLowerCase();
      const cName = typeof c.name === "string" ? c.name.toLowerCase() : (c.name?.en || "").toLowerCase();
      if (cId === cropKey || cName.includes(cropKey) || (cropKey === "orange" && cId === "citrus")) {
        if (typeof c.modalPrice === "number" && c.modalPrice > 0) {
          prices.push(c.modalPrice);
        }
      }
    }
  }
  if (prices.length > 0) {
    return Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
  }
  return FALLBACK_UNIT_PRICE_INR[cropKey] || 3200;
}

export function calculateUnifiedFarmFinancials(
  crops: UnifiedCropInput[],
  expenses: UnifiedExpenseInput[],
  mandis: UnifiedMandiInput[] = [],
  user: Partial<DemoUser> | null = null
): UnifiedDashboardFinancials {
  const activeCrops = (crops || []).filter((c) => c.status !== "archived");

  let totalLoggedExpenses = 0;
  for (const ex of expenses || []) {
    const amt = Number(ex.amount) || 0;
    if (amt > 0) totalLoggedExpenses += amt;
  }

  const totalAcresFromCrops = Number(
    activeCrops.reduce((sum, c) => sum + convertAreaToAcres(Number(c.area) || 0, c.areaUnit), 0).toFixed(2)
  );

  const perCropForecasts: CropFinancialBreakdown[] = activeCrops.map((crop) => {
    const areaAcres = convertAreaToAcres(Number(crop.area) || 0, crop.areaUnit);
    const cropKey = normalizeCropKey(crop.cropId || crop.cropName);
    const yieldPerAcre = CROP_YIELD_QTL_PER_ACRE[cropKey] || 12;
    const expectedYieldQtl = Math.round(areaAcres * yieldPerAcre * 10) / 10;
    const pricePerQtl = resolveLiveMandiPrice(cropKey, mandis);
    const estimatedRevenue = Math.round(expectedYieldQtl * pricePerQtl);

    const linkedExpenses = (expenses || [])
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
  const hasRealExpenseData = (expenses || []).length > 0;

  let estimatedGrossRevenue: number | null = null;
  let projectedNetProfit: number | null = null;

  if (hasRealCropData) {
    estimatedGrossRevenue = perCropForecasts.reduce((s, c) => s + c.estimatedRevenue, 0);
    projectedNetProfit = Math.round(estimatedGrossRevenue - totalLoggedExpenses);
  } else if (hasRealExpenseData) {
    estimatedGrossRevenue = 0;
    projectedNetProfit = Math.round(-totalLoggedExpenses);
  } else if (typeof user?.kpi?.netProfitForecast === "number") {
    projectedNetProfit = user.kpi.netProfitForecast;
  }

  const effectiveAcres = totalAcresFromCrops > 0 ? totalAcresFromCrops : Number(user?.acres || 0);
  const landUtilization =
    typeof user?.kpi?.landUtilization === "number"
      ? user.kpi.landUtilization
      : effectiveAcres > 0
        ? Math.min(96, Math.round(78 + Math.min(18, activeCrops.length * 5)))
        : 0;

  const activeLoansCount =
    typeof user?.kpi?.activeLoans === "number"
      ? user.kpi.activeLoans
      : Array.isArray(user?.loans)
        ? user.loans.length
        : 0;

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

  const schemesAppliedCount =
    typeof user?.kpi?.schemesApplied === "number" ? user.kpi.schemesApplied : schemeBenefits ? 3 : 0;

  const activeCropNames = Array.from(
    new Set(
      activeCrops.map((c) => {
        const raw = c.cropName.split("(")[0].trim();
        return raw || c.cropName;
      })
    )
  );

  return {
    activeCropsCount: activeCrops.length,
    activeCropNames: activeCropNames.length > 0 ? activeCropNames : user?.crops || [],
    totalAcresFromCrops,
    effectiveAcres,
    hasRealCropData,
    hasRealExpenseData,
    totalLoggedExpenses,
    estimatedGrossRevenue,
    projectedNetProfit,
    landUtilization,
    activeLoansCount,
    cropLoanEligibility,
    schemeBenefits,
    schemesAppliedCount,
    perCropForecasts,
  };
}
