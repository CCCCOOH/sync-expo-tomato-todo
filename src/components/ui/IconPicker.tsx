/**
 * IconPicker component — preset icon selector for category icons.
 *
 * Uses emoji characters as icons (no external icon library dependency).
 * Displays in a grid layout with selected icon highlighted.
 */

import React from 'react';
import { View, TouchableOpacity, Text } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

// ============================================================================
// Preset Icons (emoji-based, no icon library dependency)
// ============================================================================

export interface IconOption {
  /** Unique identifier */
  key: string;
  /** Display emoji */
  emoji: string;
  /** Human-readable label for accessibility */
  label: string;
}

export const PRESET_ICONS: IconOption[] = [
  { key: 'folder', emoji: '📁', label: '文件夹' },
  { key: 'book', emoji: '📖', label: '书籍' },
  { key: 'code', emoji: '💻', label: '编程' },
  { key: 'sports', emoji: '🏃', label: '运动' },
  { key: 'music', emoji: '🎵', label: '音乐' },
  { key: 'work', emoji: '💼', label: '工作' },
  { key: 'study', emoji: '📝', label: '学习' },
  { key: 'heart', emoji: '❤️', label: '健康' },
  { key: 'star', emoji: '⭐', label: '重要' },
  { key: 'home', emoji: '🏠', label: '家庭' },
  { key: 'art', emoji: '🎨', label: '艺术' },
  { key: 'plant', emoji: '🌱', label: '成长' },
  { key: 'coffee', emoji: '☕', label: '休息' },
  { key: 'bulb', emoji: '💡', label: '灵感' },
  { key: 'chat', emoji: '💬', label: '交流' },
  { key: 'calendar', emoji: '📅', label: '日程' },
];

// ============================================================================
// Props
// ============================================================================

export interface IconPickerProps {
  /** Currently selected icon key */
  selectedKey?: string;
  /** Called when an icon is selected */
  onSelect: (icon: string) => void;
  /** Number of columns in the grid */
  columns?: number;
}

// ============================================================================
// Component
// ============================================================================

const IconPicker: React.FC<IconPickerProps> = ({
  selectedKey,
  onSelect,
  columns = 4,
}) => {
  const { colors } = useTheme();

  return (
    <View className="flex-row flex-wrap">
      {PRESET_ICONS.map((icon) => {
        const isSelected = selectedKey === icon.key;

        return (
          <TouchableOpacity
            key={icon.key}
            className="items-center justify-center rounded-md m-1 p-3 border-2"
            style={{
              backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
              borderColor: isSelected ? colors.primary : 'transparent',
              width: `${100 / columns}%` as unknown as number,
              maxWidth: 80,
            }}
            onPress={() => onSelect(icon.key)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={icon.label}
            accessibilityState={{ selected: isSelected }}
          >
            <Text className="text-2xl">{icon.emoji}</Text>
            <Text
              className="text-label-sm mt-1"
              style={{ color: isSelected ? colors.primary : colors.onSurfaceVariant, fontWeight: isSelected ? '500' : '400' }}
              numberOfLines={1}
            >
              {icon.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default IconPicker;
