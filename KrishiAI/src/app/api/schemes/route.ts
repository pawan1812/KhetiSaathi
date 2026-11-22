import { NextResponse } from "next/server";
import { getLiveSchemes, syncGovernmentSchemes } from "@/lib/agent/dataSyncAgent";

export const dynamic = "force-dynamic";

/**
 * GET /api/schemes
 * Returns the verified real-time government schemes with live calculated days remaining.
 */
export async function GET() {
  try {
    let schemes = getLiveSchemes();
    if (!schemes || schemes.length === 0) {
      const synced = await syncGovernmentSchemes();
      schemes = synced.schemes;
    }

    return NextResponse.json({
      success: true,
      count: schemes.length,
      lastUpdated: new Date().toISOString(),
      schemes
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: (error as Error)?.message || "Failed to load live schemes"
      },
      { status: 500 }
    );
  }
}

