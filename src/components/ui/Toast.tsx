/**
 * Toast / SnackBar component with Context + Provider pattern.
 *
 * Supports success, error, and info types. Auto-dismisses after 3 seconds.
 * Displays at the bottom of the screen with a slide-up animation.
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import { Animated, View, Text, TouchableOpacity } from 'react-native';

// ============================================================================
// Types
// ============================================================================

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  type: ToastType;
  text: string;
}

interface ToastContextValue {
  /** Show a toast message */
  show: (message: ToastMessage) => void;
  /** Convenience: show success toast */
  showSuccess: (text: string) => void;
  /** Convenience: show error toast */
  showError: (text: string) => void;
  /** Convenience: show info toast */
  showInfo: (text: string) => void;
}

// ============================================================================
// Context
// ============================================================================

const ToastContext = createContext<ToastContextValue | null>(null);

/** Hook to access toast functionality */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// ============================================================================
// Background color by type
// ============================================================================

const BG_COLORS: Record<ToastType, string> = {
  success: '#386A20',
  error: '#B3261E',
  info: '#313033',
};

const ICONS: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
};

// ============================================================================
// Auto-dismiss timeout (ms)
// ============================================================================

const DISMISS_TIMEOUT = 3000;

// ============================================================================
// Provider
// ============================================================================

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [visible, setVisible] = useState(false);
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 100,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setMessage(null);
    });
  }, [translateY, opacity]);

  const doShow = useCallback(
    (msg: ToastMessage) => {
      clearTimer();

      setMessage(msg);
      setVisible(true);

      // Animate in
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss
      timerRef.current = setTimeout(() => {
        hide();
      }, DISMISS_TIMEOUT);
    },
    [clearTimer, translateY, opacity, hide],
  );

  const show = useCallback(
    (msg: ToastMessage) => {
      doShow(msg);
    },
    [doShow],
  );

  const showSuccess = useCallback(
    (text: string) => doShow({ type: 'success', text }),
    [doShow],
  );

  const showError = useCallback(
    (text: string) => doShow({ type: 'error', text }),
    [doShow],
  );

  const showInfo = useCallback(
    (text: string) => doShow({ type: 'info', text }),
    [doShow],
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const value: ToastContextValue = { show, showSuccess, showError, showInfo };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {visible && message ? (
        <Animated.View
          className="absolute bottom-8 left-4 right-4 z-50"
          style={{
            transform: [{ translateY }],
            opacity,
          }}
        >
          <View
            className="rounded-md flex-row items-center px-4 py-3"
            style={{ backgroundColor: BG_COLORS[message.type] }}
          >
            <Text className="text-lg mr-3" style={{ color: '#FFFFFF' }}>
              {ICONS[message.type]}
            </Text>
            <Text className="text-body-md flex-1" style={{ color: '#FFFFFF' }}>
              {message.text}
            </Text>
            <TouchableOpacity
              onPress={hide}
              className="ml-3 p-1"
              accessibilityLabel="Dismiss"
            >
              <Text className="text-lg opacity-70" style={{ color: '#FFFFFF' }}>✕</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export default ToastProvider;
