/**
 * TextInput component with MD3 styling.
 *
 * Floating label, error state, and surfaceVariant background.
 */

import React, { useState } from 'react';
import {
  View,
  TextInput as RNTextInput,
  Text,
  type TextInputProps as RNTextInputProps,
} from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

export interface TextInputProps {
  /** Label displayed above the input */
  label?: string;
  /** Current input value */
  value: string;
  /** Change handler */
  onChangeText: (text: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Error message; when set, displays red hint and border */
  error?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Keyboard type */
  keyboardType?: RNTextInputProps['keyboardType'];
  /** Max length */
  maxLength?: number;
  /** Auto-capitalize behavior */
  autoCapitalize?: RNTextInputProps['autoCapitalize'];
  /** Number of lines for multiline input */
  numberOfLines?: number;
  /** Whether the input is multiline */
  multiline?: boolean;
}

const TextInput: React.FC<TextInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  disabled = false,
  keyboardType,
  maxLength,
  autoCapitalize,
  numberOfLines,
  multiline = false,
}) => {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const hasError = !!error;

  return (
    <View className="w-full">
      {label ? (
        <Text
          className="text-label-lg font-medium mb-1"
          style={{ color: hasError ? colors.error : colors.onSurfaceVariant }}
        >
          {label}
        </Text>
      ) : null}
      <View
        className={`rounded-sm border px-4 py-3 ${disabled ? 'opacity-40' : ''} ${multiline ? 'min-h-[80px]' : ''}`}
        style={{
          backgroundColor: colors.surfaceContainerHighest,
          borderColor: isFocused ? colors.primary : hasError ? colors.error : colors.outlineVariant,
        }}
      >
        <RNTextInput
          className="text-body-lg leading-6"
          style={{ color: colors.onSurface }}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType={keyboardType}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          numberOfLines={numberOfLines}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          accessibilityLabel={label ?? placeholder ?? 'Text input'}
          accessibilityState={{ disabled }}
        />
      </View>
      {hasError ? (
        <Text className="text-body-sm mt-1 ml-1" style={{ color: colors.error }}>{error}</Text>
      ) : null}
    </View>
  );
};

export default TextInput;
