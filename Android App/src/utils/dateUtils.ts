/**
 * Timezone-safe date parsing and Indian date formatting ("29 Nov 2026").
 * Handles Firebase Timestamps, JS Dates, YYYY-MM-DD strings, ISO strings,
 * numeric epochs, and null/undefined without off-by-one UTC day shifts.
 */

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export interface FirebaseTimestampLike {
  seconds?: number;
  nanoseconds?: number;
  _seconds?: number;
  _nanoseconds?: number;
  toDate?: () => Date;
}

/**
 * Parses arbitrary date inputs into a Date anchored at local 12:00:00 (noon)
 * to eliminate DST/UTC off-by-1-day calendar shifts.
 */
export function parseFlexibleDate(input: unknown): Date | null {
  if (input === null || input === undefined || input === "") {
    return null;
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(input.getFullYear(), input.getMonth(), input.getDate(), 12, 0, 0, 0);
  }

  if (typeof input === "number" && Number.isFinite(input)) {
    const ms = input < 1e12 ? input * 1000 : input;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
  }

  if (typeof input === "object") {
    const ts = input as FirebaseTimestampLike;
    if (typeof ts.toDate === "function") {
      try {
        const d = ts.toDate();
        if (!Number.isNaN(d.getTime())) {
          return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
        }
      } catch {
        return null;
      }
    }
    const sec = typeof ts.seconds === "number" ? ts.seconds : ts._seconds;
    if (typeof sec === "number" && Number.isFinite(sec)) {
      const d = new Date(sec * 1000);
      if (Number.isNaN(d.getTime())) return null;
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
    }
    return null;
  }

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return null;

    // Exact YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss... -> extract calendar date directly
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(trimmed);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]) - 1;
      const day = Number(isoMatch[3]);
      // If it has an explicit UTC Z timestamp with late-night UTC time (e.g. 18:30Z IST midnight),
      // let local Date interpret it if it isn't midnight UTC.
      if (trimmed.includes("T") && !trimmed.includes("T00:00:00") && trimmed.endsWith("Z")) {
        const parsed = new Date(trimmed);
        if (!Number.isNaN(parsed.getTime())) {
          return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
        }
      }
      const d = new Date(year, month, day, 12, 0, 0, 0);
      if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
        return d;
      }
      return null;
    }

    // DD/MM/YYYY or DD-MM-YYYY format
    const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const month = Number(dmyMatch[2]) - 1;
      const year = Number(dmyMatch[3]);
      const d = new Date(year, month, day, 12, 0, 0, 0);
      if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
        return d;
      }
      return null;
    }

    const fallback = new Date(trimmed);
    if (!Number.isNaN(fallback.getTime())) {
      return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 12, 0, 0, 0);
    }
  }

  return null;
}

export function toISODateOnly(input: unknown): string | null {
  const d = parseFlexibleDate(input);
  if (!d) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isValidISODateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return false;
  return parseFlexibleDate(value.trim()) !== null;
}

/**
 * Formats any date into Indian calendar format: "29 Nov 2026".
 * Returns fallback (never invents dates) when input is null/invalid.
 */
export function formatIndianDate(input: unknown, fallback = "Not recorded"): string {
  const d = parseFlexibleDate(input);
  if (!d) return fallback;
  const day = String(d.getDate()).padStart(2, "0");
  const mon = MONTHS_SHORT[d.getMonth()] || "";
  const year = d.getFullYear();
  return `${day} ${mon} ${year}`;
}

export function formatIndianTimestamp(input: unknown, fallback = "—"): string {
  if (!input) return fallback;
  const dOnly = parseFlexibleDate(input);
  if (!dOnly) {
    return typeof input === "string" ? input : fallback;
  }
  const datePart = formatIndianDate(dOnly, fallback);
  if (typeof input === "string" && (input.includes("T") || input.includes(":"))) {
    const raw = new Date(input);
    if (!Number.isNaN(raw.getTime())) {
      const timeStr = raw.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return `${datePart}, ${timeStr}`;
    }
  }
  return datePart;
}

export function computeDaysAfterSowing(sowingDate: unknown, now: Date = new Date()): number | null {
  const sow = parseFlexibleDate(sowingDate);
  if (!sow) return null;
  const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const diffDays = Math.round((todayNoon.getTime() - sow.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function computeHarvestCountdown(
  expectedHarvestDate: unknown,
  now: Date = new Date()
): { daysRemaining: number; overdue: boolean } | null {
  const target = parseFlexibleDate(expectedHarvestDate);
  if (!target) return null;
  const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const diff = Math.round((target.getTime() - todayNoon.getTime()) / (1000 * 60 * 60 * 24));
  return {
    daysRemaining: Math.abs(diff),
    overdue: diff < 0,
  };
}

export function computeCropStage(cropId: string, das: number | null): string {
  if (das === null) return "Stage Unknown";
  const key = (cropId || "").toLowerCase();
  if (das <= 12) return "Germination";
  if (key.includes("sugarcane")) {
    if (das <= 60) return "Tillering";
    if (das <= 210) return "Grand Growth";
    if (das <= 300) return "Ripening";
    return "Harvest Ready";
  }
  if (key.includes("cotton")) {
    if (das <= 45) return "Vegetative";
    if (das <= 85) return "Square & Flowering";
    if (das <= 135) return "Boll Development";
    return "Boll Opening / Harvest";
  }
  if (das <= 30) return "Vegetative";
  if (das <= 60) return "Flowering";
  if (das <= 95) return "Pod / Grain Filling";
  return "Maturity & Harvest";
}

