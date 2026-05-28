/**
 * VibrationService unit tests.
 *
 * Covers: vibrate('short'), vibrate('long'), vibrate('double').
 * All expo-haptics calls are mocked.
 */

import type { IVibrationService } from '../types';
import { VibrationService } from '../vibration.service';

// ---------------------------------------------------------------------------
// Mock expo-haptics
// ---------------------------------------------------------------------------

const mockNotificationAsync = jest.fn().mockResolvedValue(undefined);
const mockImpactAsync = jest.fn().mockResolvedValue(undefined);

jest.mock('expo-haptics', () => ({
  notificationAsync: (...args: unknown[]) => mockNotificationAsync(...args),
  impactAsync: (...args: unknown[]) => mockImpactAsync(...args),
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
    Soft: 'soft',
    Rigid: 'rigid',
  },
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('VibrationService', () => {
  let service: IVibrationService;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
    service = new VibrationService();
  });

  // ------------------------------------------------------------------
  // vibrate('short')
  // ------------------------------------------------------------------

  describe("vibrate('short')", () => {
    it('calls notificationAsync with Success', async () => {
      await service.vibrate('short');

      expect(mockNotificationAsync).toHaveBeenCalledTimes(1);
      expect(mockNotificationAsync).toHaveBeenCalledWith('success');
    });

    it('does NOT trigger an impact', async () => {
      await service.vibrate('short');

      expect(mockImpactAsync).not.toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // vibrate('long')
  // ------------------------------------------------------------------

  describe("vibrate('long')", () => {
    it('calls notificationAsync with Warning', async () => {
      await service.vibrate('long');

      expect(mockNotificationAsync).toHaveBeenCalledTimes(1);
      expect(mockNotificationAsync).toHaveBeenCalledWith('warning');
    });

    it('calls impactAsync with Heavy after the notification feedback', async () => {
      await service.vibrate('long');

      expect(mockImpactAsync).toHaveBeenCalledTimes(1);
      expect(mockImpactAsync).toHaveBeenCalledWith('heavy');
    });

    it('calls notificationAsync before impactAsync', async () => {
      await service.vibrate('long');

      const notificationCallOrder =
        mockNotificationAsync.mock.invocationCallOrder[0];
      const impactCallOrder = mockImpactAsync.mock.invocationCallOrder[0];

      expect(notificationCallOrder).toBeLessThan(impactCallOrder);
    });
  });

  // ------------------------------------------------------------------
  // vibrate('double')
  // ------------------------------------------------------------------

  describe("vibrate('double')", () => {
    it('calls notificationAsync twice with Success', async () => {
      jest.useFakeTimers();

      const promise = service.vibrate('double');

      // Advance past the first async call
      await jest.advanceTimersByTimeAsync(0);

      // Advance past the 200ms timeout
      await jest.advanceTimersByTimeAsync(200);

      // Let all remaining microtasks settle
      await promise;

      expect(mockNotificationAsync).toHaveBeenCalledTimes(2);
      expect(mockNotificationAsync).toHaveBeenNthCalledWith(1, 'success');
      expect(mockNotificationAsync).toHaveBeenNthCalledWith(2, 'success');

      jest.useRealTimers();
    });

    it('has a 200 ms gap between the two haptics', async () => {
      jest.useFakeTimers();

      const promise = service.vibrate('double');

      // First async call
      await jest.advanceTimersByTimeAsync(0);

      // At this point only the first call should have happened
      expect(mockNotificationAsync).toHaveBeenCalledTimes(1);

      // Advance 200 ms to fire the setTimeout
      await jest.advanceTimersByTimeAsync(200);

      // Now settle the second async call
      await promise;

      expect(mockNotificationAsync).toHaveBeenCalledTimes(2);

      jest.useRealTimers();
    });

    it('does NOT trigger an impact', async () => {
      jest.useFakeTimers();

      const promise = service.vibrate('double');
      await jest.advanceTimersByTimeAsync(0);
      await jest.advanceTimersByTimeAsync(200);
      await promise;

      expect(mockImpactAsync).not.toHaveBeenCalled();

      jest.useRealTimers();
    });
  });

  // ------------------------------------------------------------------
  // Edge cases
  // ------------------------------------------------------------------

  describe('edge cases', () => {
    it('can be called multiple times in sequence', async () => {
      await service.vibrate('short');
      await service.vibrate('short');
      await service.vibrate('short');

      expect(mockNotificationAsync).toHaveBeenCalledTimes(3);
    });

    it('can switch patterns between calls', async () => {
      await service.vibrate('short');
      await service.vibrate('long');
      await service.vibrate('short');

      expect(mockNotificationAsync).toHaveBeenCalledTimes(3);
      // Long should also trigger impact
      expect(mockImpactAsync).toHaveBeenCalledTimes(1);
    });
  });
});
