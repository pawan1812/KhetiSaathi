/**
 * Reusable Indian Rupee (INR) currency formatting utility.
 * Formats numbers using the Indian numbering system (Lakhs / Crores),
 * e.g. 430000 -> "₹4,30,000", 1250000 -> "₹12,50,000", 8500 -> "₹8,500".
 * Never abbreviates amounts with K or M.
 */

const inrFormatterNoDecimals = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrFormatterWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatIndianGroupingFallback(value: number, showPaise: boolean): string {
  const isNegative = value < 0;
  const abs = Math.abs(value);
  const fixed = showPaise ? abs.toFixed(2) : Math.round(abs).toString();
  const [intPart, decPart] = fixed.split(".");
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const grouped =
    rest.length > 0 ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${lastThree}` : lastThree;
  const dec = decPart ? `.${decPart}` : "";
  return `${isNegative ? "-" : ""}₹${grouped}${dec}`;
}

export interface FormatCurrencyOptions {
  showPaise?: boolean;
  fallback?: string;
}

export function formatINR(
  amount: number | string | null | undefined,
  options: FormatCurrencyOptions = {}
): string {
  const { showPaise = false, fallback = "—" } = options;
  if (amount === null || amount === undefined || amount === "") {
    return fallback;
  }

  const numeric = typeof amount === "string" ? Number(amount.replace(/[,₹\s]/g, "")) : Number(amount);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  const normalized = showPaise ? numeric : Math.round(numeric);
  try {
    const formatted = showPaise
      ? inrFormatterWithPaise.format(normalized)
      : inrFormatterNoDecimals.format(normalized);
    // Guard against minimal JS runtimes where Intl might omit proper grouping or ₹
    if (Math.abs(normalized) >= 1000 && !formatted.includes(",")) {
      return formatIndianGroupingFallback(normalized, showPaise);
    }
    return formatted.replace(/\s+/g, "");
  } catch {
    return formatIndianGroupingFallback(normalized, showPaise);
  }
}

export function formatIndianNumber(value: number | null | undefined, fallback = "0"): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return fallback;
  try {
    return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
  } catch {
    return String(value);
  }
}

