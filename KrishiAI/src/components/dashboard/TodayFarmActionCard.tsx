"use client";
import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Info,
  Check,
  Volume2,
  VolumeX,
  Calendar,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { getTranslation } from "@/lib/translations";

interface FarmActionData {
  urgency: "high" | "medium" | "low";
  message: string;
  reason: string;
  crop?: string;
  cropStage?: string;
  district?: string;
  sowingDate?: string | null;
  dateKey?: string;
  updatedAt?: string;
  cached?: boolean;
  completed?: boolean;
  helpfulVote?: boolean | null;
  modelUsed?: string;
}

function formatIndianDateStr(dateKey?: string): string {
  try {
    const dt = dateKey ? new Date(`${dateKey}T12:00:00`) : new Date();
    return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return dateKey || "Today";
  }
}

function formatUpdatedTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function TodayFarmActionCard({ uid }: { uid?: string }) {
  const { language } = useAppStore();
  const t = getTranslation(language);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionData, setActionData] = useState<FarmActionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Persisted feedback states
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [acted, setActed] = useState<boolean>(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const targetUid = uid || "user-001";

  const fetchFarmAction = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh && (refreshing || loading)) return;
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/farm-action?uid=${encodeURIComponent(targetUid)}&lang=${language}${
            isManualRefresh ? "&refresh=true" : ""
          }`
        );
        const data = await res.json();

        if (res.status === 429 && data?.error) {
          setError(data.error);
          return;
        }

        if (data.success && data.action) {
          const meta = data.metadata || {};
          setActionData({
            ...data.action,
            crop: meta.crop,
            cropStage: meta.cropStage,
            district: meta.district,
            sowingDate: meta.sowingDate,
            dateKey: meta.dateKey,
            updatedAt: meta.updatedAt,
            cached: meta.cached,
            completed: Boolean(meta.completed),
            helpfulVote: meta.helpfulVote ?? null,
            modelUsed: meta.modelUsed,
          });
          setHelpful(meta.helpfulVote ?? null);
          setActed(Boolean(meta.completed));
        } else if (data.fallback) {
          setError(data.error || "Showing verified safety guidance.");
          setActionData(data.fallback);
        } else {
          throw new Error(data.error || "Failed to load farm action advisory.");
        }
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : undefined;
        console.warn("Farm action fetch error:", err);
        setError(errMsg || "Network unavailable. Showing offline fallback guidance.");
        setActionData((prev) =>
          prev || {
            urgency: "medium",
            message:
              language === "mr"
                ? "शेतात योग्य ओलावा ठेवा. औषध फवारणी किंवा खताच्या अचूक प्रमाणासाठी स्थानिक कृषी अधिकारी किंवा केव्हीकेशी संपर्क साधा."
                : language === "hi"
                ? "खेत में उचित नमी रखें। किसी भी दवा या उर्वरक की सही मात्रा के लिए स्थानीय कृषि अधिकारी से परामर्श लें।"
                : "Maintain proper soil moisture. Consult your local agriculture officer or KVK for exact chemical dosages.",
            reason:
              language === "mr"
                ? "हवामान व वाढीच्या टप्प्यावर आधारित प्रमाणित सुरक्षित सल्ला."
                : "Standard verified safety guidance.",
          }
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [targetUid, language, refreshing, loading]
  );

  useEffect(() => {
    fetchFarmAction(false);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [targetUid, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !actionData) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${actionData.message}. ${actionData.reason || ""}`
    );
    utterance.lang = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.92;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleFeedback = async (nextHelpful: boolean | null, nextActed: boolean) => {
    setHelpful(nextHelpful);
    setActed(nextActed);
    setFeedbackNotice(null);

    try {
      const res = await fetch("/api/farm-action/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: targetUid,
          dateKey: actionData?.dateKey,
          helpful: nextHelpful,
          acted: nextActed,
          crop: actionData?.crop,
          sowingDate: actionData?.sowingDate,
          district: actionData?.district,
          actionMessage: actionData?.message,
          actionReason: actionData?.reason,
          urgency: actionData?.urgency,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setFeedbackNotice(
          nextActed
            ? "Marked completed & saved to Firebase"
            : t.farmAction?.feedbackThanks || "Feedback saved to Firebase"
        );
      } else {
        setFeedbackNotice("Unable to confirm save in Firebase");
      }
    } catch {
      setFeedbackNotice("Offline — feedback could not reach Firebase");
    }
  };

  const urgencyConfig = {
    high: {
      badgeText: "HIGH",
      bgClass: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30",
      borderClass: "border-rose-500/30",
      accentBg: "from-rose-500/10 to-transparent",
      icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
    },
    medium: {
      badgeText: "MEDIUM",
      bgClass: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
      borderClass: "border-amber-500/30",
      accentBg: "from-amber-500/10 to-transparent",
      icon: <Clock className="w-4 h-4 text-amber-600" />,
    },
    low: {
      badgeText: "LOW",
      bgClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
      borderClass: "border-emerald-500/30",
      accentBg: "from-emerald-500/10 to-transparent",
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
    },
  };

  const currentUrgency = actionData?.urgency || "medium";
  const cfg = urgencyConfig[currentUrgency] || urgencyConfig.medium;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-3xl border ${cfg.borderClass} bg-[var(--bg-card)] shadow-sm p-5 md:p-6`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${cfg.accentBg} pointer-events-none opacity-60`} />

      <div className="relative z-10 space-y-4">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-500 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base md:text-lg font-black text-[var(--text-primary)]">
                  {t.farmAction?.title || "Today's Farm Action"}
                </h3>
                {actionData?.crop && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-500/20">
                    🌱 {actionData.crop}
                  </span>
                )}
                {actionData?.cropStage && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {actionData.cropStage}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="w-3 h-3" />
                  {formatIndianDateStr(actionData?.dateKey)}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {actionData?.updatedAt
                  ? `Last updated: ${formatUpdatedTime(actionData.updatedAt)}${
                      actionData.cached ? " (Daily Cache)" : " (Live AI)"
                    }`
                  : t.farmAction?.subtitle ||
                    "Proactive AI intelligence tailored to your crop, weather & stage"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${cfg.bgClass}`}>
              {cfg.icon}
              {cfg.badgeText}
            </span>

            <button
              type="button"
              onClick={handleToggleSpeak}
              disabled={loading || !actionData}
              title={speaking ? "Stop Audio" : "Listen in Selected Language"}
              aria-label={speaking ? "Stop Audio" : "Play Audio Advisory"}
              className={`p-2 rounded-xl transition border ${
                speaking
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => fetchFarmAction(true)}
              disabled={refreshing || loading}
              title={t.farmAction?.refreshAction || "Refresh Advisory"}
              aria-label="Refresh Farm Action"
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-emerald-600" : ""}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content body */}
        {loading ? (
          <div className="space-y-3 py-2 animate-pulse">
            <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-lg w-3/4"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-lg w-full"></div>
            <div className="h-3 bg-slate-100 dark:bg-slate-900 rounded-lg w-1/2"></div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-base md:text-lg font-bold text-[var(--text-primary)] leading-relaxed">
              {actionData?.message}
            </p>

            {actionData?.reason && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-[var(--border)] text-xs text-[var(--text-muted)]">
                <Info className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[var(--text-primary)] mr-1">
                    {t.farmAction?.whyThisAction || "Why this is recommended:"}
                  </span>
                  {actionData.reason}
                </div>
              </div>
            )}

            {/* Helpful / Not Helpful / Done action buttons */}
            <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFeedback(true, acted)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition border ${
                    helpful === true
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-[var(--text-primary)] border-transparent hover:bg-slate-200"
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Helpful
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback(false, acted)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition border ${
                    helpful === false
                      ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-[var(--text-primary)] border-transparent hover:bg-slate-200"
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  Not Helpful
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback(helpful, !acted)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition border ${
                    acted
                      ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-[var(--text-primary)] border-transparent hover:bg-slate-200"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {acted ? "Done ✓" : "Mark Done"}
                </button>
              </div>

              {feedbackNotice && (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                  ✓ {feedbackNotice}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
