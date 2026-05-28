/**
 * Modal and BottomSheet components using React Native Modal.
 *
 * Modal: Center-screen dialog container with overlay.
 * BottomSheet: Bottom-sliding panel for pickers and actions.
 */

import React, { type ReactNode } from 'react';
import {
  Modal as RNModal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
} from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

// ============================================================================
// Modal (Dialog)
// ============================================================================

export interface ModalProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Called when the user dismisses the modal */
  onClose: () => void;
  /** Modal title */
  title?: string;
  /** Modal body content */
  children: ReactNode;
  /** Optional action buttons */
  actions?: ReactNode;
}

const Modal: React.FC<ModalProps> = React.memo(({
  visible,
  onClose,
  title,
  children,
  actions,
}) => {
  const { colors } = useTheme();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.scrim + '80' }}
        onPress={onClose}
      >
        <Pressable
          className="w-full max-w-[360px] rounded-xl p-6"
          style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}
          onPress={(e) => e.stopPropagation()}
        >
          {title ? (
            <Text className="text-headline-sm mb-4" style={{ color: colors.onSurface }}>
              {title}
            </Text>
          ) : null}
          <ScrollView className="mb-6" style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {actions ? (
            <View>{actions}</View>
          ) : (
            <View className="flex-row justify-end">
              <TouchableOpacity
                className="rounded-full px-6 py-2"
                onPress={onClose}
                accessibilityLabel="Close"
              >
                <Text className="text-label-lg font-medium" style={{ color: colors.primary }}>
                  确定
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Pressable>
      </Pressable>
    </RNModal>
  );
});

// ============================================================================
// BottomSheet
// ============================================================================

export interface BottomSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** Called when the user dismisses the sheet */
  onClose: () => void;
  /** Sheet title */
  title?: string;
  /** Sheet content */
  children: ReactNode;
  /** Height of the sheet content area */
  height?: number;
}

const BottomSheet: React.FC<BottomSheetProps> = React.memo(({
  visible,
  onClose,
  title,
  children,
  height = 300,
}) => {
  const { colors } = useTheme();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className="flex-1 justify-end"
        style={{ backgroundColor: colors.scrim + '80' }}
        onPress={onClose}
      >
        <Pressable
          className="rounded-t-xl"
          style={{ backgroundColor: colors.surfaceContainerHigh, maxHeight: height + 80 }}
          onPress={(e) => e.stopPropagation()}
        >
          <View className="items-center pt-3 pb-1">
            <View className="h-1 w-10 rounded-full" style={{ backgroundColor: colors.outlineVariant }} />
          </View>

          {title ? (
            <View className="px-6 pb-3 border-b" style={{ borderColor: colors.outlineVariant }}>
              <Text className="text-title-md text-center" style={{ color: colors.onSurface }}>
                {title}
              </Text>
            </View>
          ) : null}

          <ScrollView
            style={{ maxHeight: height }}
            contentContainerClassName="p-4"
          >
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </RNModal>
  );
});

// ============================================================================
// Named exports
// ============================================================================

export { Modal, BottomSheet };
export default Modal;
