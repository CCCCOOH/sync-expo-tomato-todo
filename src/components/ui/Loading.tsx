/**
 * Loading component — ActivityIndicator wrapper.
 *
 * Supports fullscreen and inline modes, with optional message text.
 */

import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

export interface LoadingProps {
  /** Whether the loading fills the screen */
  fullscreen?: boolean;
  /** Optional loading message */
  message?: string;
  /** Size of the spinner */
  size?: 'small' | 'large';
  /** Color of the spinner (defaults to MD3 primary) */
  color?: string;
}

const Loading: React.FC<LoadingProps> = React.memo(({
  fullscreen = false,
  message,
  size = 'large',
  color,
}) => {
  const { colors } = useTheme();
  const spinnerColor = color ?? colors.primary;

  if (fullscreen) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.surface }}>
        <ActivityIndicator size={size} color={spinnerColor} />
        {message ? (
          <Text className="text-body-md mt-4" style={{ color: colors.onSurfaceVariant }}>
            {message}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View className="items-center justify-center py-8" style={{ backgroundColor: colors.surface }}>
      <ActivityIndicator size={size} color={spinnerColor} />
      {message ? (
        <Text className="text-body-md mt-3" style={{ color: colors.onSurfaceVariant }}>
          {message}
        </Text>
      ) : null}
    </View>
  );
});

export default Loading;
