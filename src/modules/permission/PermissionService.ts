/**
 * PermissionService — unified permission checking and settings navigation.
 *
 * Covers the three permission types needed for background timer functionality:
 *   1. Notifications — required for timer-completion alerts in background
 *   2. Overlay (SYSTEM_ALERT_WINDOW) — required for native floating window
 *
 * Each check returns { granted: boolean, canAskAgain: boolean }.
 * openSettings() navigates to the system permission screen for each type.
 */

import { Platform, Linking, NativeModules } from 'react-native';
import * as Notifications from 'expo-notifications';
import { FloatingTimer } from '@/modules/floating/FloatingTimer';

export interface PermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
}

export interface AllPermissions {
  notification: PermissionStatus;
  overlay: PermissionStatus;
}

export const PermissionService = {
  /** Check notification permission (Android 13+ POST_NOTIFICATIONS). */
  async checkNotifications(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      return { granted: true, canAskAgain: false };
    }
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return {
      granted: status === 'granted',
      canAskAgain: canAskAgain ?? true,
    };
  },

  /** Request notification permission. */
  async requestNotifications(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      return { granted: true, canAskAgain: false };
    }
    const { status, canAskAgain } = await Notifications.requestPermissionsAsync();
    return {
      granted: status === 'granted',
      canAskAgain: canAskAgain ?? true,
    };
  },

  /** Check overlay (悬浮窗) permission. */
  async checkOverlay(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      return { granted: true, canAskAgain: false };
    }
    const granted = await FloatingTimer.hasPermission();
    return { granted, canAskAgain: true };
  },

  /** Open system settings for the app (notifications, overlay, etc. in one place). */
  openAppSettings(): void {
    if (Platform.OS === 'android') {
      // Android: open app-specific settings where user can manage all permissions
      NativeModules.FloatingWindowModule?.openOverlaySettings?.();
      // Also attempt to open main app settings as fallback
      Linking.openSettings().catch(() => {});
    } else {
      Linking.openSettings().catch(() => {});
    }
  },

  /** Open overlay permission settings specifically. */
  openOverlaySettings(): void {
    FloatingTimer.openSettings().catch(() => {
      Linking.openSettings().catch(() => {});
    });
  },

  /** Open notification settings for the app. */
  openNotificationSettings(): void {
    Linking.openSettings().catch(() => {});
  },

  /** Check all permissions and return a summary. */
  async checkAll(): Promise<AllPermissions> {
    const [notification, overlay] = await Promise.all([
      this.checkNotifications(),
      this.checkOverlay(),
    ]);
    return { notification, overlay };
  },

  /** Check if any critical permission is missing. */
  hasMissing(all: AllPermissions): boolean {
    return !all.notification.granted || !all.overlay.granted;
  },

  /** Get list of missing permission labels for display. */
  getMissingLabels(all: AllPermissions): string[] {
    const labels: string[] = [];
    if (!all.notification.granted) labels.push('通知');
    if (!all.overlay.granted) labels.push('悬浮窗');
    return labels;
  },
};
