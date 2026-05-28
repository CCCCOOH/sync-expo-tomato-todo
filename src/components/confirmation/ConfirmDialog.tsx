import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { useConfirmState } from './ConfirmProvider';
import { useTheme } from '@/theme/ThemeContext';

export const ConfirmDialog = React.memo(function ConfirmDialog() {
  const { state, handleConfirm, handleCancel, handleSecondary } = useConfirmState();
  const { colors } = useTheme();

  if (!state.visible) return null;

  const hasSecondary = !!state.config.secondaryLabel;

  return (
    <Modal visible={state.visible} transparent animationType="none" onRequestClose={handleCancel}>
      <View className="flex-1 justify-center items-center bg-black/50 px-6">
        <View
          className="rounded-xl p-6 w-full max-w-sm"
          style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}
        >
          <Text className="text-headline-sm mb-2" style={{ color: colors.onSurface }}>
            {state.config.title}
          </Text>
          <Text className="text-body-md mb-6" style={{ color: colors.onSurfaceVariant }}>
            {state.config.message}
          </Text>
          <View className="flex-row justify-end flex-wrap gap-1.5">
            <TouchableOpacity onPress={handleCancel} className="px-3 py-2 rounded-full">
              <Text className="text-label-md" style={{ color: colors.primary }}>
                {state.config.cancelLabel ?? '取消'}
              </Text>
            </TouchableOpacity>
            {hasSecondary && (
              <TouchableOpacity
                onPress={handleSecondary}
                className="px-3 py-2 rounded-full"
                style={{
                  backgroundColor: state.config.secondaryDestructive ? colors.error : colors.outlineVariant,
                }}
              >
                <Text
                  className="text-label-md"
                  numberOfLines={1}
                  style={{ color: state.config.secondaryDestructive ? colors.onPrimary : colors.onSurface }}
                >
                  {state.config.secondaryLabel}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleConfirm}
              className="px-4 py-2 rounded-full"
              style={{
                backgroundColor: state.config.destructive ? colors.error : colors.primary,
              }}
            >
              <Text className="text-label-md" style={{ color: colors.onPrimary }}>
                {state.config.confirmLabel ?? '确定'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});
