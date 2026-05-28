/**
 * NotificationService unit tests.
 *
 * Covers: schedule, showNow, cancel, cancelAll, setupChannels (Android / iOS).
 * All expo-notifications calls are mocked. react-native Platform is spied on
 * so we can test both Android and iOS channel setup paths without breaking
 * the jest-expo / nativewind module chain.
 */

import { Platform } from 'react-native';
import type { INotificationService } from '../types';
import { NotificationService } from '../notification.service';

// ---------------------------------------------------------------------------
// Mock expo-notifications
// ---------------------------------------------------------------------------

const mockScheduleNotificationAsync = jest
  .fn()
  .mockResolvedValue('notif-scheduled-1');
const mockCancelScheduledNotificationAsync = jest.fn();
const mockCancelAllScheduledNotificationsAsync = jest.fn();
const mockSetNotificationChannelAsync = jest.fn();

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: (...args: unknown[]) =>
    mockScheduleNotificationAsync(...args),
  cancelScheduledNotificationAsync: (...args: unknown[]) =>
    mockCancelScheduledNotificationAsync(...args),
  cancelAllScheduledNotificationsAsync: (...args: unknown[]) =>
    mockCancelAllScheduledNotificationsAsync(...args),
  setNotificationChannelAsync: (...args: unknown[]) =>
    mockSetNotificationChannelAsync(...args),
  SchedulableTriggerInputTypes: {
    TIME_INTERVAL: 'timeInterval',
  },
  AndroidImportance: {
    DEFAULT: 5,
    MAX: 7,
  },
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('NotificationService', () => {
  let service: INotificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NotificationService();
  });

  // ------------------------------------------------------------------
  // schedule
  // ------------------------------------------------------------------

  describe('schedule', () => {
    it('calls scheduleNotificationAsync with the correct content', async () => {
      await service.schedule('Test Title', 'Test Body', 5000);

      expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
      const callArgs = mockScheduleNotificationAsync.mock.calls[0][0];

      expect(callArgs.content.title).toBe('Test Title');
      expect(callArgs.content.body).toBe('Test Body');
    });

    it('passes a time-interval trigger matching the delay', async () => {
      await service.schedule('A', 'B', 30000);

      const callArgs = mockScheduleNotificationAsync.mock.calls[0][0];
      expect(callArgs.trigger.type).toBe('timeInterval');
      expect(callArgs.trigger.seconds).toBe(30);
    });

    it('rounds delayMs to the nearest second', async () => {
      await service.schedule('A', 'B', 1499);
      expect(
        mockScheduleNotificationAsync.mock.calls[0][0].trigger.seconds,
      ).toBe(1);

      jest.clearAllMocks();

      await service.schedule('A', 'B', 1500);
      expect(
        mockScheduleNotificationAsync.mock.calls[0][0].trigger.seconds,
      ).toBe(2);
    });

    it('returns the notification identifier', async () => {
      const id = await service.schedule('A', 'B', 1000);
      expect(id).toBe('notif-scheduled-1');
    });

    it('handles zero delay', async () => {
      await service.schedule('A', 'B', 0);

      const callArgs = mockScheduleNotificationAsync.mock.calls[0][0];
      expect(callArgs.trigger.seconds).toBe(0);
    });
  });

  // ------------------------------------------------------------------
  // showNow
  // ------------------------------------------------------------------

  describe('showNow', () => {
    it('calls scheduleNotificationAsync with trigger: null', async () => {
      await service.showNow('Immediate Title', 'Immediate Body');

      expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
      const callArgs = mockScheduleNotificationAsync.mock.calls[0][0];

      expect(callArgs.content.title).toBe('Immediate Title');
      expect(callArgs.content.body).toBe('Immediate Body');
      expect(callArgs.trigger).toBeNull();
    });

    it('returns the notification identifier', async () => {
      const id = await service.showNow('A', 'B');
      expect(id).toBe('notif-scheduled-1');
    });
  });

  // ------------------------------------------------------------------
  // cancel
  // ------------------------------------------------------------------

  describe('cancel', () => {
    it('calls cancelScheduledNotificationAsync with the provided id', async () => {
      await service.cancel('some-notif-id');

      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'some-notif-id',
      );
    });

    it('can be called multiple times for different ids', async () => {
      await service.cancel('id-1');
      await service.cancel('id-2');
      await service.cancel('id-3');

      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(3);
    });
  });

  // ------------------------------------------------------------------
  // cancelAll
  // ------------------------------------------------------------------

  describe('cancelAll', () => {
    it('calls cancelAllScheduledNotificationsAsync', async () => {
      await service.cancelAll();

      expect(mockCancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    });

    it('does not call the single-cancel method', async () => {
      await service.cancelAll();

      expect(mockCancelScheduledNotificationAsync).not.toHaveBeenCalled();
    });
  });

  // ------------------------------------------------------------------
  // setupChannels
  // ------------------------------------------------------------------
  //
  // Platform.OS defaults to 'ios' in the jest-expo test environment.
  // We override it to 'android' for the Android-specific tests and
  // leave it as 'ios' for the no-op test.

  describe('setupChannels', () => {
    describe('on Android', () => {
      let originalOSDescriptor: PropertyDescriptor | undefined;

      beforeEach(() => {
        // Override Platform.OS to 'android'
        originalOSDescriptor = Object.getOwnPropertyDescriptor(
          Platform,
          'OS',
        );
        Object.defineProperty(Platform, 'OS', {
          get: () => 'android',
          configurable: true,
        });
      });

      afterEach(() => {
        // Restore original OS descriptor
        if (originalOSDescriptor) {
          Object.defineProperty(Platform, 'OS', originalOSDescriptor);
        }
      });

      it('sets up three notification channels', async () => {
        await service.setupChannels();

        expect(mockSetNotificationChannelAsync).toHaveBeenCalledTimes(3);

        const channels = mockSetNotificationChannelAsync.mock.calls.map(
          (call) => call[0] as string,
        );
        expect(channels).toEqual([
          'timer-focus',
          'timer-reminder',
          'rest-reminder',
        ]);
      });

      it('creates timer-focus channel with MAX importance (7)', async () => {
        await service.setupChannels();

        const focusCall = mockSetNotificationChannelAsync.mock.calls[0];
        expect(focusCall[0]).toBe('timer-focus');
        expect((focusCall[1] as Record<string, unknown>).importance).toBe(7);
      });

      it('creates timer-reminder channel with DEFAULT importance (5)', async () => {
        await service.setupChannels();

        const reminderCall = mockSetNotificationChannelAsync.mock.calls[1];
        expect(reminderCall[0]).toBe('timer-reminder');
        expect((reminderCall[1] as Record<string, unknown>).importance).toBe(5);
      });

      it('creates rest-reminder channel with DEFAULT importance (5)', async () => {
        await service.setupChannels();

        const restCall = mockSetNotificationChannelAsync.mock.calls[2];
        expect(restCall[0]).toBe('rest-reminder');
        expect((restCall[1] as Record<string, unknown>).importance).toBe(5);
      });

      it('sets vibration pattern and light color on timer-focus', async () => {
        await service.setupChannels();

        const focusCall = mockSetNotificationChannelAsync.mock.calls[0];
        const config = focusCall[1] as Record<string, unknown>;
        expect(config.name).toBe('Timer Focus');
        expect(config.vibrationPattern).toBeDefined();
        expect(config.lightColor).toBe('#FF9500');
      });
    });

    describe('on iOS', () => {
      it('is a no-op (does not call setNotificationChannelAsync)', async () => {
        // Platform.OS defaults to 'ios' in jest-expo
        await service.setupChannels();

        expect(mockSetNotificationChannelAsync).not.toHaveBeenCalled();
      });
    });
  });
});
