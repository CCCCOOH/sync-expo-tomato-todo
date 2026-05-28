/**
 * Notification module type definitions.
 *
 * Defines data structures and service interfaces for the notification module.
 * Phase 1 covers local notifications and haptic vibration.
 * Phase 2 will add IForegroundService.
 */

// ============================================================================
// Data types
// ============================================================================

/** Data payload attached to timer notifications and foreground service updates. */
export interface TimerNotificationData {
  /** Name of the task being timed. */
  taskName: string;
  /** Seconds remaining in the current timer segment. */
  remainingSeconds: number;
  /** Completion progress from 0.0 (just started) to 1.0 (finished). */
  progress: number;
  /** Current phase of the timer cycle. */
  phase: 'focus' | 'rest';
}

/** Pre-defined vibration patterns for tactile feedback. */
export type VibrationPattern = 'short' | 'long' | 'double';

// ============================================================================
// Service interfaces
// ============================================================================

/** Service that wraps expo-notifications for local notification scheduling. */
export interface INotificationService {
  /**
   * Schedule a local notification to fire after a delay.
   * @param title Notification title.
   * @param body Notification body text.
   * @param delayMs Delay in milliseconds before the notification fires.
   * @returns The notification identifier string.
   */
  schedule(title: string, body: string, delayMs: number): Promise<string>;

  /**
   * Present a notification immediately.
   * @param title Notification title.
   * @param body Notification body text.
   * @returns The notification identifier string.
   */
  showNow(title: string, body: string): Promise<string>;

  /**
   * Cancel a previously scheduled notification.
   * @param notificationId The notification identifier to cancel.
   */
  cancel(notificationId: string): Promise<void>;

  /** Cancel all pending scheduled notifications. */
  cancelAll(): Promise<void>;

  /**
   * Initialise Android notification channels.
   * No-op on iOS.
   */
  setupChannels(): Promise<void>;
}

/** Service that wraps expo-haptics for tactile vibration feedback. */
export interface IVibrationService {
  /**
   * Trigger a haptic vibration pattern.
   * @param pattern The vibration pattern to play.
   */
  vibrate(pattern: VibrationPattern): Promise<void>;
}

/**
 * Service that manages the Android foreground service for timer display.
 * (Implemented in Phase 2.)
 */
export interface IForegroundService {
  /**
   * Start the foreground service with a persistent notification.
   * @param data Timer data to display in the notification.
   * @returns The notification identifier string.
   */
  start(data: TimerNotificationData): Promise<string>;

  /**
   * Update the foreground service notification content.
   * @param notificationId The notification identifier to update.
   * @param data Updated timer data.
   */
  update(notificationId: string, data: TimerNotificationData): Promise<void>;

  /**
   * Stop the foreground service and remove its notification.
   * @param notificationId The notification identifier to remove.
   */
  stop(notificationId: string): Promise<void>;
}
