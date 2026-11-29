import React, { useRef } from "react";
import {
  Animated,
  TouchableWithoutFeedback,
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useTheme } from "../../theme";

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger";
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  style,
}: PrimaryButtonProps) {
  const { palette, radii, font } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  };

  const bg =
    variant === "primary"
      ? palette.primary
      : variant === "secondary"
      ? palette.surfaceElevated
      : variant === "danger"
      ? palette.error
      : "transparent";

  const borderColor =
    variant === "outline" ? palette.primary : bg;

  const textColor =
    variant === "primary"
      ? palette.primaryContrast
      : variant === "danger"
      ? "#FFFFFF"
      : palette.primary;

  return (
    <TouchableWithoutFeedback
      onPress={disabled || loading ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.button,
          {
            backgroundColor: bg,
            borderColor,
            borderWidth: variant === "outline" ? 1.5 : 0,
            borderRadius: radii.md,
            opacity: disabled ? 0.55 : 1,
            width: fullWidth ? "100%" : undefined,
            transform: [{ scale: scaleAnim }],
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <View style={styles.inner}>
            {icon}
            <Text
              style={[
                styles.label,
                { color: textColor, fontFamily: font("bold") },
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>
          </View>
        )}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
  },
});
