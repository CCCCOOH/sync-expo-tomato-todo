import React from 'react';
import { useTheme } from '@/theme/ThemeContext';
import { View, Text } from 'react-native';

/**
 * HeatmapChart placeholder component.
 *
 * Renders a GitHub-style heatmap chart using react-native-skia.
 * Will be fully implemented in the statistics module.
 */
export function HeatmapChart(_props: Record<string, unknown>) {
  const { colors } = useTheme();
  return (
    <View className="items-center justify-center p-4">
      <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>HeatmapChart - 待实现</Text>
    </View>
  );
}
