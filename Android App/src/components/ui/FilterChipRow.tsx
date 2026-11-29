import React from "react";
import { ScrollView, TouchableOpacity, Text, StyleSheet } from "react-native";
import { useTheme } from "../../theme";

export interface FilterChipOption {
  id: string;
  label: string;
}

interface FilterChipRowProps {
  options: FilterChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function FilterChipRow({ options, selectedId, onSelect }: FilterChipRowProps) {
  const { palette, font } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {options.map((opt) => {
        const active = opt.id === selectedId;
        return (
          <TouchableOpacity
            key={opt.id}
            activeOpacity={0.85}
            onPress={() => onSelect(opt.id)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? palette.primary : palette.surface,
                borderColor: active ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active ? palette.primaryContrast : palette.textSecondary,
                  fontFamily: font(active ? "bold" : "medium"),
                },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
  },
});
