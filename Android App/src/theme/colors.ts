export type ThemeMode = "light" | "dark";

export interface ThemePalette {
  mode: ThemeMode;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  primary: string;
  primaryContrast: string;
  darkGreen: string;
  secondarySlate: string;
  secondaryGreen: string;
  sand: string;
  lightGreen: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  tabBarBg: string;
  tabBarBorder: string;
  shadowColor: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  mode: "light",
  background: "#F4F5EF",
  surface: "#FFFFFF",
  surfaceElevated: "#E8EDDF",
  surfaceMuted: "#ECEEE5",
  primary: "#304C04",
  primaryContrast: "#FFFFFF",
  darkGreen: "#121A07",
  secondarySlate: "#546273",
  secondaryGreen: "#707C76",
  sand: "#CAC3AF",
  lightGreen: "#E8EDDF",
  text: "#121A07",
  textSecondary: "#546273",
  textMuted: "#707C76",
  border: "#DCE2D2",
  borderSubtle: "#E8EDDF",
  success: "#507B35",
  successBg: "#EAF3E4",
  warning: "#D69A38",
  warningBg: "#FBF3E2",
  error: "#C75A4A",
  errorBg: "#FCECE9",
  info: "#406C7A",
  infoBg: "#E8F2F5",
  tabBarBg: "#121A07",
  tabBarBorder: "#273514",
  shadowColor: "#121A07",
};

export const DARK_PALETTE: ThemePalette = {
  mode: "dark",
  background: "#0E1407",
  surface: "#17200D",
  surfaceElevated: "#222E15",
  surfaceMuted: "#1C2611",
  primary: "#89B042",
  primaryContrast: "#121A07",
  darkGreen: "#F4F5EF",
  secondarySlate: "#B0BAC5",
  secondaryGreen: "#9AA89F",
  sand: "#CAC3AF",
  lightGreen: "#233114",
  text: "#F4F5EF",
  textSecondary: "#CAC3AF",
  textMuted: "#8E9B87",
  border: "#2E3D1E",
  borderSubtle: "#222E15",
  success: "#6DA649",
  successBg: "#1C2D14",
  warning: "#E5AA46",
  warningBg: "#2E2412",
  error: "#E07262",
  errorBg: "#311916",
  info: "#6BB0C4",
  infoBg: "#172A30",
  tabBarBg: "#17200D",
  tabBarBorder: "#2E3D1E",
  shadowColor: "#000000",
};

export const BRAND_COLORS = {
  ivory: "#F4F5EF",
  olive: "#304C04",
  darkGreen: "#121A07",
  slate: "#546273",
  sand: "#CAC3AF",
  secondaryGreen: "#707C76",
  white: "#FFFFFF",
  lightGreen: "#E8EDDF",
  success: "#507B35",
  warning: "#D69A38",
  error: "#C75A4A",
} as const;
