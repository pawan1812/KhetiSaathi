import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminRtdb, RTDB_BASE_URL } from "@/lib/firebaseAdmin";
import { getISTDateKey, PROMPT_VERSION } from "@/lib/agent/farmAgent";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface FeedbackRecord {
  id: string;
  uid: string;
  dateKey: string;
  helpful: boolean | null;
  acted: boolean | null;
  crop: string;
  sowingDate: string | null;
  district: string;
  action: { urgency: string; message: string; reason: string };
  promptVersion: string;
  comment: string;
  createdAt: string;
}

const inMemoryFeedbacks: FeedbackRecord[] = [];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const uid = String(body.uid || body.farmer_id || "user-001");
    const dateKey = String(body.dateKey || getISTDateKey());
    const helpful = body.helpful === undefined ? null : body.helpful === null ? null : Boolean(body.helpful);
    const acted = body.acted === undefined ? null : body.acted === null ? null : Boolean(body.acted);

    const feedbackId = `fb-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();

    const record = {
      id: feedbackId,
      uid,
      dateKey,
      helpful,
      acted,
      crop: body.crop || "General",
      sowingDate: body.sowingDate || null,
      district: body.district || "Nashik",
      action: {
        urgency: body.urgency || "medium",
        message: body.actionMessage || "",
        reason: body.actionReason || "",
      },
      promptVersion: PROMPT_VERSION,
      comment: body.comment || "",
      createdAt: nowIso,
    };

    inMemoryFeedbacks.unshift(record);
    if (inMemoryFeedbacks.length > 200) inMemoryFeedbacks.pop();

    const cleanRecord = JSON.parse(JSON.stringify(record));

    // Persist feedback & update today's daily recommendation completion status
    const dailyPatch = JSON.parse(
      JSON.stringify({
        ...(acted !== null ? { completed: acted, completedAt: acted ? nowIso : null } : {}),
        ...(helpful !== null ? { helpfulVote: helpful } : {}),
        feedbackUpdatedAt: nowIso,
      })
    );

    let persisted = false;
    if (adminRtdb) {
      try {
        await Promise.all([
          adminRtdb.ref(`farm_action_feedback/${feedbackId}`).set(cleanRecord),
          adminRtdb.ref(`users/${uid}/farmActionDaily/${dateKey}`).update(dailyPatch),
          adminRtdb.ref(`users/${uid}/farmAction`).update(dailyPatch),
        ]);
        persisted = true;
      } catch (err) {
        console.warn("[RTDB] Feedback persist warning:", (err as Error)?.message);
      }
    }

    if (adminDb) {
      try {
        await Promise.all([
          adminDb.collection("farm_action_feedback").doc(feedbackId).set(cleanRecord),
          adminDb.collection("users").doc(uid).collection("farmActionDaily").doc(dateKey).set(dailyPatch, { merge: true }),
        ]);
        persisted = true;
      } catch (err) {
        console.warn("[Firestore] Feedback persist warning:", (err as Error)?.message);
      }
    }

    if (!persisted) {
      await Promise.all([
        fetch(`${RTDB_BASE_URL}/farm_action_feedback/${feedbackId}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanRecord),
          signal: AbortSignal.timeout(3000),
        }),
        fetch(`${RTDB_BASE_URL}/users/${uid}/farmActionDaily/${dateKey}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dailyPatch),
          signal: AbortSignal.timeout(3000),
        }),
      ]).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      feedbackId,
      dateKey,
      completed: acted,
      helpfulVote: helpful,
      message: "Feedback recorded in Firebase.",
    });
  } catch (error: unknown) {
    console.error("POST /api/farm-action/feedback error:", error);
    const msg = error instanceof Error ? error.message : "Failed to save feedback";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter");
    const uidFilter = searchParams.get("uid");

    let allFeedbacks = [...inMemoryFeedbacks];

    if (adminRtdb) {
      try {
        const snap = await adminRtdb.ref("farm_action_feedback").once("value");
        if (snap.exists() && typeof snap.val() === "object") {
          allFeedbacks = Object.values(snap.val());
        }
      } catch {}
    } else {
      try {
        const res = await fetch(`${RTDB_BASE_URL}/farm_action_feedback.json`, {
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === "object") {
            allFeedbacks = Object.values(data);
          }
        }
      } catch {}
    }

    if (uidFilter) {
      allFeedbacks = allFeedbacks.filter((f) => f.uid === uidFilter);
    }
    if (filter === "not_helpful") {
      allFeedbacks = allFeedbacks.filter((f) => f.helpful === false);
    }

    allFeedbacks.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      success: true,
      totalCount: allFeedbacks.length,
      feedbacks: allFeedbacks,
    });
  } catch (error: unknown) {
    console.error("GET /api/farm-action/feedback error:", error);
    const msg = error instanceof Error ? error.message : "Failed loading feedback";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
