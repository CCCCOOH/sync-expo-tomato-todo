/**
 * ColorPicker component — preset color selector for category colors.
 *
 * Displays 12 Material Design colors in a circular grid.
 * Selected color shows a checkmark.
 */

import React from 'react';
import { View, TouchableOpacity, Text } from 'react-native';

// ============================================================================
// Preset MD3 Colors
// ============================================================================

export const PRESET_COLORS = [
  '#6750A4', // Primary (Purple)
  '#B3261E', // Error (Red)
  '#7D5260', // Tertiary (Rose)
  '#625B71', // Secondary (Grey-purple)
  '#386A20', // Green
  '#1A6C8C', // Blue
  '#8C5000', // Orange
  '#5C4A5E', // Purple-grey
  '#006A67', // Teal
  '#9A4300', // Deep orange
  '#C62828', // Dark red
  '#1565C0', // Dark blue
];

// ============================================================================
// Props
// ============================================================================

export interface ColorPickerProps {
  /** Currently selected color hex */
  selectedColor?: string;
  /** Called when a color is selected */
  onSelect: (color: string) => void;
  /** Number of columns in the grid */
  columns?: number;
  /** Size of each color circle */
  circleSize?: number;
}

// ============================================================================
// Component
// ============================================================================

const ColorPicker: React.FC<ColorPickerProps> = ({
  selectedColor,
  onSelect,
  columns = 6,
  circleSize = 40,
}) => {
  return (
    <View
      className="flex-row flex-wrap justify-start"
      style={{ gap: 12 }}
    >
      {PRESET_COLORS.map((color) => {
        const isSelected = selectedColor?.toUpperCase() === color.toUpperCase();

        return (
          <TouchableOpacity
            key={color}
            className="items-center justify-center rounded-full"
            style={{
              width: circleSize,
              height: circleSize,
              backgroundColor: color,
              marginRight: (columns > 0 ? 0 : 12),
            }}
            onPress={() => onSelect(color)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Color ${color}`}
            accessibilityState={{ selected: isSelected }}
          >
            {isSelected ? (
              <Text className="text-white text-lg font-bold">✓</Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default ColorPicker;
