import React from "react";
import Svg, { Path, Circle, Rect, Line, G } from "react-native-svg";
import { useTheme } from "../../theme";

interface IllustrationProps {
  width?: number;
  height?: number;
}

/**
 * Custom original open-source vector illustration (zero external copyright).
 */
export function FarmLandscapeIllustration({ width = 180, height = 120 }: IllustrationProps) {
  const { palette } = useTheme();
  return (
    <Svg width={width} height={height} viewBox="0 0 180 120" fill="none">
      <Rect width="180" height="120" rx="20" fill={palette.surfaceElevated} />
      <Circle cx="138" cy="34" r="16" fill={palette.warning} opacity={0.85} />
      <Path
        d="M0 88C34 66 64 72 95 84C125 96 155 68 180 78V120H0V88Z"
        fill={palette.success}
        opacity={0.35}
      />
      <Path
        d="M0 98C40 84 82 94 118 82C146 73 166 84 180 90V120H0V98Z"
        fill={palette.primary}
      />
      <G stroke={palette.sand} strokeWidth="2.5" strokeLinecap="round">
        <Line x1="48" y1="90" x2="48" y2="56" />
        <Path d="M48 68C40 62 35 63 34 69C41 72 46 70 48 68Z" fill={palette.success} stroke="none" />
        <Path d="M48 62C56 56 61 57 62 63C55 66 50 64 48 62Z" fill={palette.success} stroke="none" />
      </G>
    </Svg>
  );
}

export function LeafScannerIllustration({ width = 150, height = 110 }: IllustrationProps) {
  const { palette } = useTheme();
  return (
    <Svg width={width} height={height} viewBox="0 0 150 110" fill="none">
      <Rect width="150" height="110" rx="18" fill={palette.surfaceElevated} />
      <Path
        d="M42 78C42 46 72 26 106 28C104 62 84 86 42 78Z"
        fill={palette.success}
        opacity={0.9}
      />
      <Path d="M42 78C64 60 82 46 102 32" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <Rect x="24" y="16" width="102" height="78" rx="12" stroke={palette.primary} strokeWidth="2" strokeDasharray="6 6" />
    </Svg>
  );
}

export function EmptyFieldIllustration({ width = 130, height = 100 }: IllustrationProps) {
  const { palette } = useTheme();
  return (
    <Svg width={width} height={height} viewBox="0 0 130 100" fill="none">
      <Circle cx="65" cy="50" r="40" fill={palette.surfaceElevated} />
      <Path
        d="M40 72C48 60 82 60 90 72"
        stroke={palette.primary}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Line x1="65" y1="65" x2="65" y2="34" stroke={palette.primary} strokeWidth="3" strokeLinecap="round" />
      <Path d="M65 44C53 38 48 42 48 49C56 52 62 48 65 44Z" fill={palette.success} />
      <Path d="M65 39C77 33 82 37 82 44C74 47 68 43 65 39Z" fill={palette.success} />
    </Svg>
  );
}
