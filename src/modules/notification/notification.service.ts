/**
 * NotificationService — wraps expo-notifications for local notification
 * scheduling, immediate presentation, cancellation, and Android channel setup.
 *
 * Phase 1 implementation. Does NOT include foreground service support.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { INotificationService } from './types';

export class NotificationService implements INotificationService {
  /**
   * Schedule a local notification to fire after a given delay.
   *
   * Uses the time-interval trigger so the notification is delivered
   * relative to the scheduling time regardless of app foreground/background
   * state.
   */
  async schedule(
    title: string,
    body: string,
    delayMs: number,
  ): Promise<string> {
    const seconds = Math.round(delayMs / 1000);

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
      },
    });

    return identifier;
  }

  /**
   * Present a notification immediately (even in foreground).
   *
   * Uses scheduleNotificationAsync with trigger: null, which causes the
   * notification to be delivered immediately.
   */
  async showNow(title: string, body: string): Promise<string> {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
      },
      trigger: null,
    });

    return identifier;
  }

  /**
   * Cancel a single scheduled notification by identifier.
   */
  async cancel(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }

  /**
   * Cancel all pending scheduled notifications.
   */
  async cancelAll(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  /**
   * Initialise the three Android notification channels:
   *
   *  - timer-focus    — MAX importance, used for the foreground service
   *  - timer-reminder — DEFAULT importance, used for timer alerts
   *  - rest-reminder  — DEFAULT importance, used for rest-break alerts
   *
   * This is a no-op on iOS.
   */
  async setupChannels(): Promise<void> {
    if (Platform.OS !== 'android') return;

    // Channel 1: timer foreground display — MAX importance so it's visible, but no vibration
    // (VibrationService handles all haptic feedback explicitly)
    await Notifications.setNotificationChannelAsync('timer-focus', {
      name: 'Timer Focus',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: null,
      lightColor: '#FF9500',
    });

    // Channel 2: timer completion reminders
    await Notifications.setNotificationChannelAsync('timer-reminder', {
      name: 'Timer Reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 100, 100, 100],
    });

    // Channel 3: rest break reminders
    await Notifications.setNotificationChannelAsync('rest-reminder', {
      name: 'Rest Reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 100, 100, 100],
    });
  }
}
