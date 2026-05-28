/**
 * ConfirmProvider component.
 *
 * React Context provider that manages global confirmation dialog state.
 * Extracted from useConfirm.tsx to keep concerns separated:
 * - ConfirmProvider (this file): UI state management, dialog state context
 * - useConfirm.tsx: hook API, confirm types, message templates
 *
 * See DETAILED_DESIGN.md section 11.
 */

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';
import {
  ConfirmContext,
  CONFIRM_MESSAGES,
  type ConfirmType,
  type ConfirmConfig,
} from '../../hooks/useConfirm';

// ============================================================================
// Types
// ============================================================================

type ConfirmResolve = ((result: 'confirm' | 'cancel' | 'secondary') => void) | null;

interface ConfirmState {
  visible: boolean;
  config: ConfirmConfig;
}

interface ConfirmProviderState {
  state: ConfirmState;
  handleConfirm: () => void;
  handleCancel: () => void;
  handleSecondary: () => void;
}

// ============================================================================
// State context (used by ConfirmDialog to read dialog state and fire callbacks)
// ============================================================================

const ConfirmStateContext = createContext<ConfirmProviderState | null>(null);

export function useConfirmState(): ConfirmProviderState {
  const ctx = useContext(ConfirmStateContext);
  if (!ctx) {
    throw new Error('useConfirmState must be used within a ConfirmProvider');
  }
  return ctx;
}

// ============================================================================
// Provider component
// ============================================================================

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState>({
    visible: false,
    config: { title: '', message: '' },
  });
  // Use ref for resolve to keep callbacks stable (avoid re-renders on every dialog open)
  const resolveRef = useRef<ConfirmResolve>(null);

  const confirm = useCallback(
    (type: ConfirmType, context?: Record<string, string>): Promise<'confirm' | 'cancel' | 'secondary'> => {
      const messageFn = CONFIRM_MESSAGES[type];
      const config = messageFn(context);

      return new Promise<'confirm' | 'cancel' | 'secondary'>((resolve) => {
        resolveRef.current = resolve;
        setState({ visible: true, config });
      });
    },
    [],
  );

  const resolveAndClose = useCallback((result: 'confirm' | 'cancel' | 'secondary') => {
    resolveRef.current?.(result);
    resolveRef.current = null;
    setState({ visible: false, config: { title: '', message: '' } });
  }, []);

  const handleConfirm = useCallback(() => resolveAndClose('confirm'), [resolveAndClose]);
  const handleCancel = useCallback(() => resolveAndClose('cancel'), [resolveAndClose]);
  const handleSecondary = useCallback(() => resolveAndClose('secondary'), [resolveAndClose]);

  const confirmValue = { confirm };
  const stateValue: ConfirmProviderState = { state, handleConfirm, handleCancel, handleSecondary };

  return (
    <ConfirmContext.Provider value={confirmValue}>
      <ConfirmStateContext.Provider value={stateValue}>{children}</ConfirmStateContext.Provider>
    </ConfirmContext.Provider>
  );
}
