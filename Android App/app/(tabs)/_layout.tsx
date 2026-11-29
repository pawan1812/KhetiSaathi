import React, { useEffect } from "react";
import { View, StyleSheet, BackHandler } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FloatingNavBar, PrimaryNavKey } from "../../src/components/ui/FloatingNavBar";
import { useTheme } from "../../src/theme";
import { useAppStore } from "../../src/store/useAppStore";

export default function TabsLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const language = useAppStore((s) => s.language);
  const user = useAppStore((s) => s.user);

  useEffect(() => {
    if (!user) {
      router.replace("/auth");
    }
  }, [user, router]);

  const activeKey: PrimaryNavKey = pathname.includes("/mandi")
    ? "mandi"
    : pathname.includes("/scanner")
    ? "scanner"
    : pathname.includes("/crops")
    ? "crops"
    : pathname.includes("/hub")
    ? "hub"
    : "home";

  // Handle Android hardware back button: return to home tab before exiting app
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeKey !== "home") {
        router.replace("/(tabs)");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeKey, router]);

  const handleSelectTab = (key: PrimaryNavKey) => {
    switch (key) {
      case "home":
        router.replace("/(tabs)");
        break;
      case "mandi":
        router.replace("/(tabs)/mandi");
        break;
      case "scanner":
        router.replace("/(tabs)/scanner");
        break;
      case "crops":
        router.replace("/(tabs)/crops");
        break;
      case "hub":
        router.replace("/(tabs)/hub");
        break;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.content}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: "none" },
          }}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="mandi" />
          <Tabs.Screen name="scanner" />
          <Tabs.Screen name="crops" />
          <Tabs.Screen name="hub" />
        </Tabs>
      </View>

      <View style={{ paddingBottom: Math.max(insets.bottom, 4), backgroundColor: palette.background }}>
        <FloatingNavBar
          active={activeKey}
          onSelect={handleSelectTab}
          labels={{
            home: language === "mr" ? "होम" : language === "hi" ? "होम" : "Home",
            mandi: language === "mr" ? "मंडी" : language === "hi" ? "मंडी" : "Mandi",
            scan: language === "mr" ? "स्कॅन" : language === "hi" ? "स्कैन" : "Scan",
            crops: language === "mr" ? "पिके" : language === "hi" ? "फसलें" : "Crops",
            services: language === "mr" ? "सेवा" : language === "hi" ? "सेवाएं" : "Services",
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
});
