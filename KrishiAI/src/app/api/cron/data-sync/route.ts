import { NextResponse } from "next/server";
import { runContinuousDataSyncAgent } from "@/lib/agent/dataSyncAgent";

export const dynamic = "force-dynamic";

/**
 * 24-HOUR CONTINUOUS DATA SYNC CRON ROUTE
 * 
 * Scheduled daily via vercel.json ("0 1 * * *" = 01:00 UTC / 06:30 IST)
 * Keeps Mandi prices, Schemes, Weather Radars, and User KPIs 100% fresh.
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // Validate Vercel cron secret if configured
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      // In development or local preview, allow with warning
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    console.log("[Cron:DataSync] 🚀 Starting scheduled 24-hour agricultural data sync...");
    const syncResult = await runContinuousDataSyncAgent();

    return NextResponse.json({
      success: syncResult.success,
      syncId: syncResult.syncId,
      startedAt: syncResult.startedAt,
      completedAt: syncResult.completedAt,
      durationMs: syncResult.durationMs,
      summary: syncResult.summary,
      modules: syncResult.modules
    });
  } catch (error) {
    console.error("[Cron:DataSync] Uncaught error:", error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error)?.message || "Internal sync failure"
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}

