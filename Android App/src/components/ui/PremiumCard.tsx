import React from "react";
import { View, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { useTheme } from "../../theme";

interface PremiumCardProps {
  children: React.ReactNode;
  variant?: "default" | "elevated" | "olive" | "outlined";
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export function PremiumCard({
  children,
  variant = "default",
  padding = 18,
  style,
}: PremiumCardProps) {
  const { palette, radii, cardShadow } = useTheme();

  const backgroundColor =
    variant === "olive"
      ? palette.primary
      : variant === "elevated"
      ? palette.surfaceElevated
      : palette.surface;

  const borderColor =
    variant === "olive"
      ? palette.primary
      : variant === "outlined"
      ? palette.border
      : palette.borderSubtle;

  return (
    <View
      style={[
        styles.card,
        variant !== "outlined" && cardShadow,
        {
          backgroundColor,
          borderColor,
          borderRadius: radii.lg,
          padding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: "hidden",
  },
});
