import { NextRequest, NextResponse } from "next/server";
import {
  loadNotificationPreferences,
  saveNotificationPreferences,
} from "@/lib/agent/notification";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function resolveUid(req: NextRequest, bodyUid?: string): string {
  const { searchParams } = new URL(req.url);
  return (
    bodyUid ||
    searchParams.get("uid") ||
    req.headers.get("x-khetisaathi-uid") ||
    req.cookies.get("khetisaathi_uid")?.value ||
    "user-001"
  );
}

export async function GET(req: NextRequest) {
  try {
    const uid = resolveUid(req);
    const preferences = await loadNotificationPreferences(uid);
    return NextResponse.json({
      success: true,
      uid,
      preferences,
    });
  } catch (err) {
    console.error("GET /api/notifications/preferences error:", err);
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Failed loading preferences" },
      { status: 500 }
    );
  }
}

async function handleSave(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = resolveUid(req, body.uid);
    const preferences = await saveNotificationPreferences(uid, body.preferences || body);
    return NextResponse.json({
      success: true,
      uid,
      preferences,
      message: "Notification preferences saved",
    });
  } catch (err) {
    console.error("POST /api/notifications/preferences error:", err);
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Failed saving preferences" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return handleSave(req);
}

export async function PATCH(req: NextRequest) {
  return handleSave(req);
}
