import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Home, Store, Camera, Sprout, Grid } from "lucide-react-native";
import { useTheme } from "../../theme";

export type PrimaryNavKey = "home" | "mandi" | "scanner" | "crops" | "hub";

interface FloatingNavBarProps {
  active: PrimaryNavKey;
  onSelect: (key: PrimaryNavKey) => void;
  labels: {
    home: string;
    mandi: string;
    scan: string;
    crops: string;
    services: string;
  };
}

export function FloatingNavBar({ active, onSelect, labels }: FloatingNavBarProps) {
  const { palette, font, cardShadow } = useTheme();

  const items: { key: PrimaryNavKey; label: string; isCenter?: boolean }[] = [
    { key: "home", label: labels.home },
    { key: "mandi", label: labels.mandi },
    { key: "scanner", label: labels.scan, isCenter: true },
    { key: "crops", label: labels.crops },
    { key: "hub", label: labels.services },
  ];

  const renderIcon = (key: PrimaryNavKey, isActive: boolean, isCenter?: boolean) => {
    const color = isCenter
      ? "#FFFFFF"
      : isActive
      ? "#FFFFFF"
      : "#A4AE9D";
    const size = isCenter ? 22 : 20;
    switch (key) {
      case "home":
        return <Home size={size} color={color} />;
      case "mandi":
        return <Store size={size} color={color} />;
      case "scanner":
        return <Camera size={size} color={color} />;
      case "crops":
        return <Sprout size={size} color={color} />;
      case "hub":
        return <Grid size={size} color={color} />;
    }
  };

  return (
    <View style={styles.outerWrap}>
      <View
        style={[
          styles.bar,
          cardShadow,
          {
            backgroundColor: palette.tabBarBg,
            borderColor: palette.tabBarBorder,
          },
        ]}
      >
        {items.map((it) => {
          const isActive = active === it.key;
          if (it.isCenter) {
            return (
              <TouchableOpacity
                key={it.key}
                activeOpacity={0.9}
                onPress={() => onSelect(it.key)}
                style={styles.centerWrap}
              >
                <View
                  style={[
                    styles.centerBtn,
                    {
                      backgroundColor: isActive ? "#507B35" : palette.primary,
                      borderColor: palette.background,
                    },
                  ]}
                >
                  {renderIcon(it.key, isActive, true)}
                </View>
                <Text
                  style={[
                    styles.label,
                    {
                      color: isActive ? "#FFFFFF" : "#A4AE9D",
                      fontFamily: font("bold"),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {it.label}
                </Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={it.key}
              activeOpacity={0.8}
              onPress={() => onSelect(it.key)}
              style={[
                styles.item,
                isActive && { backgroundColor: "rgba(255,255,255,0.1)" },
              ]}
            >
              {renderIcon(it.key, isActive)}
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive ? "#FFFFFF" : "#A4AE9D",
                    fontFamily: font(isActive ? "bold" : "medium"),
                  },
                ]}
                numberOfLines={1}
              >
                {it.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    paddingTop: 4,
    backgroundColor: "transparent",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 26,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: 18,
    gap: 3,
  },
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
    gap: 2,
  },
  centerBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
  },
});
