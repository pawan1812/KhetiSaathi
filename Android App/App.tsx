import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { Language, TRANSLATIONS } from "./src/constants/translations";
import HomeScreen from "./src/screens/HomeScreen";
import MandiScreen from "./src/screens/MandiScreen";
import ScannerScreen from "./src/screens/ScannerScreen";
import WeatherScreen from "./src/screens/WeatherScreen";
import CalculatorScreen from "./src/screens/CalculatorScreen";
import SchemesScreen from "./src/screens/SchemesScreen";
import ChatScreen from "./src/screens/ChatScreen";
import AuthScreen from "./src/screens/AuthScreen";
import WarehouseScreen from "./src/screens/WarehouseScreen";
import SoilHealthScreen from "./src/screens/SoilHealthScreen";
import CropSopScreen from "./src/screens/CropSopScreen";
import ShetishalaScreen from "./src/screens/ShetishalaScreen";
import MagazinesScreen from "./src/screens/MagazinesScreen";
import ChcScreen from "./src/screens/ChcScreen";
import LoansScreen from "./src/screens/LoansScreen";
import { getActiveFarmer, logoutFarmer, FarmerUser } from "./src/services/authService";

export type TabKey =
  | "home"
  | "mandi"
  | "scanner"
  | "schemes"
  | "weather"
  | "calculator"
  | "chat"
  | "warehouses"
  | "soilHealth"
  | "cropStages"
  | "shetishala"
  | "magazines"
  | "chc"
  | "loans";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [language, setLanguage] = useState<Language>("mr");
  const [currentFarmer, setCurrentFarmer] = useState<FarmerUser | null>(() => getActiveFarmer());

  const t = TRANSLATIONS[language];

  // If user is not logged in, show Auth / Login Screen
  if (!currentFarmer) {
    return (
      <SafeAreaView style={styles.safeContainer}>
        <ExpoStatusBar style="light" />
        <AuthScreen
          language={language}
          onLanguageChange={setLanguage}
          onLoginSuccess={(user) => setCurrentFarmer(user)}
        />
      </SafeAreaView>
    );
  }

  const renderActiveScreen = () => {
    switch (activeTab) {
      case "home":
        return (
          <HomeScreen
            language={language}
            onLanguageChange={setLanguage}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        );
      case "mandi":
        return <MandiScreen language={language} />;
      case "scanner":
        return <ScannerScreen language={language} />;
      case "schemes":
        return <SchemesScreen language={language} />;
      case "weather":
        return <WeatherScreen language={language} />;
      case "calculator":
        return (
          <View style={{ flex: 1 }}>
            <View style={styles.subScreenHeader}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => setActiveTab("home")}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={20} color="#ffffff" />
                <Text style={styles.backBtnText}>
                  {language === "mr" ? "मुख्यपृष्ठ" : language === "hi" ? "होम" : "Back"}
                </Text>
              </TouchableOpacity>
              <Text style={styles.subScreenTitle}>
                {language === "mr" ? "खत व नफा गणित" : language === "hi" ? "उर्वरक एवं मुनाफा" : "Farm Calculator"}
              </Text>
            </View>
            <CalculatorScreen language={language} />
          </View>
        );
      case "chat":
        return (
          <View style={{ flex: 1 }}>
            <View style={styles.subScreenHeader}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => setActiveTab("home")}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={20} color="#ffffff" />
                <Text style={styles.backBtnText}>
                  {language === "mr" ? "मुख्यपृष्ठ" : language === "hi" ? "होम" : "Back"}
                </Text>
              </TouchableOpacity>
              <Text style={styles.subScreenTitle}>
                {language === "mr" ? "आपला किसान AI डॉक्टर" : language === "hi" ? "किसान AI डॉक्टर" : "AI Crop Doctor"}
              </Text>
            </View>
            <ChatScreen language={language} />
          </View>
        );
      case "warehouses":
        return <WarehouseScreen language={language} onBack={() => setActiveTab("home")} />;
      case "soilHealth":
        return <SoilHealthScreen language={language} onBack={() => setActiveTab("home")} />;
      case "cropStages":
        return <CropSopScreen language={language} onBack={() => setActiveTab("home")} />;
      case "shetishala":
        return <ShetishalaScreen language={language} onBack={() => setActiveTab("home")} />;
      case "magazines":
        return <MagazinesScreen language={language} onBack={() => setActiveTab("home")} />;
      case "chc":
        return <ChcScreen language={language} onBack={() => setActiveTab("home")} />;
      case "loans":
        return <LoansScreen language={language} onBack={() => setActiveTab("home")} />;
      default:
        return (
          <HomeScreen
            language={language}
            onLanguageChange={setLanguage}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ExpoStatusBar style="light" />
      <View style={styles.container}>
        {/* Farmer Profile Status Header */}
        <View style={styles.farmerTopBar}>
          <View style={styles.farmerInfoWrap}>
            <Text style={styles.farmerAvatar}>{currentFarmer.avatar}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.farmerNameText} numberOfLines={1}>
                {currentFarmer.name}
              </Text>
              <Text style={styles.farmerSubText} numberOfLines={1}>
                📍 {currentFarmer.district} • {currentFarmer.acres} एकर ({currentFarmer.crops.join(", ")})
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              logoutFarmer();
              setCurrentFarmer(null);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={15} color="#fca5a5" />
            <Text style={styles.logoutText}>
              {language === "mr" ? "बदला" : language === "hi" ? "बदलें" : "Switch"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Screen Content */}
        <View style={styles.screenWrapper}>{renderActiveScreen()}</View>

        {/* Custom Bottom Tab Bar with Elevated Center Camera Button */}
        <View style={styles.tabBar}>
          {/* Home Tab */}
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab("home")}
            activeOpacity={0.8}
          >
            <Ionicons
              name={activeTab === "home" ? "home" : "home-outline"}
              size={22}
              color={activeTab === "home" ? "#22c55e" : "#94a3b8"}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "home" && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.tabs.home}
            </Text>
          </TouchableOpacity>

          {/* Mandi Rates Tab */}
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab("mandi")}
            activeOpacity={0.8}
          >
            <Ionicons
              name={activeTab === "mandi" ? "trending-up" : "trending-up-outline"}
              size={22}
              color={activeTab === "mandi" ? "#22c55e" : "#94a3b8"}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "mandi" && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.tabs.mandi}
            </Text>
          </TouchableOpacity>

          {/* Center Elevated AI Scanner Button */}
          <View style={styles.scannerCenterWrapper}>
            <TouchableOpacity
              style={[
                styles.scannerCenterButton,
                activeTab === "scanner" && styles.scannerCenterButtonActive,
              ]}
              onPress={() => setActiveTab("scanner")}
              activeOpacity={0.85}
            >
              <Ionicons name="camera" size={26} color="#ffffff" />
            </TouchableOpacity>
            <Text
              style={[
                styles.scannerCenterLabel,
                activeTab === "scanner" && styles.scannerCenterLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.tabs.scanner}
            </Text>
          </View>

          {/* Government Schemes Tab */}
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab("schemes")}
            activeOpacity={0.8}
          >
            <Ionicons
              name={activeTab === "schemes" ? "document-text" : "document-text-outline"}
              size={22}
              color={activeTab === "schemes" ? "#22c55e" : "#94a3b8"}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "schemes" && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {language === "mr" ? "योजना" : language === "hi" ? "योजनाएं" : "Schemes"}
            </Text>
          </TouchableOpacity>

          {/* Weather Tab */}
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab("weather")}
            activeOpacity={0.8}
          >
            <Ionicons
              name={activeTab === "weather" ? "cloud" : "cloud-outline"}
              size={22}
              color={activeTab === "weather" ? "#22c55e" : "#94a3b8"}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === "weather" && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.tabs.weather}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: "#06130d",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: "#06130d",
  },
  farmerTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0d2618",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1e3a2b",
    gap: 8,
  },
  farmerInfoWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  farmerAvatar: {
    fontSize: 20,
  },
  farmerNameText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#ffffff",
  },
  farmerSubText: {
    fontSize: 10,
    color: "#86efac",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#7f1d1d30",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ef444440",
    gap: 4,
  },
  logoutText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#fca5a5",
  },
  screenWrapper: {
    flex: 1,
  },
  subScreenHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0a1f14",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(34, 197, 94, 0.2)",
    gap: 12,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  backBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
  },
  subScreenTitle: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "bold",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "rgba(10, 24, 18, 0.96)",
    borderTopWidth: 1,
    borderTopColor: "rgba(34, 197, 94, 0.25)",
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "flex-end",
    justifyContent: "space-around",
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    position: "relative",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 3,
    fontWeight: "500",
  },
  tabLabelActive: {
    color: "#22c55e",
    fontWeight: "bold",
  },
  scannerCenterWrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -24,
  },
  scannerCenterButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#16a34a",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#22c55e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    borderWidth: 3,
    borderColor: "#06130d",
  },
  scannerCenterButtonActive: {
    backgroundColor: "#22c55e",
    borderColor: "#15803d",
    transform: [{ scale: 1.05 }],
  },
  scannerCenterLabel: {
    fontSize: 10,
    color: "#94a3b8",
    marginTop: 4,
    fontWeight: "600",
  },
  scannerCenterLabelActive: {
    color: "#22c55e",
    fontWeight: "bold",
  },
});
