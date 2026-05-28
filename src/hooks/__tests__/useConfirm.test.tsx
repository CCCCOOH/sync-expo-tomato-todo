/**
 * useConfirm hook tests.
 *
 * Covers: all 6 confirm types return correct ConfirmConfig,
 * context variable substitution, Promise resolution on confirm/cancel.
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ConfirmProvider, useConfirmState } from '../../components/confirmation/ConfirmProvider';
import { useConfirm } from '../useConfirm';

// ============================================================================
// Test harness component
// ============================================================================

/** Mutable ref to capture the last Promise returned by confirm(). */
const capturedPromise: { current: Promise<'confirm' | 'cancel' | 'secondary'> | null } = { current: null };

function ConfirmHarness() {
  const { confirm } = useConfirm();
  const confirmState = useConfirmState();
  const { state, handleConfirm, handleCancel } = confirmState;
  void confirmState.handleSecondary;

  return (
    <View>
      {/* Triggers for each confirm type */}
      <TouchableOpacity
        testID="trigger-delete-task"
        onPress={() => {
          capturedPromise.current = confirm('delete-task', { name: 'Test Task' });
        }}
      />
      <TouchableOpacity
        testID="trigger-delete-category"
        onPress={() => {
          capturedPromise.current = confirm('delete-category', { name: 'Work' });
        }}
      />
      <TouchableOpacity
        testID="trigger-delete-session"
        onPress={() => {
          capturedPromise.current = confirm('delete-session');
        }}
      />
      <TouchableOpacity
        testID="trigger-clear-all-data"
        onPress={() => {
          capturedPromise.current = confirm('clear-all-data');
        }}
      />
      <TouchableOpacity
        testID="trigger-import-replace"
        onPress={() => {
          capturedPromise.current = confirm('import-replace');
        }}
      />
      <TouchableOpacity
        testID="trigger-abandon-timer"
        onPress={() => {
          capturedPromise.current = confirm('abandon-timer');
        }}
      />

      {/* Dialog state display */}
      <Text testID="dialog-title">{state.config.title}</Text>
      <Text testID="dialog-message">{state.config.message}</Text>
      <Text testID="dialog-confirm-label">{state.config.confirmLabel ?? ''}</Text>
      <Text testID="dialog-cancel-label">{state.config.cancelLabel ?? ''}</Text>
      <Text testID="dialog-destructive">{String(state.config.destructive ?? false)}</Text>

      {/* Action buttons */}
      <TouchableOpacity testID="handle-confirm" onPress={handleConfirm} />
      <TouchableOpacity testID="handle-cancel" onPress={handleCancel} />
    </View>
  );
}

function renderHarness() {
  capturedPromise.current = null;
  return render(
    <ConfirmProvider>
      <ConfirmHarness />
    </ConfirmProvider>,
  );
}

// ============================================================================
// Tests
// ============================================================================

describe('useConfirm', () => {
  beforeEach(() => {
    capturedPromise.current = null;
  });

  // --- Individual confirm types: config correctness ---

  describe('confirm type: delete-task', () => {
    it('returns correct title, message, confirmLabel, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-task'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('删除任务');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '确定要删除任务「Test Task」吗？该任务的所有专注记录将保留但失去关联。',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('删除');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  describe('confirm type: delete-category', () => {
    it('returns correct title, message with context name, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-category'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('删除分类');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '确定要删除分类「Work」吗？分类下的任务将移至「未分类」。',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('删除');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  describe('confirm type: delete-session', () => {
    it('returns correct title, message, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-session'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('删除记录');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '确定要删除这条专注记录吗？此操作不可撤销。',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('删除');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  describe('confirm type: clear-all-data', () => {
    it('returns correct title, message, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-clear-all-data'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('清空数据');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '确定要清空所有数据吗？此操作不可撤销。建议先导出备份。',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('清空');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  describe('confirm type: import-replace', () => {
    it('returns correct title, message, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-import-replace'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('覆盖数据');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '导入将覆盖现有数据，此操作不可撤销。确定继续吗？',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('覆盖');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  describe('confirm type: abandon-timer', () => {
    it('returns correct title, message, and destructive flag', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-abandon-timer'));

      expect(screen.getByTestId('dialog-title').props.children).toBe('放弃计时');
      expect(screen.getByTestId('dialog-message').props.children).toBe(
        '确定要放弃当前专注计时吗？计时进度将丢失。',
      );
      expect(screen.getByTestId('dialog-confirm-label').props.children).toBe('放弃');
      expect(screen.getByTestId('dialog-destructive').props.children).toBe('true');
    });
  });

  // --- Promise resolution ---

  describe('Promise resolution', () => {
    it('resolves with confirm when user confirms', async () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-task'));

      const promise = capturedPromise.current;
      expect(promise).not.toBeNull();

      fireEvent.press(screen.getByTestId('handle-confirm'));

      await expect(promise).resolves.toBe('confirm');
    });

    it('resolves with cancel when user cancels', async () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-abandon-timer'));

      const promise = capturedPromise.current;
      expect(promise).not.toBeNull();

      fireEvent.press(screen.getByTestId('handle-cancel'));

      await expect(promise).resolves.toBe('cancel');
    });

    it('resolves with cancel when cancel is pressed for delete-task', async () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-task'));

      const promise = capturedPromise.current;
      expect(promise).not.toBeNull();

      fireEvent.press(screen.getByTestId('handle-cancel'));

      await expect(promise).resolves.toBe('cancel');
    });
  });

  // --- Default labels ---

  describe('default labels', () => {
    it('uses default cancelLabel (empty = falls back to "取消" in UI) when not specified', () => {
      renderHarness();
      fireEvent.press(screen.getByTestId('trigger-delete-session'));

      // All built-in types specify confirmLabel, but cancelLabel is left undefined
      // The empty string indicates no custom cancelLabel was set
      expect(screen.getByTestId('dialog-cancel-label').props.children).toBe('');
    });
  });
});
