import React, { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Sprout } from "lucide-react-native";
import { useAppStore } from "../src/store/useAppStore";
import { useTheme } from "../src/theme";

export default function SplashEntryScreen() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const user = useAppStore((s) => s.user);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!onboardingCompleted) {
        router.replace("/onboarding");
      } else if (!user) {
        router.replace("/auth");
      } else {
        router.replace("/(tabs)");
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [onboardingCompleted, user, router]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.emblem, { backgroundColor: palette.primary }]}>
        <Sprout size={38} color="#FFFFFF" />
      </View>
      <Text style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}>
        KhetiSaathi
      </Text>
      <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("medium") }]}>
        शेतीसाथी • AI Agricultural Intelligence
      </Text>
      <ActivityIndicator size="small" color={palette.primary} style={{ marginTop: 20 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emblem: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 13,
    marginTop: 4,
  },
});
