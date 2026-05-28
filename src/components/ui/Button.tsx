/**
 * Button component with MD3 styling.
 *
 * Supports three variants: filled, outlined, text.
 * Supports icon, disabled state, and loading spinner.
 */

import React, { type ReactNode } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  View,
} from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

export interface ButtonProps {
  /** Button label text */
  title: string;
  /** Visual variant */
  variant?: 'filled' | 'outlined' | 'text';
  /** Press handler */
  onPress?: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Icon element displayed before the title */
  icon?: ReactNode;
  /** Show loading spinner instead of title */
  loading?: boolean;
}

const Button: React.FC<ButtonProps> = React.memo(({
  title,
  variant = 'filled',
  onPress,
  disabled = false,
  icon,
  loading = false,
}) => {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const containerStyle = (): object => {
    const base = {};

    if (variant === 'filled') {
      return { ...base, backgroundColor: isDisabled ? colors.onSurface + '1A' : colors.primary };
    }
    if (variant === 'outlined') {
      return { ...base, backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.outline };
    }
    return { ...base, backgroundColor: 'transparent' };
  };

  const textStyle = () => {
    if (isDisabled) return { color: colors.onSurface + '61' };
    if (variant === 'filled') return { color: colors.onPrimary };
    return { color: colors.primary };
  };

  const spinnerColor = variant === 'filled' ? colors.onPrimary : colors.primary;

  return (
    <TouchableOpacity
      className={`flex-row items-center justify-center rounded-full px-6 py-3 min-h-[48px] ${isDisabled ? 'opacity-40' : ''}`}
      style={containerStyle()}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      accessibilityLabel={title}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={spinnerColor}
          className="mr-2"
        />
      ) : icon ? (
        <View className="mr-2">{icon}</View>
      ) : null}
      <Text className="text-title-sm font-medium" style={textStyle()}>{title}</Text>
    </TouchableOpacity>
  );
});

export default Button;
