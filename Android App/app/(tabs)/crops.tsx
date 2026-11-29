import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  StyleSheet,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart } from "react-native-gifted-charts";
import {
  Plus,
  Sprout,
  TrendingUp,
  BookOpen,
  X,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Archive,
} from "lucide-react-native";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";
import { PremiumCard } from "../../src/components/ui/PremiumCard";
import { PrimaryButton } from "../../src/components/ui/PrimaryButton";
import { StatusPill } from "../../src/components/ui/StatusPill";
import { EmptyState } from "../../src/components/ui/EmptyState";
import {
  fetchUserCrops,
  fetchUserExpenses,
  addUserCrop,
  updateUserCropApi,
  deleteUserCropApi,
  type UserCropRecord,
} from "../../src/services/dataSyncService";
import { apiFetch } from "../../src/services/apiClient";
import { formatINR } from "../../src/utils/formatCurrency";
import {
  computeCropStage,
  computeDaysAfterSowing,
  computeHarvestCountdown,
  formatIndianDate,
  isValidISODateString,
  toISODateOnly,
} from "../../src/utils/dateUtils";

const CROP_PRESETS = [
  "Cotton (कापूस)",
  "Soybean (सोयाबीन)",
  "Onion (कांदा)",
  "Wheat (गहू)",
  "Sugarcane (ऊस)",
  "Rice (तांदूळ)",
];
const SEASONS = ["Kharif", "Rabi", "Summer", "Adsali", "Annual"] as const;
const IRRIGATION_TYPES = ["Drip", "Sprinkler", "Canal", "Borewell", "Rainfed"] as const;

export default function CropsTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const uid = user?.uid || "user-001";

  const [showArchived, setShowArchived] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add / Edit modal fields
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCropId, setEditingCropId] = useState<string | null>(null);
  const [cropName, setCropName] = useState("Cotton (कापूस)");
  const [variety, setVariety] = useState("Bt Cotton BG-II");
  const [plotName, setPlotName] = useState("");
  const [gatNumber, setGatNumber] = useState("");
  const [area, setArea] = useState("4");
  const [areaUnit, setAreaUnit] = useState<"acre" | "hectare" | "guntha">("acre");
  const [sowingDate, setSowingDate] = useState(toISODateOnly(new Date()) || "2026-11-29");
  const [plantingDate, setPlantingDate] = useState("");
  const [expectedHarvestDate, setExpectedHarvestDate] = useState("");
  const [actualHarvestDate, setActualHarvestDate] = useState("");
  const [irrigationType, setIrrigationType] = useState("Drip");
  const [soilType, setSoilType] = useState("Black Cotton");
  const [location, setLocation] = useState(user?.district || "");
  const [season, setSeason] = useState("Kharif");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"active" | "harvested" | "archived">("active");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [prediction, setPrediction] = useState<any>(null);
  const [predicting, setPredicting] = useState(false);

  const { data: cropsData, isFetching, refetch } = useQuery({
    queryKey: ["user-crops", uid],
    queryFn: () => fetchUserCrops(uid),
  });

  const { data: expData, refetch: refetchExp } = useQuery({
    queryKey: ["expenses", uid],
    queryFn: () => fetchUserExpenses(uid),
  });

  const allCrops = cropsData?.crops || [];
  const expenses = expData?.expenses || [];

  const visibleCrops = useMemo(
    () => allCrops.filter((c) => (showArchived ? true : c.status !== "archived")),
    [allCrops, showArchived]
  );

  const totalActiveAcres = useMemo(() => {
    return allCrops
      .filter((c) => c.status !== "archived")
      .reduce((sum, c) => {
        const a = Number(c.area) || 0;
        return sum + (c.areaUnit === "hectare" ? a * 2.471 : c.areaUnit === "guntha" ? a / 40 : a);
      }, 0);
  }, [allCrops]);

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["user-crops", uid] }),
      queryClient.invalidateQueries({ queryKey: ["expenses", uid] }),
      queryClient.invalidateQueries({ queryKey: ["farm-action", uid] }),
    ]);
  };

  const openAddModal = () => {
    setEditingCropId(null);
    setCropName("Cotton (कापूस)");
    setVariety("Bt Cotton BG-II");
    setPlotName("");
    setGatNumber("");
    setArea("4");
    setAreaUnit("acre");
    setSowingDate(toISODateOnly(new Date()) || "2026-11-29");
    setPlantingDate("");
    setExpectedHarvestDate("");
    setActualHarvestDate("");
    setIrrigationType("Drip");
    setSoilType("Black Cotton");
    setLocation(user?.district || "");
    setSeason("Kharif");
    setNotes("");
    setStatus("active");
    setFormError("");
    setModalVisible(true);
  };

  const openEditModal = (c: UserCropRecord) => {
    setEditingCropId(c.id);
    setCropName(c.cropName);
    setVariety(c.variety || "");
    setPlotName(c.plotName || "");
    setGatNumber(c.gatNumber || "");
    setArea(String(c.area || 1));
    setAreaUnit(c.areaUnit || "acre");
    setSowingDate(toISODateOnly(c.sowingDate) || c.sowingDate || "");
    setPlantingDate(c.plantingDate ? toISODateOnly(c.plantingDate) || c.plantingDate : "");
    setExpectedHarvestDate(c.expectedHarvestDate ? toISODateOnly(c.expectedHarvestDate) || c.expectedHarvestDate : "");
    setActualHarvestDate(c.actualHarvestDate ? toISODateOnly(c.actualHarvestDate) || c.actualHarvestDate : "");
    setIrrigationType(c.irrigationType || "Drip");
    setSoilType(c.soilType || "Black Cotton");
    setLocation(c.location || user?.district || "");
    setSeason(c.season || "Kharif");
    setNotes(c.notes || "");
    setStatus(c.status || "active");
    setFormError("");
    setModalVisible(true);
  };

  const handleSaveCrop = async () => {
    if (saving) return;
    setFormError("");

    const numArea = Number(area);
    if (!cropName.trim()) {
      setFormError("Crop name is required.");
      return;
    }
    if (!Number.isFinite(numArea) || numArea <= 0) {
      setFormError("Enter valid positive land acreage.");
      return;
    }
    if (!isValidISODateString(sowingDate)) {
      setFormError("Sowing date must be YYYY-MM-DD (e.g. 2026-11-29).");
      return;
    }
    if (plantingDate.trim() && !isValidISODateString(plantingDate)) {
      setFormError("Planting date must be YYYY-MM-DD or left blank.");
      return;
    }
    if (expectedHarvestDate.trim() && !isValidISODateString(expectedHarvestDate)) {
      setFormError("Expected harvest date must be YYYY-MM-DD or left blank.");
      return;
    }
    if (actualHarvestDate.trim() && !isValidISODateString(actualHarvestDate)) {
      setFormError("Actual harvest date must be YYYY-MM-DD or left blank.");
      return;
    }

    const cleanId = cropName.toLowerCase().split(/[\s(]+/)[0].replace(/[^a-z]/g, "") || "crop";
    const payload = {
      cropId: cleanId,
      cropName: cropName.trim(),
      variety: variety.trim() || "Standard Hybrid",
      sowingDate: sowingDate.trim(),
      plantingDate: plantingDate.trim() || undefined,
      expectedHarvestDate: expectedHarvestDate.trim() || undefined,
      actualHarvestDate: actualHarvestDate.trim() || undefined,
      plotName: plotName.trim() || "Main Plot",
      gatNumber: gatNumber.trim() || "Gat-1",
      area: numArea,
      areaUnit,
      irrigationType,
      soilType: soilType.trim() || undefined,
      location: location.trim() || undefined,
      season,
      status,
      notes: notes.trim() || undefined,
      clientRequestId: editingCropId ? undefined : `crop_req_${Date.now()}`,
    };

    setSaving(true);
    const res = editingCropId
      ? await updateUserCropApi(uid, editingCropId, payload)
      : await addUserCrop(uid, payload);
    setSaving(false);

    if (!res.ok || !res.data?.success) {
      setFormError(res.error || res.data?.error || "Failed saving crop to database.");
      return;
    }

    setModalVisible(false);
    const isPending = Boolean(res.data?.pendingSync);
    setBanner({
      type: isPending ? "error" : "success",
      text: isPending
        ? "Saved locally (Pending Server Sync — server returned HTTP 500/offline; will sync once backend recovers)."
        : editingCropId
        ? "Crop record updated."
        : "Crop saved & synced across dashboard.",
    });
    await invalidateRelated();
  };

  const handleArchiveOrDelete = (c: UserCropRecord) => {
    Alert.alert(
      `Manage "${c.cropName}"`,
      "Historical expenses linked to this crop will remain preserved in your Expense Ledger.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: c.status === "archived" ? "Restore Active" : "Archive Crop",
          onPress: async () => {
            const res = await updateUserCropApi(uid, c.id, {
              status: c.status === "archived" ? "active" : "archived",
            });
            if (res.ok && res.data?.success) {
              setBanner({ type: "success", text: "Crop status updated. Expenses preserved." });
              await invalidateRelated();
            } else {
              setBanner({ type: "error", text: res.error || "Status update failed." });
            }
          },
        },
        {
          text: "Delete Permanently",
          style: "destructive",
          onPress: async () => {
            const res = await deleteUserCropApi(uid, c.id);
            if (res.ok && res.data?.success) {
              setBanner({ type: "success", text: "Crop removed. Linked expense history preserved." });
              await invalidateRelated();
            } else {
              setBanner({ type: "error", text: res.error || "Delete failed." });
            }
          },
        },
      ]
    );
  };

  const handleRunPrediction = async (cropTitle: string, acresCount: number) => {
    setPredicting(true);
    const res = await apiFetch<any>("/api/ai/predict", {
      method: "POST",
      body: JSON.stringify({
        crop: cropTitle.split(" ")[0],
        land: acresCount,
        location: user?.district || "Maharashtra",
        soil: "Black Cotton",
        season: "Kharif",
      }),
    });
    setPredicting(false);
    if (res.ok && res.data) {
      setPrediction(res.data.prediction || res.data);
    }
  };

  const getCropExpenseTotal = (crop: UserCropRecord) => {
    const key = (crop.cropId || crop.cropName).toLowerCase().split(/[\s(]+/)[0];
    return expenses
      .filter(
        (e) =>
          e.cropId === crop.id ||
          (e.cropId && e.cropId.toLowerCase() === key) ||
          (e.cropName && e.cropName.toLowerCase().includes(key))
      )
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  };

  const topPad =
    Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12) + 4;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: topPad,
            paddingBottom: 28 + Math.max(insets.bottom, 8),
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={() => {
              refetch();
              refetchExp();
            }}
            tintColor={palette.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
              {language === "mr" ? "माझी पिके व प्लॉट्स" : language === "hi" ? "मेरी फसलें व खेत" : "My Crops & Plots"}
            </Text>
            <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
              {allCrops.filter((c) => c.status !== "archived").length} Crops • {totalActiveAcres.toFixed(1)} Acres Active
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/crop-sop")}
            style={[styles.sopBtn, { backgroundColor: palette.surfaceElevated }]}
          >
            <BookOpen size={16} color={palette.primary} />
            <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>SOPs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openAddModal}
            accessibilityLabel="Add Crop"
            style={[styles.addBtn, { backgroundColor: palette.primary }]}
          >
            <Plus size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {banner ? (
          <View
            style={[
              styles.banner,
              {
                backgroundColor: banner.type === "success" ? palette.successBg : palette.errorBg,
                borderColor: banner.type === "success" ? palette.success : palette.error,
              },
            ]}
          >
            {banner.type === "success" ? (
              <CheckCircle2 size={15} color={palette.success} />
            ) : (
              <AlertCircle size={15} color={palette.error} />
            )}
            <Text style={{ flex: 1, fontSize: 12, color: palette.text }}>{banner.text}</Text>
            <TouchableOpacity onPress={() => setBanner(null)}>
              <X size={14} color={palette.textMuted} />
            </TouchableOpacity>
          </View>
        ) : null}

        {allCrops.some((c) => c.status === "archived") ? (
          <TouchableOpacity onPress={() => setShowArchived(!showArchived)}>
            <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
              {showArchived ? "Hide Archived Crops" : "Show Archived Crops"}
            </Text>
          </TouchableOpacity>
        ) : null}

        {visibleCrops.length === 0 ? (
          <EmptyState
            title={language === "mr" ? "कोणतेही पीक नोंदवलेले नाही" : "No Registered Crops Yet"}
            description="Add your active crops and sowing dates so the Farm Action Agent & profit ledger stay synchronized."
            actionLabel={language === "mr" ? "नवीन पीक जोडा" : "Add First Crop"}
            onAction={openAddModal}
          />
        ) : (
          <View style={{ gap: 12 }}>
            {visibleCrops.map((c) => {
              const das = computeDaysAfterSowing(c.sowingDate);
              const stage = computeCropStage(c.cropId, das);
              const countdown = computeHarvestCountdown(c.expectedHarvestDate);
              const cropExpenseTotal = getCropExpenseTotal(c);

              return (
                <PremiumCard key={c.id} padding={16} style={{ gap: 10 }}>
                  <View style={styles.cropTop}>
                    <View style={[styles.iconBox, { backgroundColor: palette.surfaceElevated }]}>
                      <Sprout size={20} color={palette.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cropTitle, { color: palette.text, fontFamily: font("bold") }]}>
                        {c.cropName}
                      </Text>
                      <Text style={[styles.cropMeta, { color: palette.textSecondary }]}>
                        {c.variety} • {c.area} {c.areaUnit} • {c.plotName} ({c.gatNumber})
                      </Text>
                    </View>
                    <StatusPill
                      label={c.status.toUpperCase()}
                      tone={c.status === "active" ? "success" : c.status === "harvested" ? "olive" : "neutral"}
                    />
                  </View>

                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <StatusPill label={das !== null ? `${stage} (${das} DAS)` : stage} tone="olive" />
                    {c.pendingSync ? <StatusPill label="Pending Sync" tone="warning" /> : null}
                    {c.season ? <StatusPill label={c.season} tone="info" /> : null}
                    {c.irrigationType ? <StatusPill label={c.irrigationType} tone="neutral" /> : null}
                    {countdown ? (
                      <StatusPill
                        label={
                          countdown.overdue
                            ? `Harvest window +${countdown.daysRemaining}d`
                            : `Harvest in ${countdown.daysRemaining}d`
                        }
                        tone={countdown.overdue ? "warning" : "info"}
                      />
                    ) : null}
                  </View>

                  {/* Verified Indian Formatted Dates */}
                  <View style={[styles.datesGrid, { backgroundColor: palette.surfaceMuted }]}>
                    <View style={{ width: "48%" }}>
                      <Text style={{ fontSize: 10.5, color: palette.textMuted }}>Sowing Date</Text>
                      <Text style={{ fontSize: 12, color: palette.text, fontFamily: font("bold") }}>
                        {formatIndianDate(c.sowingDate)}
                      </Text>
                    </View>
                    {c.plantingDate ? (
                      <View style={{ width: "48%" }}>
                        <Text style={{ fontSize: 10.5, color: palette.textMuted }}>Planting Date</Text>
                        <Text style={{ fontSize: 12, color: palette.text, fontFamily: font("bold") }}>
                          {formatIndianDate(c.plantingDate)}
                        </Text>
                      </View>
                    ) : null}
                    {c.expectedHarvestDate ? (
                      <View style={{ width: "48%" }}>
                        <Text style={{ fontSize: 10.5, color: palette.textMuted }}>Expected Harvest</Text>
                        <Text style={{ fontSize: 12, color: palette.text, fontFamily: font("bold") }}>
                          {formatIndianDate(c.expectedHarvestDate)}
                        </Text>
                      </View>
                    ) : null}
                    {c.actualHarvestDate ? (
                      <View style={{ width: "48%" }}>
                        <Text style={{ fontSize: 10.5, color: palette.textMuted }}>Actual Harvest</Text>
                        <Text style={{ fontSize: 12, color: palette.success, fontFamily: font("bold") }}>
                          {formatIndianDate(c.actualHarvestDate)}
                        </Text>
                      </View>
                    ) : null}
                    <View style={{ width: "48%" }}>
                      <Text style={{ fontSize: 10.5, color: palette.textMuted }}>Logged Expenses</Text>
                      <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                        {formatINR(cropExpenseTotal)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cropFooter}>
                    <View style={{ flexDirection: "row", gap: 6 }}>
                      <TouchableOpacity
                        onPress={() => openEditModal(c)}
                        style={[styles.smallBtn, { backgroundColor: palette.surfaceElevated }]}
                      >
                        <Edit3 size={13} color={palette.primary} />
                        <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleArchiveOrDelete(c)}
                        style={[styles.smallBtn, { backgroundColor: palette.errorBg }]}
                      >
                        {c.status === "archived" ? (
                          <Trash2 size={13} color={palette.error} />
                        ) : (
                          <Archive size={13} color={palette.error} />
                        )}
                        <Text style={{ fontSize: 11, color: palette.error, fontFamily: font("bold") }}>Manage</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => handleRunPrediction(c.cropName, c.area)}
                      style={[styles.predictPill, { backgroundColor: palette.surfaceElevated }]}
                    >
                      <TrendingUp size={13} color={palette.primary} />
                      <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                        {predicting ? "..." : language === "mr" ? "नफा अंदाज" : "Forecast"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </PremiumCard>
              );
            })}
          </View>
        )}

        {/* Yield & Profit Forecast Chart */}
        {prediction ? (
          <PremiumCard padding={16} style={{ gap: 10 }}>
            <Text style={[styles.cropTitle, { color: palette.text, fontFamily: font("bold") }]}>
              {language === "mr" ? "उत्पादन व नफा अंदाज" : "Crop Revenue vs Cost Projection"}
            </Text>
            <BarChart
              data={[
                { label: "Cost", value: prediction.totalCost || 0, frontColor: palette.warning },
                { label: "Revenue", value: prediction.estimatedRevenue || 0, frontColor: palette.primary },
                { label: "Profit", value: Math.max(0, prediction.netProfit || 0), frontColor: palette.success },
              ]}
              barWidth={42}
              spacing={32}
              roundedTop
              hideRules
              height={130}
              xAxisLabelTextStyle={{ color: palette.textSecondary, fontSize: 11 }}
              yAxisTextStyle={{ color: palette.textMuted, fontSize: 10 }}
            />
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>
              Projected Yield: {prediction.totalYield ?? "-"} qtl • Net Profit: {formatINR(prediction.netProfit ?? 0)}
            </Text>
          </PremiumCard>
        ) : null}
      </ScrollView>

      {/* Add / Edit Crop Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalBg}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <PremiumCard padding={18} style={{ width: "94%", maxHeight: "90%" }}>
            <View style={styles.modalHeader}>
              <Text style={[styles.cropTitle, { color: palette.text, fontFamily: font("extraBold") }]}>
                {editingCropId ? "Edit Crop Record" : "Register New Crop"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={palette.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 10 }}>
              {formError ? (
                <View style={[styles.banner, { backgroundColor: palette.errorBg, borderColor: palette.error }]}>
                  <AlertCircle size={15} color={palette.error} />
                  <Text style={{ flex: 1, fontSize: 12, color: palette.error }}>{formError}</Text>
                </View>
              ) : null}

              <View style={styles.quickPresets}>
                {CROP_PRESETS.map((cn) => (
                  <TouchableOpacity
                    key={cn}
                    onPress={() => setCropName(cn)}
                    style={[styles.presetChip, { backgroundColor: cropName === cn ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: cropName === cn ? "#FFFFFF" : palette.text }}>{cn}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Crop Name *"
                placeholderTextColor={palette.textMuted}
                value={cropName}
                onChangeText={setCropName}
              />
              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Variety (e.g. Bt Cotton BG-II)"
                placeholderTextColor={palette.textMuted}
                value={variety}
                onChangeText={setVariety}
              />

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Area *"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="numeric"
                  value={area}
                  onChangeText={setArea}
                />
                {(["acre", "hectare", "guntha"] as const).map((u) => (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setAreaUnit(u)}
                    style={[styles.presetChip, { justifyContent: "center", backgroundColor: areaUnit === u ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: areaUnit === u ? "#FFFFFF" : palette.text }}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Sowing Date (YYYY-MM-DD) *"
                  placeholderTextColor={palette.textMuted}
                  value={sowingDate}
                  onChangeText={setSowingDate}
                />
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Expected Harvest (YYYY-MM-DD)"
                  placeholderTextColor={palette.textMuted}
                  value={expectedHarvestDate}
                  onChangeText={setExpectedHarvestDate}
                />
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Planting Date (Optional)"
                  placeholderTextColor={palette.textMuted}
                  value={plantingDate}
                  onChangeText={setPlantingDate}
                />
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Actual Harvest (Optional)"
                  placeholderTextColor={palette.textMuted}
                  value={actualHarvestDate}
                  onChangeText={setActualHarvestDate}
                />
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Plot Name"
                  placeholderTextColor={palette.textMuted}
                  value={plotName}
                  onChangeText={setPlotName}
                />
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Gat No."
                  placeholderTextColor={palette.textMuted}
                  value={gatNumber}
                  onChangeText={setGatNumber}
                />
              </View>

              <Text style={{ fontSize: 11, color: palette.textSecondary, fontFamily: font("bold") }}>Season & Irrigation</Text>
              <View style={styles.quickPresets}>
                {SEASONS.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setSeason(s)}
                    style={[styles.presetChip, { backgroundColor: season === s ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: season === s ? "#FFFFFF" : palette.text }}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.quickPresets}>
                {IRRIGATION_TYPES.map((ir) => (
                  <TouchableOpacity
                    key={ir}
                    onPress={() => setIrrigationType(ir)}
                    style={[styles.presetChip, { backgroundColor: irrigationType === ir ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: irrigationType === ir ? "#FFFFFF" : palette.text }}>{ir}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Soil Type"
                  placeholderTextColor={palette.textMuted}
                  value={soilType}
                  onChangeText={setSoilType}
                />
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Location / Village"
                  placeholderTextColor={palette.textMuted}
                  value={location}
                  onChangeText={setLocation}
                />
              </View>

              {editingCropId ? (
                <View style={styles.quickPresets}>
                  {(["active", "harvested", "archived"] as const).map((st) => (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setStatus(st)}
                      style={[styles.presetChip, { backgroundColor: status === st ? palette.primary : palette.surfaceMuted }]}
                    >
                      <Text style={{ fontSize: 11, color: status === st ? "#FFFFFF" : palette.text }}>{st.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Notes (e.g. Drip lines, target yield)"
                placeholderTextColor={palette.textMuted}
                value={notes}
                onChangeText={setNotes}
              />

              <PrimaryButton
                title={editingCropId ? "Update Crop Record" : "Save Crop Record"}
                onPress={handleSaveCrop}
                loading={saving}
                fullWidth
              />
            </ScrollView>
          </PremiumCard>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 22 },
  sub: { fontSize: 12, marginTop: 2 },
  sopBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, height: 38, borderRadius: 12 },
  addBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  banner: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 12, borderWidth: 1, gap: 8 },
  cropTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cropTitle: { fontSize: 15 },
  cropMeta: { fontSize: 12, marginTop: 2 },
  datesGrid: { flexDirection: "row", flexWrap: "wrap", padding: 10, borderRadius: 12, gap: 8 },
  cropFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.06)",
    paddingTop: 10,
  },
  smallBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  predictPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  quickPresets: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  presetChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
});
