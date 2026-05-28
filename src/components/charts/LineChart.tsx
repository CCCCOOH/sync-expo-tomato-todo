import React from 'react';
import { useTheme } from '@/theme/ThemeContext';
import { View, Text } from 'react-native';

/**
 * LineChart placeholder component.
 *
 * Renders a trend line chart using victory-native.
 * Will be fully implemented in the statistics module.
 */
export function LineChart(_props: Record<string, unknown>) {
  const { colors } = useTheme();
  return (
    <View className="items-center justify-center p-4">
      <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>LineChart - 待实现</Text>
    </View>
  );
}
