/**
 * Confirmation dialog hook.
 *
 * Provides a unified API for showing confirmation dialogs for
 * dangerous operations. Uses React Context to provide global
 * confirmation capability (see DETAILED_DESIGN.md section 11).
 *
 * The ConfirmProvider component lives in:
 *   src/components/confirmation/ConfirmProvider.tsx
 */

import { createContext, useContext } from 'react';

// ============================================================================
// Types
// ============================================================================

export type ConfirmType =
  | 'delete-task'
  | 'batch-delete-tasks'
  | 'delete-category'
  | 'delete-session'
  | 'clear-all-data'
  | 'import-replace'
  | 'abandon-timer'
  | 'end-focus-early'
  | 'end-focus-too-short'
  | 'end-queue-focus-early'
  | 'end-queue-focus-too-short'
  | 'focus-complete-rest'
  | 'rest-complete';

export type ConfirmResult = 'confirm' | 'cancel' | 'secondary';

export interface ConfirmConfig {
  title: string;
  message: string;
  confirmLabel?: string; // default: "确定"
  cancelLabel?: string; // default: "取消"
  destructive?: boolean; // default: false; true = red confirm button
  /** When set, shows a third button for the secondary action */
  secondaryLabel?: string;
  secondaryDestructive?: boolean;
}

// ============================================================================
// Confirm message templates
// ============================================================================

export const CONFIRM_MESSAGES: Record<
  ConfirmType,
  (context?: Record<string, string>) => ConfirmConfig
> = {
  'delete-task': (ctx) => ({
    title: '删除任务',
    message: `确定要删除任务「${ctx?.name ?? ''}」吗？该任务的所有专注记录将保留但失去关联。`,
    confirmLabel: '删除',
    destructive: true,
  }),
  'batch-delete-tasks': (ctx) => ({
    title: '批量删除任务',
    message: `确定要删除选中的 ${ctx?.count ?? ''} 个任务吗？该任务的所有专注记录将保留但失去关联。`,
    confirmLabel: '删除',
    destructive: true,
  }),
  'delete-category': (ctx) => ({
    title: '删除分类',
    message: `确定要删除分类「${ctx?.name ?? ''}」吗？分类下的任务将移至「未分类」。`,
    confirmLabel: '删除',
    destructive: true,
  }),
  'delete-session': () => ({
    title: '删除记录',
    message: '确定要删除这条专注记录吗？此操作不可撤销。',
    confirmLabel: '删除',
    destructive: true,
  }),
  'clear-all-data': () => ({
    title: '清空数据',
    message: '确定要清空所有数据吗？此操作不可撤销。建议先导出备份。',
    confirmLabel: '清空',
    destructive: true,
  }),
  'import-replace': () => ({
    title: '覆盖数据',
    message: '导入将覆盖现有数据，此操作不可撤销。确定继续吗？',
    confirmLabel: '覆盖',
    destructive: true,
  }),
  'abandon-timer': () => ({
    title: '放弃计时',
    message: '确定要放弃当前专注计时吗？计时进度将丢失。',
    confirmLabel: '放弃',
    destructive: true,
  }),
  'end-focus-early': () => ({
    title: '提前结束专注',
    message: '当前专注计时尚未完成。请选择：',
    confirmLabel: '进入休息',
    secondaryLabel: '跳过休息',
    cancelLabel: '继续专注',
  }),
  'end-focus-too-short': () => ({
    title: '专注时间过短',
    message: '专注时间不足30秒，提前结束将不会记录本次专注时长。确定要结束吗？',
    confirmLabel: '确定结束',
    destructive: true,
  }),
  'end-queue-focus-early': () => ({
    title: '提前结束专注',
    message: '当前队列任务尚未完成。请选择：',
    confirmLabel: '进入休息',
    secondaryLabel: '跳过，下一个',
    cancelLabel: '继续专注',
  }),
  'end-queue-focus-too-short': () => ({
    title: '专注时间过短',
    message: '专注时间不足30秒，提前结束将不会记录本次专注时长。确定要结束吗？',
    confirmLabel: '确定结束',
    destructive: true,
  }),
  'focus-complete-rest': () => ({
    title: '专注完成',
    message: '专注时间结束，是否进入休息模式？',
    confirmLabel: '进入休息',
    cancelLabel: '稍后再说',
  }),
  'rest-complete': () => ({
    title: '休息完成',
    message: '休息时间结束，准备开始下一个任务吧！',
    confirmLabel: '好的',
  }),
};

// ============================================================================
// Context interface
// ============================================================================

interface ConfirmContextValue {
  confirm: (type: ConfirmType, context?: Record<string, string>) => Promise<ConfirmResult>;
}

export const ConfirmContext = createContext<ConfirmContextValue | null>(null);

// ============================================================================
// Hook
// ============================================================================

export function useConfirm(): ConfirmContextValue {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context;
}
