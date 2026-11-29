import { useColorScheme } from "react-native";
import { DARK_PALETTE, LIGHT_PALETTE, ThemePalette } from "./colors";
import { SPACING, RADII, getCardShadow } from "./spacing";
import { TYPOGRAPHY, getFontFamily } from "./typography";
import { useAppStore } from "../store/useAppStore";

export { BRAND_COLORS, DARK_PALETTE, LIGHT_PALETTE } from "./colors";
export type { ThemePalette, ThemeMode } from "./colors";
export { SPACING, RADII, getCardShadow } from "./spacing";
export { TYPOGRAPHY, FONT_FAMILIES, getFontFamily } from "./typography";

export function useTheme() {
  const systemScheme = useColorScheme();
  const themePreference = useAppStore((s) => s.themePreference);
  const language = useAppStore((s) => s.language);
  const fontsLoaded = useAppStore((s) => s.fontsLoaded);

  const isDark =
    themePreference === "dark" ||
    (themePreference === "system" && systemScheme === "dark");

  const palette: ThemePalette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const isDevanagari = language === "mr" || language === "hi";

  const font = (weight: "regular" | "medium" | "semiBold" | "bold" | "extraBold" = "regular") =>
    getFontFamily(weight, isDevanagari, fontsLoaded);

  return {
    palette,
    isDark,
    spacing: SPACING,
    radii: RADII,
    typography: TYPOGRAPHY,
    cardShadow: getCardShadow(palette.shadowColor, isDark),
    font,
  };
}
