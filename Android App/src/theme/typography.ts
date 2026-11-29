import { Platform, TextStyle } from "react-native";

export const FONT_FAMILIES = {
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semiBold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extraBold: "Manrope_800ExtraBold",
  devanagariRegular: "NotoSansDevanagari_400Regular",
  devanagariSemiBold: "NotoSansDevanagari_600SemiBold",
  devanagariBold: "NotoSansDevanagari_700Bold",
} as const;

export function getFontFamily(
  weight: "regular" | "medium" | "semiBold" | "bold" | "extraBold",
  isDevanagari = false,
  fontsLoaded = true
): string | undefined {
  if (!fontsLoaded) {
    return Platform.OS === "android" ? "sans-serif" : undefined;
  }
  if (isDevanagari) {
    if (weight === "bold" || weight === "extraBold") return FONT_FAMILIES.devanagariBold;
    if (weight === "semiBold" || weight === "medium") return FONT_FAMILIES.devanagariSemiBold;
    return FONT_FAMILIES.devanagariRegular;
  }
  return FONT_FAMILIES[weight];
}

export const TYPOGRAPHY: Record<
  "hero" | "h1" | "h2" | "h3" | "subtitle" | "body" | "bodyMedium" | "caption" | "label" | "metric",
  TextStyle
> = {
  hero: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  h1: {
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "400",
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  label: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  metric: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
};
