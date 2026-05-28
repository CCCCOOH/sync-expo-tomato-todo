/**
 * EmptyState component for empty list placeholders.
 *
 * Displays an icon, title, and optional description and action.
 */

import React, { type ReactNode } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

export interface EmptyStateProps {
  /** Icon element (emoji, text, or component) */
  icon?: ReactNode;
  /** Primary message */
  title: string;
  /** Secondary description */
  description?: string;
  /** Optional action label */
  actionLabel?: string;
  /** Optional action handler */
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  const { colors } = useTheme();

  return (
    <View className="flex-1 items-center justify-center px-8 py-12">
      {icon ? (
        <View className="mb-4 opacity-60">
          {typeof icon === 'string' ? (
            <Text className="text-6xl">{icon}</Text>
          ) : (
            icon
          )}
        </View>
      ) : null}
      <Text className="text-title-md text-center mb-2" style={{ color: colors.onSurfaceVariant }}>
        {title}
      </Text>
      {description ? (
        <Text className="text-body-md text-center mb-6" style={{ color: colors.outline }}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          className="rounded-full px-6 py-3"
          style={{ backgroundColor: colors.primary }}
          onPress={onAction}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text className="text-label-lg font-medium" style={{ color: colors.onPrimary }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default EmptyState;
