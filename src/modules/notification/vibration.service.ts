/**
 * VibrationService — wraps expo-haptics for tactile feedback patterns.
 *
 * Provides three pre-defined vibration patterns:
 *  - short  — a single success-tick haptic
 *  - long   — a warning haptic followed by a heavy impact
 *  - double — two short haptics separated by 200 ms
 */

import * as Haptics from 'expo-haptics';
import type { IVibrationService, VibrationPattern } from './types';

export class VibrationService implements IVibrationService {
  /**
   * Trigger a haptic vibration according to the chosen pattern.
   */
  async vibrate(pattern: VibrationPattern): Promise<void> {
    switch (pattern) {
      case 'short':
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        break;

      case 'long':
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;

      case 'double':
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        await new Promise((resolve) => setTimeout(resolve, 200));
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        break;
    }
  }
}
