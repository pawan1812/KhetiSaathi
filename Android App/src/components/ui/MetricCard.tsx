import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useTheme } from "../../theme";
import { PremiumCard } from "./PremiumCard";

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendType?: "up" | "down" | "neutral";
  icon: React.ReactNode;
  width?: number;
  onPress?: () => void;
}

export function MetricCard({
  title,
  value,
  subtitle,
  trend,
  trendType = "neutral",
  icon,
  width,
  onPress,
}: MetricCardProps) {
  const { palette, font } = useTheme();

  const trendColor =
    trendType === "up"
      ? palette.success
      : trendType === "down"
      ? palette.error
      : palette.textSecondary;

  const trendBg =
    trendType === "up"
      ? palette.successBg
      : trendType === "down"
      ? palette.errorBg
      : palette.surfaceMuted;

  const inner = (
    <PremiumCard padding={14} style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: palette.surfaceElevated }]}>
          {icon}
        </View>
        {trend ? (
          <View style={[styles.trendBadge, { backgroundColor: trendBg }]}>
            <Text style={[styles.trendText, { color: trendColor, fontFamily: font("bold") }]} numberOfLines={1}>
              {trend}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.title, { color: palette.textSecondary, fontFamily: font("medium") }]}
        numberOfLines={1}
      >
        {title}
      </Text>
      <Text
        style={[styles.value, { color: palette.text, fontFamily: font("extraBold") }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          style={[styles.sub, { color: palette.textMuted, fontFamily: font("regular") }]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </PremiumCard>
  );

  const wrapperStyle = width ? { width } : styles.touch;

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={wrapperStyle}>
        {inner}
      </TouchableOpacity>
    );
  }
  return <View style={wrapperStyle}>{inner}</View>;
}

const styles = StyleSheet.create({
  touch: {
    flex: 1,
    minWidth: "46%",
  },
  card: {
    flex: 1,
    minHeight: 126,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 6,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  trendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 1,
  },
  trendText: {
    fontSize: 10,
    fontWeight: "700",
  },
  title: {
    fontSize: 12,
    fontWeight: "500",
  },
  value: {
    fontSize: 19,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  sub: {
    fontSize: 11,
  },
});
