/**
 * ForegroundService — manages a single persistent Android notification that
 * displays live timer countdown when the app is in the background.
 *
 * Uses the "timer-focus" channel which is configured with no vibration
 * (VibrationService handles haptic feedback explicitly). Updates every second
 * for real-time countdown display.
 *
 * No-op on iOS.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { TimerNotificationData } from './types';

/** Update every second for real-time countdown display */
const UPDATE_INTERVAL_MS = 1000;

export class ForegroundService {
  private lastUpdateTime = 0;
  private notificationId: string | null = null;
  private active = false;

  get isActive(): boolean {
    return this.active;
  }

  async start(data: TimerNotificationData): Promise<void> {
    if (Platform.OS !== 'android') return;

    if (this.notificationId) {
      await Notifications.dismissNotificationAsync(this.notificationId).catch(() => {});
    }

    this.notificationId = await this.show(data);
    this.lastUpdateTime = Date.now();
    this.active = true;
  }

  async update(data: TimerNotificationData): Promise<void> {
    if (Platform.OS !== 'android') return;
    if (!this.active) return;

    const now = Date.now();
    if (now - this.lastUpdateTime < UPDATE_INTERVAL_MS) return;
    this.lastUpdateTime = now;

    if (this.notificationId) {
      await Notifications.dismissNotificationAsync(this.notificationId).catch(() => {});
    }
    this.notificationId = await this.show(data);
  }

  async stop(): Promise<void> {
    if (Platform.OS !== 'android') return;

    this.active = false;
    if (this.notificationId) {
      await Notifications.dismissNotificationAsync(this.notificationId).catch(() => {});
      this.notificationId = null;
    }
    this.lastUpdateTime = 0;
  }

  private async show(data: TimerNotificationData): Promise<string> {
    const minutes = Math.floor(data.remainingSeconds / 60);
    const seconds = Math.floor(data.remainingSeconds % 60);
    const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const phaseLabel = data.phase === 'focus' ? '专注中' : '休息中';

    return Notifications.scheduleNotificationAsync({
      content: {
        title: `${phaseLabel} · ${timeStr}`,
        body: data.taskName || '未选择任务',
        data: data as unknown as Record<string, unknown>,
        sticky: true,
        autoDismiss: false,
        sound: false,
      },
      trigger: null,
    });
  }
}
