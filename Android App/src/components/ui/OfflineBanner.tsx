import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { WifiOff, RefreshCw } from "lucide-react-native";
import { useTheme } from "../../theme";
import { useAppStore } from "../../store/useAppStore";
import { formatLastUpdated } from "../../services/offlineCache";

interface OfflineBannerProps {
  onRetry?: () => void;
}

export function OfflineBanner({ onRetry }: OfflineBannerProps) {
  const { palette, font } = useTheme();
  const isOnline = useAppStore((s) => s.isOnline);
  const language = useAppStore((s) => s.language);
  const lastGlobalSyncAt = useAppStore((s) => s.lastGlobalSyncAt);

  if (isOnline) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: palette.warningBg,
          borderColor: palette.warning,
        },
      ]}
    >
      <WifiOff size={16} color={palette.warning} />
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: palette.text, fontFamily: font("bold") }]}>
          {language === "mr"
            ? "ऑफलाइन मोड सक्रिय (Offline Cache)"
            : language === "hi"
            ? "ऑफ़लाइन मोड सक्रिय (Offline Cache)"
            : "Offline Mode Active"}
        </Text>
        <Text style={[styles.sub, { color: palette.textSecondary, fontFamily: font("regular") }]}>
          {language === "mr" ? "शेवटचा अपडेट: " : language === "hi" ? "अंतिम अपडेट: " : "Last synced: "}
          {formatLastUpdated(lastGlobalSyncAt, language)}
        </Text>
      </View>
      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          style={[styles.retryBtn, { backgroundColor: palette.surface }]}
        >
          <RefreshCw size={14} color={palette.primary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginBottom: 12,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
  },
  sub: {
    fontSize: 11,
    marginTop: 1,
  },
  retryBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
