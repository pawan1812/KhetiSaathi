import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Image,
  RefreshControl,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import {
  Trash2,
  Plus,
  Edit3,
  Search,
  X,
  Camera,
  CheckCircle2,
  AlertCircle,
  Filter,
} from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { StatusPill } from "../src/components/ui/StatusPill";
import { EmptyState } from "../src/components/ui/EmptyState";
import {
  fetchUserExpenses,
  fetchUserCrops,
  addUserExpenseApi,
  updateUserExpenseApi,
  deleteUserExpenseApi,
  type ExpenseRecord,
} from "../src/services/dataSyncService";
import { formatINR } from "../src/utils/formatCurrency";
import { formatIndianDate, isValidISODateString, toISODateOnly } from "../src/utils/dateUtils";
import { calculateDashboardFinancials } from "../src/utils/farmMetrics";

export const EXPENSE_CATEGORIES = [
  "Seeds",
  "Fertilizers",
  "Pesticides",
  "Labour",
  "Irrigation",
  "Machinery",
  "Fuel",
  "Transportation",
  "Land preparation",
  "Equipment rental",
  "Storage",
  "Other",
] as const;

const PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "KCC Card", "Credit"] as const;
const QUANTITY_UNITS = ["kg", "bags", "liters", "hours", "days", "units"] as const;
type SortKey = "newest" | "oldest" | "amount_high" | "amount_low";

export default function ExpensesRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);
  const uid = user?.uid || "user-001";

  // Queries
  const { data: expData, isFetching, refetch } = useQuery({
    queryKey: ["expenses", uid],
    queryFn: () => fetchUserExpenses(uid),
  });
  const { data: cropsData } = useQuery({
    queryKey: ["user-crops", uid],
    queryFn: () => fetchUserCrops(uid),
  });

  const expenses = expData?.expenses || [];
  const crops = cropsData?.crops || [];

  // Analytics computed strictly from actual DB records
  const financials = useMemo(
    () => calculateDashboardFinancials(crops, expenses, [], user),
    [crops, expenses, user]
  );

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterCrop, setFilterCrop] = useState("All");
  const [filterMonth, setFilterMonth] = useState<"all" | "this_month" | "last_30">("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  // Feedback banner
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal state (Add or Edit)
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Fertilizers");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toISODateOnly(new Date()) || "2026-11-29");
  const [relatedCropId, setRelatedCropId] = useState<string>("general");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState<string>("bags");
  const [vendor, setVendor] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI");
  const [description, setDescription] = useState("");
  const [receiptUri, setReceiptUri] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const openAddModal = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Fertilizers");
    setAmount("");
    setDate(toISODateOnly(new Date()) || "2026-11-29");
    setRelatedCropId("general");
    setQuantity("");
    setUnit("bags");
    setVendor("");
    setPaymentMethod("UPI");
    setDescription("");
    setReceiptUri(undefined);
    setFormError("");
    setModalVisible(true);
  };

  const openEditModal = (ex: ExpenseRecord) => {
    setEditingId(ex.id);
    setTitle(ex.title || ex.category || "");
    setCategory(ex.category || "Other");
    setAmount(String(ex.amount || ""));
    setDate(toISODateOnly(ex.date) || ex.date || "");
    setRelatedCropId(ex.cropId || "general");
    setQuantity(ex.quantity ? String(ex.quantity) : "");
    setUnit(ex.unit || "units");
    setVendor(ex.vendor || "");
    setPaymentMethod(ex.paymentMethod || "Cash");
    setDescription(ex.description || ex.notes || "");
    setReceiptUri(ex.receiptUri);
    setFormError("");
    setModalVisible(true);
  };

  const pickReceipt = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      setFormError("Gallery permission denied. Unable to attach receipt photo.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.4,
      allowsEditing: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setReceiptUri(res.assets[0].uri);
    }
  };

  const invalidateAllFinancials = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["expenses", uid] }),
      queryClient.invalidateQueries({ queryKey: ["user-crops", uid] }),
      queryClient.invalidateQueries({ queryKey: ["farm-action", uid] }),
    ]);
  };

  const handleSave = async () => {
    if (saving) return;
    setFormError("");

    const numAmt = Number(amount);
    if (!title.trim()) {
      setFormError("Expense title is required.");
      return;
    }
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      setFormError("Enter a valid positive amount in ₹.");
      return;
    }
    if (!isValidISODateString(date)) {
      setFormError("Enter a valid date in YYYY-MM-DD format (e.g. 2026-11-29).");
      return;
    }

    const matchedCrop = crops.find((c) => c.id === relatedCropId);
    const payload = {
      title: title.trim(),
      category,
      amount: Math.round(numAmt * 100) / 100,
      date: date.trim(),
      cropId: matchedCrop ? matchedCrop.id : "general",
      cropName: matchedCrop ? matchedCrop.cropName : "General Farm",
      quantity: quantity.trim() ? Number(quantity) : undefined,
      unit: quantity.trim() ? unit : undefined,
      vendor: vendor.trim() || undefined,
      paymentMethod,
      description: description.trim() || undefined,
      notes: description.trim() || title.trim(),
      receiptUri,
      clientRequestId: editingId ? undefined : `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };

    setSaving(true);
    const res = editingId
      ? await updateUserExpenseApi(uid, editingId, payload)
      : await addUserExpenseApi(uid, payload);
    setSaving(false);

    if (!res.ok || !res.data?.success) {
      setFormError(res.error || res.data?.error || "Database rejected save. Please check connection.");
      return;
    }

    // Close and show confirmation ONLY after backend/Firebase or offline queue saves
    const isPending = Boolean(res.data?.pendingSync);
    setModalVisible(false);
    setBanner({
      type: isPending ? "error" : "success",
      text: isPending
        ? "Saved locally (Pending Server Sync — backend unavailable; will auto-sync)."
        : editingId
        ? "Expense updated in database."
        : "Expense recorded in Firebase ledger.",
    });
    await invalidateAllFinancials();
  };

  const confirmDelete = (ex: ExpenseRecord) => {
    Alert.alert(
      "Delete Expense?",
      `Remove "${ex.title || ex.category}" (${formatINR(ex.amount)}) from your ledger?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const res = await deleteUserExpenseApi(uid, ex.id);
            if (!res.ok || !res.data?.success) {
              setBanner({ type: "error", text: res.error || "Failed deleting expense record." });
              return;
            }
            setBanner({ type: "success", text: "Expense deleted from ledger." });
            await invalidateAllFinancials();
          },
        },
      ]
    );
  };

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const q = search.trim().toLowerCase();

    const list = expenses.filter((ex) => {
      if (filterCategory !== "All" && ex.category.toLowerCase() !== filterCategory.toLowerCase()) {
        return false;
      }
      if (filterCrop !== "All" && ex.cropId !== filterCrop) {
        return false;
      }
      if (filterMonth === "this_month" && !String(ex.date || "").startsWith(curMonth)) {
        return false;
      }
      if (filterMonth === "last_30") {
        const dt = new Date(ex.date);
        if (!Number.isNaN(dt.getTime())) {
          const daysAgo = (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
          if (daysAgo > 30) return false;
        }
      }
      if (q) {
        const hay = `${ex.title || ""} ${ex.category} ${ex.cropName || ""} ${ex.vendor || ""} ${ex.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") return (a.date || "").localeCompare(b.date || "");
      if (sortBy === "amount_high") return (b.amount || 0) - (a.amount || 0);
      if (sortBy === "amount_low") return (a.amount || 0) - (b.amount || 0);
      return (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || "");
    });
  }, [expenses, filterCategory, filterCrop, filterMonth, search, sortBy]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "शेती खर्च वही" : "Farm Expense Ledger"}
        subtitle={`Total: ${formatINR(financials.totalLoggedExpenses)}`}
        onBack={() => router.back()}
        rightAction={
          <TouchableOpacity
            onPress={openAddModal}
            accessibilityLabel="Add Expense"
            style={[styles.addHdrBtn, { backgroundColor: palette.primary }]}
          >
            <Plus size={18} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 32 + Math.max(insets.bottom, 12) }]}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />
        }
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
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
              <CheckCircle2 size={16} color={palette.success} />
            ) : (
              <AlertCircle size={16} color={palette.error} />
            )}
            <Text style={{ flex: 1, fontSize: 12.5, color: palette.text }}>{banner.text}</Text>
            <TouchableOpacity onPress={() => setBanner(null)}>
              <X size={15} color={palette.textMuted} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Summary Dashboard Cards */}
        <View style={styles.summaryRow}>
          <PremiumCard variant="olive" padding={14} style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: "#E8EDDF", fontSize: 11 }}>Total Expenses</Text>
            <Text
              style={{ color: "#FFFFFF", fontSize: 20, fontFamily: font("extraBold") }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatINR(financials.totalLoggedExpenses)}
            </Text>
            <Text style={{ color: "#E8EDDF", fontSize: 10.5 }}>
              {expenses.length} logged transactions
            </Text>
          </PremiumCard>

          <PremiumCard padding={14} style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: palette.textSecondary, fontSize: 11 }}>This Month</Text>
            <Text
              style={{ color: palette.primary, fontSize: 20, fontFamily: font("extraBold") }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatINR(financials.monthlyExpenses)}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 10.5 }}>
              Current calendar month
            </Text>
          </PremiumCard>
        </View>

        {/* Category-wise & Crop-wise Analytics */}
        {financials.categoryTotals.length > 0 ? (
          <PremiumCard padding={14} style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, color: palette.text, fontFamily: font("bold") }}>
              Category & Crop Breakdown
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {financials.categoryTotals.map((ct) => (
                <View key={ct.category} style={[styles.statPill, { backgroundColor: palette.surfaceMuted }]}>
                  <Text style={{ fontSize: 11, color: palette.textSecondary }}>{ct.category}</Text>
                  <Text style={{ fontSize: 12.5, color: palette.text, fontFamily: font("bold") }}>
                    {formatINR(ct.amount)}
                  </Text>
                </View>
              ))}
            </ScrollView>
            {financials.cropWiseTotals.length > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 }}>
                {financials.cropWiseTotals.map((cw) => (
                  <StatusPill
                    key={cw.cropKey}
                    label={`${cw.cropName.split(" ")[0]}: ${formatINR(cw.amount)}`}
                    tone="olive"
                  />
                ))}
              </View>
            ) : null}
          </PremiumCard>
        ) : null}

        <PrimaryButton
          title={language === "mr" ? "+ नवीन खर्च नोंदवा" : "Add New Expense"}
          onPress={openAddModal}
          icon={<Plus size={16} color="#FFFFFF" />}
          fullWidth
        />

        {/* Search, Filter & Sort */}
        <PremiumCard padding={12} style={{ gap: 10 }}>
          <View style={[styles.searchBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
            <Search size={16} color={palette.textMuted} />
            <TextInput
              style={{ flex: 1, fontSize: 13, color: palette.text }}
              placeholder="Search title, vendor, crop or notes..."
              placeholderTextColor={palette.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {["All", ...EXPENSE_CATEGORIES].map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setFilterCategory(c)}
                style={[
                  styles.filterChip,
                  { backgroundColor: filterCategory === c ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 11, color: filterCategory === c ? "#FFFFFF" : palette.text }}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(
              [
                { id: "all", label: "All Dates" },
                { id: "this_month", label: "This Month" },
                { id: "last_30", label: "Last 30 Days" },
              ] as const
            ).map((df) => (
              <TouchableOpacity
                key={df.id}
                onPress={() => setFilterMonth(df.id)}
                style={[
                  styles.filterChip,
                  { backgroundColor: filterMonth === df.id ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 11, color: filterMonth === df.id ? "#FFFFFF" : palette.text }}>
                  {df.label}
                </Text>
              </TouchableOpacity>
            ))}

            {crops.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  const idx = filterCrop === "All" ? 0 : crops.findIndex((c) => c.id === filterCrop) + 1;
                  setFilterCrop(idx >= crops.length ? "All" : crops[idx].id);
                }}
                style={[
                  styles.filterChip,
                  { backgroundColor: filterCrop !== "All" ? palette.primary : palette.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 11, color: filterCrop !== "All" ? "#FFFFFF" : palette.text }}>
                  Crop:{" "}
                  {filterCrop === "All"
                    ? "All"
                    : crops.find((c) => c.id === filterCrop)?.cropName.split(" ")[0] || "Selected"}
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={() => {
                const order: SortKey[] = ["newest", "oldest", "amount_high", "amount_low"];
                setSortBy(order[(order.indexOf(sortBy) + 1) % order.length]);
              }}
              style={[styles.filterChip, { backgroundColor: palette.surfaceElevated, flexDirection: "row", gap: 4, alignItems: "center" }]}
            >
              <Filter size={11} color={palette.primary} />
              <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                Sort: {sortBy.replace("_", " ")}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </PremiumCard>

        {/* Expense History List */}
        {filteredExpenses.length === 0 ? (
          <EmptyState
            title="No Expenses Found"
            description="Add real seed, fertilizer, labor, irrigation, or machinery expenses to track farm profitability."
            actionLabel="Add Expense"
            onAction={openAddModal}
          />
        ) : (
          filteredExpenses.map((ex) => (
            <PremiumCard key={ex.id} padding={14} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 14.5, color: palette.text, fontFamily: font("bold") }}>
                    {ex.title || ex.category}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                    <StatusPill label={ex.category} tone="olive" />
                    {ex.cropName ? <StatusPill label={ex.cropName.split(" ")[0]} tone="info" /> : null}
                    {ex.paymentMethod ? <StatusPill label={ex.paymentMethod} tone="neutral" /> : null}
                  </View>
                </View>
                <Text style={{ fontSize: 16, color: palette.primary, fontFamily: font("extraBold") }}>
                  {formatINR(ex.amount)}
                </Text>
              </View>

              <Text style={{ fontSize: 11.5, color: palette.textSecondary }}>
                {formatIndianDate(ex.date, ex.date)}
                {ex.quantity ? ` • Qty: ${ex.quantity} ${ex.unit || ""}` : ""}
                {ex.vendor ? ` • ${ex.vendor}` : ""}
              </Text>

              {ex.description || ex.notes ? (
                <Text style={{ fontSize: 12, color: palette.textMuted }}>{ex.description || ex.notes}</Text>
              ) : null}

              {ex.receiptUri ? (
                <Image
                  source={{ uri: ex.receiptUri }}
                  style={{ width: "100%", height: 110, borderRadius: 10 }}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.itemActions}>
                <TouchableOpacity onPress={() => openEditModal(ex)} style={[styles.actBtn, { backgroundColor: palette.surfaceElevated }]}>
                  <Edit3 size={14} color={palette.primary} />
                  <Text style={{ fontSize: 11.5, color: palette.primary, fontFamily: font("bold") }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => confirmDelete(ex)} style={[styles.actBtn, { backgroundColor: palette.errorBg }]}>
                  <Trash2 size={14} color={palette.error} />
                  <Text style={{ fontSize: 11.5, color: palette.error, fontFamily: font("bold") }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </PremiumCard>
          ))
        )}
      </ScrollView>

      {/* Add / Edit Expense Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalBg}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <PremiumCard padding={18} style={{ width: "94%", maxHeight: "88%" }}>
            <View style={styles.modalHeader}>
              <Text style={{ fontSize: 16, color: palette.text, fontFamily: font("extraBold") }}>
                {editingId ? "Edit Expense" : "Add Farm Expense"}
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

              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Expense Title * (e.g. DAP 5 Bags for Cotton)"
                placeholderTextColor={palette.textMuted}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.fieldLabel(palette.textSecondary)}>Category *</Text>
              <View style={styles.catsWrap}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.catChip, { backgroundColor: category === c ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: category === c ? "#FFFFFF" : palette.text }}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Amount (₹) *"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="numeric"
                  value={amount}
                  onChangeText={setAmount}
                />
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Date (YYYY-MM-DD) *"
                  placeholderTextColor={palette.textMuted}
                  value={date}
                  onChangeText={setDate}
                />
              </View>

              <Text style={styles.fieldLabel(palette.textSecondary)}>Related Crop</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                <TouchableOpacity
                  onPress={() => setRelatedCropId("general")}
                  style={[styles.catChip, { backgroundColor: relatedCropId === "general" ? palette.primary : palette.surfaceMuted }]}
                >
                  <Text style={{ fontSize: 11, color: relatedCropId === "general" ? "#FFFFFF" : palette.text }}>General Farm</Text>
                </TouchableOpacity>
                {crops.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setRelatedCropId(c.id)}
                    style={[styles.catChip, { backgroundColor: relatedCropId === c.id ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: relatedCropId === c.id ? "#FFFFFF" : palette.text }}>
                      {c.cropName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                  placeholder="Quantity"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={setQuantity}
                />
                <View style={{ flex: 1.3, flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                  {QUANTITY_UNITS.map((u) => (
                    <TouchableOpacity
                      key={u}
                      onPress={() => setUnit(u)}
                      style={[styles.catChip, { backgroundColor: unit === u ? palette.primary : palette.surfaceMuted }]}
                    >
                      <Text style={{ fontSize: 10.5, color: unit === u ? "#FFFFFF" : palette.text }}>{u}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Vendor / Krishi Kendra Name"
                placeholderTextColor={palette.textMuted}
                value={vendor}
                onChangeText={setVendor}
              />

              <Text style={styles.fieldLabel(palette.textSecondary)}>Payment Method</Text>
              <View style={styles.catsWrap}>
                {PAYMENT_METHODS.map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    onPress={() => setPaymentMethod(pm)}
                    style={[styles.catChip, { backgroundColor: paymentMethod === pm ? palette.primary : palette.surfaceMuted }]}
                  >
                    <Text style={{ fontSize: 11, color: paymentMethod === pm ? "#FFFFFF" : palette.text }}>{pm}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.input, { minHeight: 58, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                placeholder="Description / Remarks"
                placeholderTextColor={palette.textMuted}
                multiline
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                onPress={pickReceipt}
                style={[styles.receiptBtn, { borderColor: palette.border, backgroundColor: palette.surfaceElevated }]}
              >
                <Camera size={16} color={palette.primary} />
                <Text style={{ fontSize: 12, color: palette.primary, fontFamily: font("bold") }}>
                  {receiptUri ? "Change Receipt Image" : "Attach Optional Receipt Photo"}
                </Text>
              </TouchableOpacity>
              {receiptUri ? (
                <View style={{ position: "relative" }}>
                  <Image source={{ uri: receiptUri }} style={{ width: "100%", height: 90, borderRadius: 10 }} />
                  <TouchableOpacity
                    onPress={() => setReceiptUri(undefined)}
                    style={{ position: "absolute", top: 6, right: 6, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 12, padding: 4 }}
                  >
                    <X size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : null}

              <PrimaryButton
                title={editingId ? "Update Expense" : "Save Expense"}
                onPress={handleSave}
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

const styles = {
  ...StyleSheet.create({
    container: { flex: 1 },
    scroll: { padding: 16, gap: 12 },
    addHdrBtn: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
    banner: { flexDirection: "row", alignItems: "center", padding: 11, borderRadius: 12, borderWidth: 1, gap: 8 },
    summaryRow: { flexDirection: "row", gap: 10 },
    statPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, gap: 2 },
    searchBox: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, height: 40, gap: 8 },
    filterChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
    itemActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end", paddingTop: 4 },
    actBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    catsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
    input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 9, fontSize: 13 },
    receiptBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  }),
  fieldLabel: (color: string) => ({ fontSize: 11.5, color, fontWeight: "700" as const }),
};
