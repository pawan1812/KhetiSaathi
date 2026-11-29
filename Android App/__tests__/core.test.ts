/// <reference types="jest" />
import {
  ALL_13_COMMODITIES,
  APMC_MANDIS,
  MSP_BENCHMARKS,
  calculateHaversineDistance,
  getMandisSortedByDistance,
} from "../src/constants/mandiData";
import { OFFLINE_LEAF_KNOWLEDGE } from "../src/services/aiService";
import { BRAND_COLORS, DARK_PALETTE, LIGHT_PALETTE } from "../src/theme/colors";
import { VERIFIED_DEMO_ACCOUNTS } from "../src/services/authService";
import { formatINR } from "../src/utils/formatCurrency";
import {
  computeCropStage,
  computeDaysAfterSowing,
  formatIndianDate,
  parseFlexibleDate,
} from "../src/utils/dateUtils";
import { calculateDashboardFinancials } from "../src/utils/farmMetrics";

describe("KhetiSaathi Android Core Domain & Design System", () => {
  it("supports all 13 required agricultural commodities", () => {
    const required = [
      "onion",
      "soybean",
      "cotton",
      "wheat",
      "mustard",
      "rice",
      "sugarcane",
      "tomato",
      "maize",
      "chickpea",
      "orange",
      "pomegranate",
      "grapes",
    ];
    const ids = ALL_13_COMMODITIES.map((c) => c.id);
    for (const r of required) {
      expect(ids).toContain(r);
      expect(MSP_BENCHMARKS[r]).toBeGreaterThan(0);
    }
  });

  it("calculates Haversine distance accurately and sorts mandis nearest-first", () => {
    const dist = calculateHaversineDistance(21.1458, 79.0882, 21.1458, 79.0882);
    expect(dist).toBe(0);

    const sorted = getMandisSortedByDistance(20.1472, 74.2281, APMC_MANDIS);
    expect(sorted.length).toBeGreaterThan(3);
    expect(sorted[0].district).toBe("Nashik");
    expect((sorted[0].distanceKm ?? 999) <= (sorted[1].distanceKm ?? 999)).toBe(true);
  });

  it("formats Indian currency values in full en-IN numbering without K/M abbreviations", () => {
    expect(formatINR(430000)).toBe("₹4,30,000");
    expect(formatINR(250000)).toBe("₹2,50,000");
    expect(formatINR(1250000)).toBe("₹12,50,000");
    expect(formatINR(8500)).toBe("₹8,500");
    expect(formatINR(null)).toBe("—");
    expect(formatINR(430000)).not.toContain("K");
  });

  it("parses Firebase Timestamps, ISO strings, Dates, and nulls cleanly into Indian dates", () => {
    expect(formatIndianDate("2026-11-29")).toBe("29 Nov 2026");
    expect(formatIndianDate("2026-01-05T18:30:00Z")).toMatch(/2026$/);
    expect(formatIndianDate({ seconds: 1795953600 })).toMatch(/\d{2}\s[A-Za-z]{3}\s2026/);
    expect(formatIndianDate(null)).toBe("Not recorded");
    expect(parseFlexibleDate("2026-11-29")?.getDate()).toBe(29);
    expect(computeDaysAfterSowing("2026-11-01", new Date("2026-11-29T12:00:00"))).toBe(28);
    expect(computeCropStage("cotton", 60)).toBe("Square & Flowering");
  });

  it("computes real dashboard financials without fabricating hardcoded profits", () => {
    const emptyFin = calculateDashboardFinancials([], [], APMC_MANDIS, null);
    expect(emptyFin.projectedNetProfit).toBeNull();
    expect(emptyFin.activeCropsCount).toBe(0);
    expect(emptyFin.totalLoggedExpenses).toBe(0);

    const realFin = calculateDashboardFinancials(
      [
        {
          id: "c1",
          cropId: "cotton",
          cropName: "Cotton",
          variety: "BG-II",
          sowingDate: "2026-06-15",
          plotName: "Plot A",
          gatNumber: "142/1",
          area: 5,
          areaUnit: "acre",
          status: "active",
        },
      ],
      [
        {
          id: "e1",
          title: "Fertilizer Bags",
          category: "Fertilizers",
          amount: 15000,
          date: "2026-11-10",
          cropId: "c1",
          cropName: "Cotton",
          notes: "DAP + Urea",
        },
      ],
      APMC_MANDIS,
      null
    );

    expect(realFin.activeCropsCount).toBe(1);
    expect(realFin.totalLoggedExpenses).toBe(15000);
    expect(realFin.estimatedGrossRevenue).toBeGreaterThan(0);
    expect(realFin.projectedNetProfit).toBe(
      (realFin.estimatedGrossRevenue || 0) - realFin.totalLoggedExpenses
    );
  });

  it("enforces agricultural safety notices in offline reference diagnoses", () => {
    const rust = OFFLINE_LEAF_KNOWLEDGE.soybean_rust;
    expect(rust.kvkHelpline).toBe("1800-180-1551");
    expect(rust.methods.chemical.en.toLowerCase()).toContain("kvk");
    expect(rust.methods.chemical.mr).toContain("1800-180-1551");
  });

  it("uses the specified Dribbble nature-inspired Olive & Ivory palette", () => {
    expect(BRAND_COLORS.ivory).toBe("#F4F5EF");
    expect(BRAND_COLORS.olive).toBe("#304C04");
    expect(BRAND_COLORS.darkGreen).toBe("#121A07");
    expect(LIGHT_PALETTE.background).toBe("#F4F5EF");
    expect(LIGHT_PALETTE.primary).toBe("#304C04");
    expect(DARK_PALETTE.text).toBe("#F4F5EF");
  });

  it("exposes verified demo accounts aligned with backend userAuth credentials", () => {
    expect(VERIFIED_DEMO_ACCOUNTS.length).toBe(3);
    expect(VERIFIED_DEMO_ACCOUNTS.map((u) => u.username)).toEqual(["rajesh", "priya", "suresh"]);
    expect(VERIFIED_DEMO_ACCOUNTS[0].uid).toBe("user-001");
    expect(VERIFIED_DEMO_ACCOUNTS[0].passwordHint).toBe("demo123");
  });
});
