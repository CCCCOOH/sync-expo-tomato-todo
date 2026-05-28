/**
 * Card component with MD3 surface styling and elevation.
 *
 * Supports 0-5 elevation levels and optional press handler.
 */

import React, { type ReactNode } from 'react';
import { TouchableOpacity, View, type ViewStyle } from 'react-native';
import { elevation } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export interface CardProps {
  /** Card content */
  children: ReactNode;
  /** Elevation level (0-5), maps to MD3 shadow tokens */
  elevation?: number;
  /** Optional press handler; when set, wraps in TouchableOpacity */
  onPress?: () => void;
  /** Additional padding around content */
  padding?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Additional inline style */
  style?: ViewStyle;
}

const ELEVATION_STYLES = [
  elevation.level0,
  elevation.level1,
  elevation.level2,
  elevation.level3,
  elevation.level4,
  elevation.level5,
] as const;

const Card: React.FC<CardProps> = React.memo(({
  children,
  elevation: elevationLevel = 1,
  onPress,
  padding = true,
  className = '',
  style,
}) => {
  const { colors } = useTheme();
  const clampedElevation = Math.max(0, Math.min(5, elevationLevel));
  const shadowStyle = ELEVATION_STYLES[clampedElevation];

  const containerClasses = [
    'rounded-md',
    padding ? 'p-4' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const cardStyle = { backgroundColor: colors.surface, ...(style as object) };

  if (onPress) {
    return (
      <TouchableOpacity
        className={containerClasses}
        style={[shadowStyle, cardStyle]}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View className={containerClasses} style={[shadowStyle, cardStyle]}>
      {children}
    </View>
  );
});

export default Card;
