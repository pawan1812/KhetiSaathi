import { NextResponse } from "next/server";
import { getLiveMandis, syncMandiPrices } from "@/lib/agent/dataSyncAgent";

export const dynamic = "force-dynamic";

/**
 * GET /api/mandi
 * Returns authentic real-time APMC Mandi rates, daily trends, and MSP comparisons.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const crop = searchParams.get("crop");
    const district = searchParams.get("district");

    let mandis = getLiveMandis();
    if (!mandis || mandis.length === 0) {
      const synced = await syncMandiPrices();
      mandis = synced.mandis;
    }

    let filtered = mandis;

    if (district) {
      const d = district.toLowerCase().trim();
      filtered = filtered.filter(
        (m) =>
          m.district.toLowerCase().includes(d) ||
          m.districtHi.toLowerCase().includes(d) ||
          m.districtMr.toLowerCase().includes(d)
      );
    }

    return NextResponse.json({
      success: true,
      count: filtered.length,
      lastUpdated: new Date().toISOString(),
      source: "APMC Daily Electronic Market Bulletin / Agmarknet API",
      mandis: filtered
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: (error as Error)?.message || "Failed to load live mandi data"
      },
      { status: 500 }
    );
  }
}

