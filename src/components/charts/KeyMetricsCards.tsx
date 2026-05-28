import React from 'react';
import { useTheme } from '@/theme/ThemeContext';
import { View, Text } from 'react-native';

/**
 * KeyMetricsCards placeholder component.
 *
 * Renders a row of key metric cards (total time, sessions, streak, avg).
 * Will be fully implemented in the statistics module.
 */
export function KeyMetricsCards(_props: Record<string, unknown>) {
  const { colors } = useTheme();
  return (
    <View className="items-center justify-center p-4">
      <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>KeyMetricsCards - 待实现</Text>
    </View>
  );
}
