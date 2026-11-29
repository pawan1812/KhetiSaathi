import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../../theme";

interface StatusPillProps {
  label: string;
  tone?: "success" | "warning" | "error" | "info" | "olive" | "neutral";
  icon?: React.ReactNode;
}

export function StatusPill({ label, tone = "olive", icon }: StatusPillProps) {
  const { palette, font } = useTheme();

  const bg =
    tone === "success"
      ? palette.successBg
      : tone === "warning"
      ? palette.warningBg
      : tone === "error"
      ? palette.errorBg
      : tone === "info"
      ? palette.infoBg
      : tone === "neutral"
      ? palette.surfaceMuted
      : palette.surfaceElevated;

  const fg =
    tone === "success"
      ? palette.success
      : tone === "warning"
      ? palette.warning
      : tone === "error"
      ? palette.error
      : tone === "info"
      ? palette.info
      : tone === "neutral"
      ? palette.textSecondary
      : palette.primary;

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon}
      <Text style={[styles.text, { color: fg, fontFamily: font("bold") }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 5,
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
  },
});
