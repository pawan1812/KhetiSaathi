import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Platform,
  StatusBar,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Speech from "expo-speech";
import {
  Bell,
  Sun,
  Moon,
  CloudRain,
  Wind,
  Droplets,
  IndianRupee,
  Landmark,
  Gift,
  Sparkles,
  Volume2,
  VolumeX,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  RefreshCw,
  Calendar,
  Sprout,
  Clock,
  Bot,
  FlaskConical,
  FileText,
  Warehouse,
  Tractor,
  Receipt,
  Activity,
  ChevronRight,
  MapPin,
} from "lucide-react-native";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";
import { PremiumCard } from "../../src/components/ui/PremiumCard";
import { MetricCard } from "../../src/components/ui/MetricCard";
import { CircularGauge } from "../../src/components/ui/CircularGauge";
import { StatusPill } from "../../src/components/ui/StatusPill";
import { OfflineBanner } from "../../src/components/ui/OfflineBanner";
import { SkeletonCard } from "../../src/components/ui/EmptyState";
import { fetchMobileFarmAction, sendMobileActionFeedback } from "../../src/services/farmActionService";
import { fetchLiveWeather } from "../../src/services/weatherService";
import { refreshFarmerProfile } from "../../src/services/authService";
import {
  fetchLiveMandiPrices,
  fetchNotificationsApi,
  fetchUserCrops,
  fetchUserExpenses,
} from "../../src/services/dataSyncService";
import { checkNetworkConnectivity } from "../../src/services/nativeService";
import { formatINR } from "../../src/utils/formatCurrency";
import { calculateDashboardFinancials } from "../../src/utils/farmMetrics";

export default function HomeDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const { palette, isDark, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setThemePreference = useAppStore((s) => s.setThemePreference);

  const [speaking, setSpeaking] = useState(false);
  const [helpfulVote, setHelpfulVote] = useState<boolean | null>(null);
  const [actedDone, setActedDone] = useState<boolean | null>(null);
  const [refreshingAction, setRefreshingAction] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const uid = user?.uid || "user-001";

  const {
    data: farmAction,
    isLoading: actionLoading,
    refetch: refetchAction,
  } = useQuery({
    queryKey: ["farm-action", uid, language],
    queryFn: () => fetchMobileFarmAction(uid, language),
  });

  useEffect(() => {
    if (farmAction) {
      if (farmAction.helpfulVote !== undefined) {
        setHelpfulVote(farmAction.helpfulVote ?? null);
      }
      if (farmAction.completed !== undefined) {
        setActedDone(Boolean(farmAction.completed));
      }
    }
  }, [farmAction]);

  const { data: weather, refetch: refetchWeather } = useQuery({
    queryKey: ["weather-home", user?.district],
    queryFn: () =>
      fetchLiveWeather(
        21.1458,
        79.0882,
        `${user?.district || "Nagpur"}, ${user?.state || "Maharashtra"}`
      ),
  });

  const { data: cropsData, refetch: refetchCrops } = useQuery({
    queryKey: ["user-crops", uid],
    queryFn: () => fetchUserCrops(uid),
  });

  const { data: expensesData, refetch: refetchExpenses } = useQuery({
    queryKey: ["expenses", uid],
    queryFn: () => fetchUserExpenses(uid),
  });

  const { refetch: refetchProfile } = useQuery({
    queryKey: ["profile-sync", uid],
    queryFn: () => refreshFarmerProfile(uid),
    staleTime: 60 * 1000,
  });

  const { data: mandiData, refetch: refetchMandi } = useQuery({
    queryKey: ["mandi-live"],
    queryFn: () => fetchLiveMandiPrices(),
  });

  const { data: notifData, refetch: refetchNotifs } = useQuery({
    queryKey: ["notifications", uid],
    queryFn: () => fetchNotificationsApi(uid),
  });

  const dbCrops = cropsData?.crops || [];
  const dbExpenses = expensesData?.expenses || [];
  const dbMandis = mandiData?.mandis || [];

  const financials = useMemo(
    () => calculateDashboardFinancials(dbCrops, dbExpenses, dbMandis, user),
    [dbCrops, dbExpenses, dbMandis, user]
  );

  const displayAcres = financials.totalAcresFromCrops || user?.acres || 0;
  const activeCropLabels = useMemo(() => {
    const active = dbCrops.filter((c) => c.status !== "archived");
    if (active.length > 0) {
      return active.map((c) => c.cropName.split(" ")[0]);
    }
    return user?.crops || [];
  }, [dbCrops, user?.crops]);

  const landUtil =
    user?.kpi?.landUtilization ??
    (displayAcres > 0 ? Math.min(96, Math.round(78 + Math.min(18, financials.activeCropsCount * 5))) : 0);

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await checkNetworkConnectivity();
    await Promise.all([
      refetchProfile(),
      refetchAction(),
      refetchWeather(),
      refetchCrops(),
      refetchExpenses(),
      refetchMandi(),
      refetchNotifs(),
    ]);
    setRefreshing(false);
  };

  const handleSpeakAction = () => {
    if (!farmAction) return;
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const text = `${farmAction.message}. ${farmAction.reason}`;
    Speech.speak(text, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.9,
      onDone: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleRefreshAction = async () => {
    if (refreshingAction) return;
    setRefreshingAction(true);
    setActionNotice(null);
    const fresh = await fetchMobileFarmAction(uid, language, { forceRefresh: true });
    queryClient.setQueryData(["farm-action", uid, language], fresh);
    if (fresh.rateLimited && fresh.error) {
      setActionNotice(fresh.error);
    } else if (fresh.error) {
      setActionNotice(fresh.error);
    }
    setRefreshingAction(false);
  };

  const handleFeedback = async (helpful: boolean | null, acted: boolean | null) => {
    if (helpful !== null) setHelpfulVote(helpful);
    if (acted !== null) setActedDone(acted);
    const ok = await sendMobileActionFeedback(helpful ?? helpfulVote, acted ?? actedDone, uid, {
      dateKey: farmAction?.dateKey,
      crop: farmAction?.crop,
      sowingDate: farmAction?.sowingDate,
      district: farmAction?.district,
      actionMessage: farmAction?.message,
      actionReason: farmAction?.reason,
      urgency: farmAction?.urgency,
      lang: language,
    });
    if (!ok) {
      setActionNotice(
        language === "mr"
          ? "प्रतिक्रिया जतन करण्यात अडचण आली. नेटवर्क तपासा."
          : language === "hi"
          ? "प्रतिक्रिया सहेजने में समस्या आई। नेटवर्क जांचें।"
          : "Could not save feedback to cloud. Check connection."
      );
    } else {
      setActionNotice(null);
    }
  };

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString();
    }
  }, []);

  const updatedTimeFormatted = useMemo(() => {
    if (!farmAction?.updatedAt) return "";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(farmAction.updatedAt));
    } catch {
      return "";
    }
  }, [farmAction?.updatedAt]);

  // Safe top padding respecting Android status bar and display cutouts
  const topPad =
    Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12) + 4;

  // Deterministic responsive column sizing so cards never overlap or clip
  const horizontalPad = 16;
  const contentWidth = Math.max(280, width - horizontalPad * 2);
  const kpiGap = 12;
  const kpiCardWidth = Math.floor((contentWidth - kpiGap) / 2);

  const toolColumns = width >= 340 ? 3 : 2;
  const toolGap = 10;
  const toolCardWidth = Math.floor((contentWidth - toolGap * (toolColumns - 1)) / toolColumns);

  const quickShortcuts = [
    {
      label: language === "mr" ? "AI डॉक्टर" : language === "hi" ? "AI डॉक्टर" : "AI Doctor",
      icon: <Bot size={20} color={palette.primary} />,
      route: "/chat",
    },
    {
      label: language === "mr" ? "खत गणित" : language === "hi" ? "खाद गणना" : "Fertilizer",
      icon: <FlaskConical size={20} color={palette.primary} />,
      route: "/fertilizer",
    },
    {
      label: language === "mr" ? "योजना" : language === "hi" ? "योजनाएं" : "Schemes",
      icon: <FileText size={20} color={palette.primary} />,
      route: "/schemes",
    },
    {
      label: language === "mr" ? "गोदामे" : language === "hi" ? "गोदाम" : "Storage",
      icon: <Warehouse size={20} color={palette.primary} />,
      route: "/warehouses",
    },
    {
      label: language === "mr" ? "यंत्र बँक" : language === "hi" ? "यंत्र बैंक" : "CHC Bank",
      icon: <Tractor size={20} color={palette.primary} />,
      route: "/chc",
    },
    {
      label: language === "mr" ? "खर्च वही" : language === "hi" ? "खर्च खाता" : "Expenses",
      icon: <Receipt size={20} color={palette.primary} />,
      route: "/expenses",
    },
    {
      label: language === "mr" ? "माती कार्ड" : language === "hi" ? "मृदा कार्ड" : "Soil Card",
      icon: <Activity size={20} color={palette.primary} />,
      route: "/soil-health",
    },
    {
      label: language === "mr" ? "पीक कर्ज" : language === "hi" ? "किसान ऋण" : "KCC Loan",
      icon: <Landmark size={20} color={palette.primary} />,
      route: "/loans",
    },
  ];

  const profitValueDisplay =
    financials.projectedNetProfit !== null
      ? formatINR(financials.projectedNetProfit)
      : language === "mr"
      ? "माहिती नाही"
      : "No Crops";

  const profitSubtitleDisplay = financials.hasRealCropData
    ? `Rev ${formatINR(financials.estimatedGrossRevenue)} - Exp ${formatINR(financials.totalLoggedExpenses)}`
    : financials.hasRealExpenseData
    ? `Logged Exp: ${formatINR(financials.totalLoggedExpenses)}`
    : language === "mr"
    ? "पिके आणि खर्च नोंदवा"
    : "Add crops & expenses";

  const profitTrendLabel = financials.hasRealCropData
    ? financials.totalLoggedExpenses > 0
      ? `Exp ${formatINR(financials.totalLoggedExpenses)}`
      : "Forecast"
    : undefined;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={[
        styles.scroll,
        {
          paddingTop: topPad,
          paddingBottom: 24 + Math.max(insets.bottom, 8),
        },
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.primary} />
      }
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      {/* Top Greeting Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.push("/settings")} style={{ flex: 1 }}>
          <Text
            style={[styles.greetingSmall, { color: palette.textSecondary, fontFamily: font("medium") }]}
          >
            {language === "mr"
              ? "नमस्कार शेतकरी बंधू,"
              : language === "hi"
              ? "नमस्कार किसान भाई,"
              : "Namaste,"}
          </Text>
          <Text
            style={[styles.farmerName, { color: palette.text, fontFamily: font("extraBold") }]}
            numberOfLines={1}
          >
            {user?.name || "Kisan Partner"}
          </Text>
          <View style={styles.locRow}>
            <MapPin size={12} color={palette.primary} />
            <Text
              style={[styles.locText, { color: palette.textMuted, fontFamily: font("medium") }]}
              numberOfLines={1}
            >
              {user?.district || "Nagpur"}, {user?.state || "Maharashtra"} • {displayAcres} Acres
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setLanguage(language === "mr" ? "hi" : language === "hi" ? "en" : "mr")}
            accessibilityLabel="Change Language"
            style={[styles.pillIconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
              {language.toUpperCase()}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setThemePreference(isDark ? "light" : "dark")}
            accessibilityLabel="Toggle Theme"
            style={[styles.circleBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            {isDark ? <Sun size={18} color={palette.warning} /> : <Moon size={18} color={palette.text} />}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            accessibilityLabel="Open Notifications"
            style={[styles.circleBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Bell size={18} color={palette.text} />
            {(notifData?.unreadCount || 0) > 0 ? (
              <View style={[styles.notifBadgeCount, { backgroundColor: palette.error }]}>
                <Text style={styles.notifBadgeText}>
                  {(notifData?.unreadCount || 0) > 9 ? "9+" : notifData?.unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      <OfflineBanner onRetry={onRefresh} />

      {/* Today's Proactive Farm Action Hero Card */}
      <PremiumCard variant="olive" padding={18} style={{ gap: 10 }}>
        <View style={styles.actionHeader}>
          <View style={styles.actionBadgeRow}>
            <Sparkles size={15} color="#E8EDDF" />
            <Text style={[styles.actionBadgeLabel, { fontFamily: font("bold") }]} numberOfLines={1}>
              {language === "mr"
                ? "आजचा कृषी सल्ला"
                : language === "hi"
                ? "आज का कृषि कार्य"
                : "TODAY'S FARM ACTION"}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {farmAction ? (
              <StatusPill
                label={farmAction.urgency.toUpperCase()}
                tone={
                  farmAction.urgency === "high"
                    ? "error"
                    : farmAction.urgency === "medium"
                    ? "warning"
                    : "success"
                }
              />
            ) : null}
            <TouchableOpacity
              onPress={handleRefreshAction}
              disabled={refreshingAction}
              accessibilityLabel="Refresh Today's Farm Action"
              style={styles.speakPill}
            >
              {refreshingAction ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <RefreshCw size={14} color="#FFFFFF" />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSpeakAction}
              accessibilityLabel="Speak Farm Action Advice"
              style={styles.speakPill}
            >
              {speaking ? (
                <VolumeX size={16} color="#FFFFFF" />
              ) : (
                <Volume2 size={16} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionMetaRow}>
          <View style={styles.metaChip}>
            <Calendar size={11} color="#E8EDDF" />
            <Text style={styles.metaChipText}>{todayFormatted}</Text>
          </View>
          {farmAction?.crop ? (
            <View style={styles.metaChip}>
              <Sprout size={11} color="#E8EDDF" />
              <Text style={styles.metaChipText}>
                {farmAction.crop}
                {farmAction.cropStage ? ` • ${farmAction.cropStage}` : ""}
              </Text>
            </View>
          ) : null}
          {updatedTimeFormatted ? (
            <View style={styles.metaChip}>
              <Clock size={11} color="#E8EDDF" />
              <Text style={styles.metaChipText}>{updatedTimeFormatted}</Text>
            </View>
          ) : null}
        </View>

        {actionNotice ? (
          <Text style={styles.actionNoticeText}>{actionNotice}</Text>
        ) : null}

        {actionLoading && !farmAction ? (
          <SkeletonCard height={78} />
        ) : (
          <>
            <Text style={[styles.actionMsg, { fontFamily: font("bold") }]}>
              {farmAction?.message}
            </Text>
            <Text style={[styles.actionReason, { fontFamily: font("regular") }]}>
              {farmAction?.reason}
            </Text>
            <View style={styles.actionFeedbackRow}>
              <TouchableOpacity
                onPress={() => handleFeedback(true, actedDone)}
                accessibilityLabel="Mark advice helpful"
                style={[styles.fbChip, helpfulVote === true && styles.fbChipActive]}
              >
                <ThumbsUp size={13} color="#FFFFFF" />
                <Text style={styles.fbText}>
                  {language === "mr" ? "उपयुक्त" : language === "hi" ? "उपयोगी" : "Helpful"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleFeedback(false, actedDone)}
                accessibilityLabel="Mark advice not helpful"
                style={[styles.fbChip, helpfulVote === false && styles.fbChipActive]}
              >
                <ThumbsDown size={13} color="#FFFFFF" />
                <Text style={styles.fbText}>
                  {language === "mr" ? "नाही" : language === "hi" ? "नहीं" : "No"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleFeedback(helpfulVote, !actedDone)}
                accessibilityLabel="Mark farm action done"
                style={[styles.fbChip, actedDone === true && styles.fbChipDone]}
              >
                <CheckCircle2 size={13} color="#FFFFFF" />
                <Text style={styles.fbText}>
                  {actedDone
                    ? language === "mr"
                      ? "पूर्ण झाले"
                      : language === "hi"
                      ? "पूर्ण हुआ"
                      : "Completed"
                    : language === "mr"
                    ? "अंमल केला"
                    : language === "hi"
                    ? "लागू किया"
                    : "Done"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </PremiumCard>

      {/* Hyper-local Weather Summary Widget */}
      <TouchableOpacity activeOpacity={0.88} onPress={() => router.push("/weather")}>
        <PremiumCard padding={16} style={{ gap: 10 }}>
          <View style={styles.weatherTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionEyebrow, { color: palette.textMuted, fontFamily: font("bold") }]}>
                OPEN-METEO LIVE WEATHER
              </Text>
              <Text style={[styles.weatherTemp, { color: palette.text, fontFamily: font("extraBold") }]}>
                {weather?.currentTemp ?? 31}°C{" "}
                <Text style={{ fontSize: 14, color: palette.textSecondary, fontFamily: font("medium") }}>
                  • {weather?.weatherDescription[language] || weather?.weatherDescription.en}
                </Text>
              </Text>
            </View>
            <ChevronRight size={20} color={palette.textMuted} />
          </View>

          <View style={[styles.weatherStats, { backgroundColor: palette.surfaceMuted }]}>
            <View style={styles.wStat}>
              <CloudRain size={15} color={palette.info} />
              <Text style={[styles.wStatText, { color: palette.text, fontFamily: font("semiBold") }]}>
                {weather?.rainProbability ?? 15}% Rain
              </Text>
            </View>
            <View style={styles.wStat}>
              <Droplets size={15} color={palette.success} />
              <Text style={[styles.wStatText, { color: palette.text, fontFamily: font("semiBold") }]}>
                {weather?.humidity ?? 48}% RH
              </Text>
            </View>
            <View style={styles.wStat}>
              <Wind size={15} color={palette.secondarySlate} />
              <Text style={[styles.wStatText, { color: palette.text, fontFamily: font("semiBold") }]}>
                {weather?.windSpeed ?? 12} km/h
              </Text>
            </View>
          </View>
        </PremiumCard>
      </TouchableOpacity>

      {/* Land Utilization & Health Score Card */}
      <PremiumCard padding={16}>
        <View style={styles.utilRow}>
          <CircularGauge
            value={landUtil}
            size={84}
            sublabel={language === "mr" ? "जमीन वापर" : "Utilized"}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.utilTitle, { color: palette.text, fontFamily: font("bold") }]}>
              {language === "mr" ? "शेत आरोग्य व जमिनीची स्थिती" : "Farm Health Score"}
            </Text>
            <Text
              style={[styles.utilSub, { color: palette.textSecondary, fontFamily: font("regular") }]}
              numberOfLines={2}
            >
              {displayAcres} Acres •{" "}
              {activeCropLabels.length > 0
                ? activeCropLabels.join(", ")
                : language === "mr"
                ? "कोणतेही पीक नोंदवलेले नाही"
                : "No active crops registered"}
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/health-score")}
              style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}
            >
              <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                {language === "mr" ? "संपूर्ण आरोग्य स्कोर पहा" : "View Farm Health Score"} →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </PremiumCard>

      {/* 2x2 Financial & Farm KPI Grid (Full Indian INR Formatting, Real DB Values) */}
      <View style={[styles.kpiGrid, { gap: kpiGap }]}>
        <MetricCard
          width={kpiCardWidth}
          title={language === "mr" ? "अंदाजित नफा" : "Net Profit Forecast"}
          value={profitValueDisplay}
          subtitle={profitSubtitleDisplay}
          trend={profitTrendLabel}
          trendType={
            financials.projectedNetProfit !== null && financials.projectedNetProfit >= 0
              ? "up"
              : financials.projectedNetProfit !== null
              ? "down"
              : "neutral"
          }
          icon={<IndianRupee size={18} color={palette.primary} />}
          onPress={() => router.push("/(tabs)/crops")}
        />
        <MetricCard
          width={kpiCardWidth}
          title={language === "mr" ? "पीक कर्ज (KCC)" : "Crop Loan Limit"}
          value={
            financials.cropLoanEligibility !== null
              ? formatINR(financials.cropLoanEligibility)
              : "Not set"
          }
          subtitle={
            user?.kpi?.activeLoans
              ? `${user.kpi.activeLoans} Active • 0% Interest ≤ ₹3,00,000`
              : "0% Interest ≤ ₹3,00,000"
          }
          icon={<Landmark size={18} color={palette.primary} />}
          onPress={() => router.push("/loans")}
        />
        <MetricCard
          width={kpiCardWidth}
          title={language === "mr" ? "योजना लाभ" : "Scheme Benefits"}
          value={
            financials.schemeBenefits !== null
              ? formatINR(financials.schemeBenefits)
              : formatINR(0)
          }
          subtitle={
            financials.schemeBenefits
              ? `${user?.kpi?.schemesApplied ?? 4} active • PM-KISAN + DBT`
              : "Explore Schemes"
          }
          trend={financials.schemeBenefits ? `${user?.kpi?.schemesApplied ?? 4} Active` : undefined}
          trendType={financials.schemeBenefits ? "up" : "neutral"}
          icon={<Gift size={18} color={palette.success} />}
          onPress={() => router.push("/schemes")}
        />
        <MetricCard
          width={kpiCardWidth}
          title={language === "mr" ? "नोंदवलेली पिके" : "Registered Crops"}
          value={String(financials.activeCropsCount)}
          subtitle={`${displayAcres} Acres • Exp ${formatINR(financials.totalLoggedExpenses)}`}
          icon={<Sparkles size={18} color={palette.warning} />}
          onPress={() => router.push("/(tabs)/crops")}
        />
      </View>

      {/* Quick Farm Tools Responsive Grid (3 cols on standard widths, 2 on compact, zero overlap) */}
      <View style={styles.toolsSection}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.text, fontFamily: font("bold") }]}>
            {language === "mr"
              ? "झटपट कृषी सेवा"
              : language === "hi"
              ? "त्वरित कृषि सेवाएं"
              : "Quick Farm Tools"}
          </Text>
          <TouchableOpacity onPress={() => router.replace("/(tabs)/hub")}>
            <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
              {language === "mr" ? "सर्व सेवा" : "View All"} →
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.shortcutGrid, { gap: toolGap }]}>
          {quickShortcuts.map((sc) => (
            <TouchableOpacity
              key={sc.route}
              activeOpacity={0.85}
              onPress={() => router.push(sc.route as any)}
              style={[
                styles.shortcutItem,
                {
                  width: toolCardWidth,
                  backgroundColor: palette.surface,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View style={[styles.shortcutIcon, { backgroundColor: palette.surfaceElevated }]}>
                {sc.icon}
              </View>
              <Text
                style={[styles.shortcutLabel, { color: palette.text, fontFamily: font("semiBold") }]}
                numberOfLines={2}
              >
                {sc.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, gap: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  greetingSmall: { fontSize: 12 },
  farmerName: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  locText: { fontSize: 12, flexShrink: 1 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  pillIconBtn: {
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notifDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: "absolute",
    top: 7,
    right: 7,
  },
  notifBadgeCount: {
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    position: "absolute",
    top: -4,
    right: -4,
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  actionMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  metaChipText: {
    color: "#E8EDDF",
    fontSize: 10.5,
    fontWeight: "600",
  },
  actionNoticeText: {
    color: "#FDE68A",
    fontSize: 11,
    fontWeight: "600",
  },
  fbChipDone: { backgroundColor: "rgba(16, 185, 129, 0.55)" },
  actionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  actionBadgeRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  actionBadgeLabel: { color: "#E8EDDF", fontSize: 11, letterSpacing: 0.5, flexShrink: 1 },
  speakPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionMsg: { color: "#FFFFFF", fontSize: 15, lineHeight: 22 },
  actionReason: { color: "#E8EDDF", fontSize: 12, lineHeight: 18, opacity: 0.92 },
  actionFeedbackRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  fbChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  fbChipActive: { backgroundColor: "rgba(255,255,255,0.32)" },
  fbText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  weatherTop: { flexDirection: "row", alignItems: "center" },
  sectionEyebrow: { fontSize: 10, letterSpacing: 0.5 },
  weatherTemp: { fontSize: 24, marginTop: 2 },
  weatherStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  wStat: { flexDirection: "row", alignItems: "center", gap: 5 },
  wStatText: { fontSize: 12 },
  utilRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  utilTitle: { fontSize: 15 },
  utilSub: { fontSize: 12 },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
  },
  toolsSection: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 16 },
  shortcutGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
  },
  shortcutItem: {
    minHeight: 94,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  shortcutIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: {
    fontSize: 11.5,
    lineHeight: 15,
    textAlign: "center",
  },
});
