import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bot,
  FileText,
  CloudSun,
  FlaskConical,
  Tractor,
  Warehouse,
  Activity,
  Landmark,
  BookOpen,
  PlayCircle,
  Newspaper,
  Receipt,
  MessageSquare,
  ShieldAlert,
  Bell,
  Settings,
  Award,
  ChevronRight,
} from "lucide-react-native";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";
import { PremiumCard } from "../../src/components/ui/PremiumCard";

export default function ServicesHubTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, font } = useTheme();
  const language = useAppStore((s) => s.language);

  const groups = [
    {
      heading: language === "mr" ? "AI व अचूक शेती" : "AI & Precision Agronomy",
      items: [
        { route: "/chat", title: language === "mr" ? "AI पीक डॉक्टर" : "AI Crop Doctor", sub: "Marathi, Hindi, English + Voice", icon: <Bot size={20} color={palette.primary} /> },
        { route: "/fertilizer", title: language === "mr" ? "अचूक खत कॅल्क्युलेटर" : "Fertilizer Calculator", sub: "Urea, DAP, MOP, SSP, Zinc, FYM", icon: <FlaskConical size={20} color={palette.primary} /> },
        { route: "/soil-health", title: language === "mr" ? "मृदा आरोग्य पत्रिका" : "Soil Health Card", sub: "pH, EC, OC, NPK, Zn, S, B, Fe", icon: <Activity size={20} color={palette.primary} /> },
        { route: "/weather", title: language === "mr" ? "हवामान रडार (७ दिवस)" : "Weather Intelligence", sub: "Hourly + 7-day Open-Meteo", icon: <CloudSun size={20} color={palette.primary} /> },
      ],
    },
    {
      heading: language === "mr" ? "योजना, कर्ज व वित्त" : "Schemes, Credit & Ledger",
      items: [
        { route: "/schemes", title: language === "mr" ? "सरकारी योजना (DBT)" : "Government Schemes", sub: "PM-KISAN, PMFBY, KUSUM, PoCRA", icon: <FileText size={20} color={palette.primary} /> },
        { route: "/loans", title: language === "mr" ? "किसान कर्ज केंद्र (KCC)" : "Farmer Loan Center", sub: "0% Dr. PDKV Rebate & EMI", icon: <Landmark size={20} color={palette.primary} /> },
        { route: "/expenses", title: language === "mr" ? "शेती खर्च वही" : "Expense Ledger", sub: "Track seeds, labor & inputs", icon: <Receipt size={20} color={palette.primary} /> },
        { route: "/health-score", title: language === "mr" ? "शेत आरोग्य स्कोर" : "Farm Health Score", sub: "Soil, water & resilience index", icon: <Award size={20} color={palette.primary} /> },
      ],
    },
    {
      heading: language === "mr" ? "पायाभूत सुविधा व ज्ञान" : "Infrastructure & Knowledge",
      items: [
        { route: "/warehouses", title: language === "mr" ? "गोदामे व शीतगृह" : "Warehouses & Storage", sub: "MSWC, WDRA, e-NWR 70% Loan", icon: <Warehouse size={20} color={palette.primary} /> },
        { route: "/chc", title: language === "mr" ? "अवजारे बँक (CHC)" : "Custom Hiring Centres", sub: "Tractor, Rotavator & OSM Map", icon: <Tractor size={20} color={palette.primary} /> },
        { route: "/crop-sop", title: language === "mr" ? "पीक टप्पे व कृषी SOPs" : "Crop Stages & SOPs", sub: "Stage-wise university guidance", icon: <BookOpen size={20} color={palette.primary} /> },
        { route: "/shetishala", title: language === "mr" ? "डिजिटल शेतीशाळा" : "Digital Shetishala Videos", sub: "Scientist video classes", icon: <PlayCircle size={20} color={palette.primary} /> },
        { route: "/magazines", title: language === "mr" ? "शेतकरी मासिके" : "Shetkari Magazines", sub: "Official PDF agri bulletins", icon: <Newspaper size={20} color={palette.primary} /> },
        { route: "/experts", title: language === "mr" ? "तज्ज्ञ प्रश्नोत्तरे (Q&A)" : "Experts Corner Q&A", sub: "Ask university scientists", icon: <MessageSquare size={20} color={palette.primary} /> },
      ],
    },
    {
      heading: language === "mr" ? "सूचना व सेटिंग्ज" : "Alerts, Profile & Compliance",
      items: [
        { route: "/notifications", title: language === "mr" ? "सूचना व आपत्ती इशारे" : "Alerts & Crisis Center", sub: "Weather, mandi & Hormuz crisis", icon: <Bell size={20} color={palette.warning} /> },
        { route: "/settings", title: language === "mr" ? "प्रोफाईल व सेटिंग्ज" : "Profile & Settings", sub: "Theme, language, sync, logout", icon: <Settings size={20} color={palette.primary} /> },
        { route: "/credits", title: language === "mr" ? "डेटा व परवाना माहिती" : "Data Sources & Credits", sub: "Open-source licenses & attribution", icon: <ShieldAlert size={20} color={palette.primary} /> },
      ],
    },
  ];

  const topPad = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12) + 4;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={[styles.scroll, { paddingTop: topPad, paddingBottom: 32 + Math.max(insets.bottom, 8) }]}
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      <View>
        <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
          {language === "mr" ? "सर्व कृषी सेवा केंद्र" : language === "hi" ? "सभी कृषि सेवाएं" : "All KhetiSaathi Services"}
        </Text>
        <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
          {language === "mr" ? "संपूर्ण कृषी डिजिटल साधने एकाच ठिकाणी" : "Complete agricultural platform suite"}
        </Text>
      </View>

      {groups.map((grp) => (
        <View key={grp.heading} style={{ gap: 8 }}>
          <Text style={[styles.groupHeading, { color: palette.textMuted, fontFamily: font("bold") }]}>
            {grp.heading}
          </Text>
          <PremiumCard padding={8} style={{ gap: 2 }}>
            {grp.items.map((item, idx) => (
              <TouchableOpacity
                key={item.route}
                activeOpacity={0.8}
                onPress={() => router.push(item.route as any)}
                style={[
                  styles.row,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: palette.borderSubtle },
                ]}
              >
                <View style={[styles.iconWrap, { backgroundColor: palette.surfaceElevated }]}>
                  {item.icon}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: palette.text, fontFamily: font("bold") }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.itemSub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
                    {item.sub}
                  </Text>
                </View>
                <ChevronRight size={18} color={palette.textMuted} />
              </TouchableOpacity>
            ))}
          </PremiumCard>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 32, gap: 16 },
  title: { fontSize: 22 },
  sub: { fontSize: 12, marginTop: 2 },
  groupHeading: { fontSize: 12, letterSpacing: 0.4, marginLeft: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { fontSize: 14 },
  itemSub: { fontSize: 11, marginTop: 1 },
});
