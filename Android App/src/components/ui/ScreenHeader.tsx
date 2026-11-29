import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react-native";
import { useTheme } from "../../theme";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  rightAction?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  onSpeak,
  isSpeaking = false,
  rightAction,
}: ScreenHeaderProps) {
  const { palette, font } = useTheme();
  const insets = useSafeAreaInsets();
  const topPad = Math.max(
    insets.top,
    Platform.OS === "android" ? StatusBar.currentHeight || 16 : 12
  ) + 6;

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: palette.background,
          borderBottomColor: palette.borderSubtle,
          paddingTop: topPad,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.8}
            accessibilityLabel="Back"
            style={[
              styles.iconBtn,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <ArrowLeft size={20} color={palette.text} />
          </TouchableOpacity>
        ) : null}

        <View style={styles.titleWrap}>
          <Text
            style={[styles.title, { color: palette.text, fontFamily: font("extraBold") }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.sub, { color: palette.textSecondary, fontFamily: font("medium") }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          {onSpeak ? (
            <TouchableOpacity
              onPress={onSpeak}
              activeOpacity={0.8}
              accessibilityLabel="Speak"
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isSpeaking ? palette.primary : palette.surfaceElevated,
                  borderColor: isSpeaking ? palette.primary : palette.borderSubtle,
                },
              ]}
            >
              {isSpeaking ? (
                <VolumeX size={18} color={palette.primaryContrast} />
              ) : (
                <Volume2 size={18} color={palette.primary} />
              )}
            </TouchableOpacity>
          ) : null}
          {rightAction}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
    marginTop: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
