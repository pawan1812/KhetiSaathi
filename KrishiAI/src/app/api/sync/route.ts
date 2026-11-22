import { NextResponse } from "next/server";
import {
  runContinuousDataSyncAgent,
  getLiveSyncStatus,
  getLiveMandis,
  getLiveSchemes,
  getLiveWeatherAlerts
} from "@/lib/agent/dataSyncAgent";

export const dynamic = "force-dynamic";

/**
 * GET /api/sync
 * Returns current status of the 24-hour Data Sync Agent, last sync timestamp, and cache metrics.
 */
export async function GET() {
  try {
    const status = getLiveSyncStatus();
    const mandis = getLiveMandis();
    const schemes = getLiveSchemes();
    const weatherAlerts = getLiveWeatherAlerts();

    return NextResponse.json({
      success: true,
      agent: "KhetiSaathi 24h Continuous Intelligence & Sync Agent",
      status: status.health,
      lastSync: status.lastSyncTimestamp,
      nextScheduledSync: status.nextSyncTimestamp,
      totalRuns: status.totalSyncRuns,
      isSyncing: status.isSyncing,
      counts: {
        apmcMandis: mandis.length,
        governmentSchemes: schemes.length,
        weatherHubsAlerts: weatherAlerts.length
      },
      lastResult: status.lastSyncResult
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: (error as Error)?.message || "Failed to retrieve sync status"
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/sync
 * Manually triggers an immediate full sync across all agricultural data pipelines.
 */
export async function POST() {
  try {
    console.log("[API /api/sync] Triggered manual on-demand agricultural data synchronization...");
    const result = await runContinuousDataSyncAgent();

    return NextResponse.json({
      success: result.success,
      message: "Continuous Data Sync Agent completed successfully.",
      result
    });
  } catch (error) {
    console.error("[API /api/sync] Execution failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error)?.message || "Manual sync execution failed"
      },
      { status: 500 }
    );
  }
}

