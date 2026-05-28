import React from 'react';
import { useTheme } from '@/theme/ThemeContext';
import { View, Text } from 'react-native';

/**
 * PieChart placeholder component.
 *
 * Renders a pie/donut chart using react-native-skia + victory-native.
 * Will be fully implemented in the statistics module.
 */
export function PieChart(_props: Record<string, unknown>) {
  const { colors } = useTheme();
  return (
    <View className="items-center justify-center p-4">
      <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>PieChart - 待实现</Text>
    </View>
  );
}
