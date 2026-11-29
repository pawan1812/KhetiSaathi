import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../../theme";
import { EmptyFieldIllustration } from "../illustrations/AgriIllustrations";
import { PrimaryButton } from "./PrimaryButton";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  illustration,
}: EmptyStateProps) {
  const { palette, font } = useTheme();

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: palette.surface,
          borderColor: palette.borderSubtle,
        },
      ]}
    >
      {illustration || <EmptyFieldIllustration width={130} height={100} />}
      <Text style={[styles.title, { color: palette.text, fontFamily: font("bold") }]}>
        {title}
      </Text>
      <Text style={[styles.desc, { color: palette.textSecondary, fontFamily: font("regular") }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.btnWrap}>
          <PrimaryButton title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function SkeletonCard({ height = 96 }: { height?: number }) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.skeleton,
        {
          height,
          backgroundColor: palette.surfaceMuted,
          borderColor: palette.borderSubtle,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 6,
  },
  desc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  btnWrap: {
    marginTop: 8,
  },
  skeleton: {
    borderRadius: 20,
    borderWidth: 1,
    opacity: 0.7,
    marginBottom: 12,
  },
});
