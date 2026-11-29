"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { getCurrentUser } from "@/lib/userAuth";
import {
  Bell,
  CloudSun,
  AlertTriangle,
  Droplets,
  FlaskConical,
  Sprout,
  CalendarCheck,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowRight,
  CheckCheck,
  Trash2,
  RefreshCw,
  Settings,
} from "lucide-react";

interface NotificationItem {
  id: string;
  category: string;
  type: string;
  title: { en: string; mr: string; hi: string };
  description: { en: string; mr: string; hi: string };
  priority: "high" | "medium" | "low";
  severity: "alert" | "warning" | "info";
  crop?: string;
  dateKey?: string;
  timestamp: string;
  isRead: boolean;
  actionUrl?: string;
}

const CATEGORIES = [
  { id: "all", label: "All Alerts" },
  { id: "daily_farm_action", label: "Daily Farm Action" },
  { id: "weather_alert", label: "Weather Alerts" },
  { id: "irrigation_reminder", label: "Irrigation Reminders" },
  { id: "fertilizer_reminder", label: "Fertilizer Reminders" },
  { id: "pest_disease_alert", label: "Pest & Disease" },
  { id: "crop_growth_stage", label: "Crop Growth Stage" },
  { id: "farm_activity_reminder", label: "Farm Activity" },
];

export default function NotificationsPage() {
  const { language } = useAppStore();
  const [uid, setUid] = useState("user-001");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async (userId: string, category: string, manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(
        `/api/notifications?uid=${encodeURIComponent(userId)}&category=${encodeURIComponent(category)}`
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.warn("Failed loading notifications:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const user = getCurrentUser();
    const activeUid = user?.uid || "user-001";
    setUid(activeUid);
    loadNotifications(activeUid, selectedCategory);
  }, [selectedCategory, loadNotifications]);

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, id, isRead: true }),
    }).catch(() => {});
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, action: "mark_all_read" }),
    }).catch(() => {});
  };

  const handleDelete = async (id: string) => {
    const wasUnread = notifications.find((n) => n.id === id)?.isRead === false;
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    await fetch(`/api/notifications?uid=${encodeURIComponent(uid)}&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "daily_farm_action":
        return <Sparkles className="w-5 h-5 text-emerald-600" />;
      case "weather_alert":
        return <CloudSun className="w-5 h-5 text-sky-500" />;
      case "irrigation_reminder":
        return <Droplets className="w-5 h-5 text-cyan-600" />;
      case "fertilizer_reminder":
        return <FlaskConical className="w-5 h-5 text-amber-600" />;
      case "pest_disease_alert":
        return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      case "crop_growth_stage":
        return <Sprout className="w-5 h-5 text-green-600" />;
      default:
        return <CalendarCheck className="w-5 h-5 text-indigo-500" />;
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-green-900 to-emerald-900 text-white p-7 shadow-xl border border-emerald-500/20">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-semibold border border-white/15">
                <Bell className="w-3.5 h-3.5" />
                Smart Farming Alerts & Reminders
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {language === "mr"
                  ? "कृषी सूचना केंद्र"
                  : language === "hi"
                  ? "स्मार्ट कृषि सूचना केंद्र"
                  : "Notification Center"}
              </h1>
              <p className="text-emerald-100/85 text-xs md:text-sm max-w-2xl">
                Personalized daily farm actions, hyper-local weather warnings, irrigation & crop stage reminders based on your registered plots.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => loadNotifications(uid, selectedCategory, true)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 border border-white/15 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 border border-white/15 transition"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark All Read ({unreadCount})
                </button>
              )}
              <Link
                href="/settings#notifications"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Settings className="w-3.5 h-3.5" />
                Preferences
              </Link>
            </div>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                selectedCategory === c.id
                  ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                  : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-emerald-400"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Loading / Empty / List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-3xl bg-slate-200 dark:bg-neutral-800 animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-12 text-center text-neutral-500 border border-neutral-200 dark:border-neutral-800">
            <Bell className="w-12 h-12 mx-auto text-neutral-400 mb-3" />
            <p className="text-base font-semibold">No notifications in this category</p>
            <p className="text-xs text-neutral-400 mt-1">
              Alerts appear automatically when triggered by weather, crop stage, or daily farm action schedules.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {notifications.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-5 rounded-3xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  !item.isRead
                    ? "bg-white dark:bg-neutral-900 border-emerald-500/40 shadow-md"
                    : "bg-white/80 dark:bg-neutral-900/75 border-neutral-200 dark:border-neutral-800 opacity-85"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shrink-0">
                    {getCategoryIcon(item.category || item.type)}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                      )}
                      <span
                        className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-md uppercase ${
                          item.priority === "high" || item.severity === "alert"
                            ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                            : item.priority === "medium" || item.severity === "warning"
                            ? "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                            : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {(item.priority || "medium").toUpperCase()}
                      </span>
                      {item.crop && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300">
                          🌱 {item.crop}
                        </span>
                      )}
                      <span className="text-xs text-neutral-400 flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" />
                        {new Date(item.timestamp).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <h3 className="text-sm md:text-base font-bold text-neutral-900 dark:text-white">
                      {item.title?.[language] || item.title?.en || ""}
                    </h3>
                    <p className="text-xs md:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      {item.description?.[language] || item.description?.en || ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  {!item.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(item.id)}
                      className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-emerald-600 transition"
                      title="Mark as read"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-rose-600 transition"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    href={item.actionUrl || "/dashboard#today-farm-action"}
                    onClick={() => {
                      if (!item.isRead) handleMarkAsRead(item.id);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
