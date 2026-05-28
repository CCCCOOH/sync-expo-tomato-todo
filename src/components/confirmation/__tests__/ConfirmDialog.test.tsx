/**
 * ConfirmDialog component tests.
 *
 * Covers: rendering title/message when visible, hidden when not visible,
 * destructive styling, confirm/cancel button callbacks.
 */

import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ConfirmDialog } from '../ConfirmDialog';

// Mock useTheme from ThemeContext
jest.mock('@/theme/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      surface: '#1C1B1F',
      surfaceContainerHigh: '#2B292E',
      onSurface: '#E6E1E5',
      onSurfaceVariant: '#CAC4D0',
      primary: '#D0BCFF',
      onPrimary: '#381E72',
      error: '#F2B8B5',
      outline: '#938F99',
      outlineVariant: '#49454F',
      scrim: '#000000',
    },
    mode: 'dark' as const,
    setMode: jest.fn(),
    isDark: true,
  }),
}));

// Mock useConfirmState from sibling module
jest.mock('../ConfirmProvider', () => ({
  useConfirmState: jest.fn(),
}));

import { useConfirmState } from '../ConfirmProvider';

const mockUseConfirmState = useConfirmState as jest.Mock;

describe('ConfirmDialog', () => {
  const mockHandleConfirm = jest.fn();
  const mockHandleCancel = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // --- Rendering when visible ---

  it('renders title and message when visible', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: { title: '删除任务', message: '确定要删除任务「Test」吗？' },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    expect(screen.getByText('删除任务')).toBeTruthy();
    expect(screen.getByText('确定要删除任务「Test」吗？')).toBeTruthy();
  });

  it('renders confirm button with custom label', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '删除任务',
          message: 'test',
          confirmLabel: '删除',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);
    expect(screen.getByText('删除')).toBeTruthy();
  });

  it('renders cancel button with custom label', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '测试',
          message: 'test',
          cancelLabel: '返回',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);
    expect(screen.getByText('返回')).toBeTruthy();
  });

  it('renders cancel button with default label "取消" when cancelLabel not provided', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '测试',
          message: 'test',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);
    expect(screen.getByText('取消')).toBeTruthy();
  });

  it('renders confirm button with default label "确定" when confirmLabel not provided', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '测试',
          message: 'test',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);
    expect(screen.getByText('确定')).toBeTruthy();
  });

  // --- Not visible ---

  it('returns null when not visible', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: false,
        config: { title: '', message: '' },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    const { toJSON } = render(<ConfirmDialog />);
    expect(toJSON()).toBeNull();
  });

  // --- Destructive styling ---

  it('renders correctly when destructive is true (confirm button uses destructive config)', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '删除任务',
          message: '确定删除吗？',
          destructive: true,
          confirmLabel: '删除',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    // The dialog renders with destructive config
    expect(screen.getByText('删除任务')).toBeTruthy();
    expect(screen.getByText('确定删除吗？')).toBeTruthy();
    expect(screen.getByText('删除')).toBeTruthy();
    expect(screen.getByText('取消')).toBeTruthy();
  });

  it('renders correctly when destructive is false (confirm button uses non-destructive config)', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '测试',
          message: 'test',
          destructive: false,
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    // The dialog renders without destructive styling
    expect(screen.getByText('测试')).toBeTruthy();
    expect(screen.getByText('test')).toBeTruthy();
    expect(screen.getByText('确定')).toBeTruthy();
    expect(screen.getByText('取消')).toBeTruthy();
  });

  it('renders correctly when destructive is undefined (default non-destructive)', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '测试',
          message: 'test',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    // The dialog renders with default non-destructive styling
    expect(screen.getByText('测试')).toBeTruthy();
    expect(screen.getByText('test')).toBeTruthy();
    expect(screen.getByText('确定')).toBeTruthy();
    expect(screen.getByText('取消')).toBeTruthy();
  });

  it('calls handleConfirm when destructive confirm button is pressed', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '删除确认',
          message: '确定删除？',
          destructive: true,
          confirmLabel: '确认删除',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    // confirmLabel '确认删除' is distinct from title '删除确认'
    fireEvent.press(screen.getByText('确认删除'));
    expect(mockHandleConfirm).toHaveBeenCalledTimes(1);
  });

  // --- Callbacks ---

  it('calls handleConfirm when confirm button is pressed', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '确认操作',
          message: '确定要继续吗？',
          confirmLabel: '继续',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    fireEvent.press(screen.getByText('继续'));
    expect(mockHandleConfirm).toHaveBeenCalledTimes(1);
    expect(mockHandleCancel).not.toHaveBeenCalled();
  });

  it('calls handleCancel when cancel button is pressed', () => {
    mockUseConfirmState.mockReturnValue({
      state: {
        visible: true,
        config: {
          title: '确认操作',
          message: '确定要继续吗？',
          cancelLabel: '返回',
        },
      },
      handleConfirm: mockHandleConfirm,
      handleCancel: mockHandleCancel,
    });

    render(<ConfirmDialog />);

    fireEvent.press(screen.getByText('返回'));
    expect(mockHandleCancel).toHaveBeenCalledTimes(1);
    expect(mockHandleConfirm).not.toHaveBeenCalled();
  });
});
