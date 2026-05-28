/**
 * Tests for TimerEngine.
 *
 * Uses jest.useFakeTimers() to control time precisely.
 * Covers all state transitions, tick callbacks, pause/resume,
 * abandon, and recoverFromBackground.
 */

import { TimerEngine, TimerState } from '../timer-engine';

describe('TimerEngine', () => {
  let engine: TimerEngine;

  beforeEach(() => {
    jest.useFakeTimers();
    engine = new TimerEngine();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ==========================================================================
  // Initial state
  // ==========================================================================

  describe('initial state', () => {
    it('should be IDLE on creation', () => {
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should have remaining 0 on creation', () => {
      expect(engine.getRemaining()).toBe(0);
    });
  });

  // ==========================================================================
  // start
  // ==========================================================================

  describe('start', () => {
    it('should transition from IDLE to RUNNING', () => {
      engine.start(10);
      expect(engine.getState()).toBe(TimerState.RUNNING);
    });

    it('should set remaining to the duration', () => {
      engine.start(10);
      expect(engine.getRemaining()).toBeCloseTo(10, 0);
    });

    it('should not restart if already RUNNING', () => {
      engine.start(10);
      engine.start(20);
      // Remaining should still be ~10, not 20
      expect(engine.getRemaining()).toBeCloseTo(10, 0);
      expect(engine.getState()).toBe(TimerState.RUNNING);
    });
  });

  // ==========================================================================
  // Tick callbacks
  // ==========================================================================

  describe('onTick', () => {
    it('should fire tick callbacks at approximately 200ms intervals', () => {
      const onTick = jest.fn();
      engine.start(10);
      engine.onTick(onTick);

      // Advance by 1 second (5 ticks at 200ms)
      jest.advanceTimersByTime(1000);

      // Should have been called ~5 times
      expect(onTick.mock.calls.length).toBeGreaterThanOrEqual(4);
      expect(onTick.mock.calls.length).toBeLessThanOrEqual(6);
    });

    it('should provide remaining and elapsed in the payload', () => {
      const payloads: Array<{ remaining: number; elapsed: number }> = [];
      engine.start(10);
      engine.onTick((p) => payloads.push(p));

      jest.advanceTimersByTime(200);
      expect(payloads.length).toBe(1);
      expect(payloads[0].remaining).toBeLessThan(10);
      expect(payloads[0].elapsed).toBeGreaterThan(0);
      expect(payloads[0].remaining + payloads[0].elapsed).toBeCloseTo(10, 0);
    });

    it('should allow unsubscribing from tick', () => {
      const onTick = jest.fn();
      engine.start(10);
      const unsubscribe = engine.onTick(onTick);

      jest.advanceTimersByTime(400);
      const callCountBefore = onTick.mock.calls.length;

      unsubscribe();
      jest.advanceTimersByTime(1000);

      // No more calls after unsubscribe
      expect(onTick.mock.calls.length).toBe(callCountBefore);
    });

    it('should not fire tick callbacks when paused', () => {
      const onTick = jest.fn();
      engine.start(10);
      engine.onTick(onTick);

      jest.advanceTimersByTime(1000);
      engine.pause();
      const callCount = onTick.mock.calls.length;

      jest.advanceTimersByTime(5000);
      expect(onTick.mock.calls.length).toBe(callCount);
    });
  });

  // ==========================================================================
  // onComplete
  // ==========================================================================

  describe('onComplete', () => {
    it('should fire complete callback when remaining reaches 0', () => {
      const onComplete = jest.fn();
      engine.start(1); // 1 second duration
      engine.onComplete(onComplete);

      jest.advanceTimersByTime(1100); // past the duration

      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(engine.getState()).toBe(TimerState.COMPLETED);
    });

    it('should transition to COMPLETED state', () => {
      engine.start(0.5);
      jest.advanceTimersByTime(600);
      expect(engine.getState()).toBe(TimerState.COMPLETED);
    });

    it('should not fire complete callback after unsubscribing', () => {
      const onComplete = jest.fn();
      engine.start(1);

      const unsubscribe = engine.onComplete(onComplete);
      unsubscribe();

      jest.advanceTimersByTime(1100);
      expect(onComplete).not.toHaveBeenCalled();
    });

    it('should stop tick callbacks after completion', () => {
      const onTick = jest.fn();
      engine.start(0.5);
      engine.onTick(onTick);

      jest.advanceTimersByTime(600);
      const tickCount = onTick.mock.calls.length;

      // Advance further — no more ticks
      jest.advanceTimersByTime(2000);
      expect(onTick.mock.calls.length).toBe(tickCount);
    });
  });

  // ==========================================================================
  // pause / resume
  // ==========================================================================

  describe('pause', () => {
    it('should transition from RUNNING to PAUSED', () => {
      engine.start(10);
      engine.pause();
      expect(engine.getState()).toBe(TimerState.PAUSED);
    });

    it('should preserve remaining time after pause', () => {
      engine.start(10);
      jest.advanceTimersByTime(3000); // 3 seconds elapsed
      engine.pause();

      const remaining = engine.getRemaining();
      expect(remaining).toBeCloseTo(7, 0); // ~7 seconds remaining
      expect(remaining).toBeGreaterThan(0);
    });

    it('should not change remaining after being paused', () => {
      engine.start(10);
      jest.advanceTimersByTime(3000);
      engine.pause();

      const remaining1 = engine.getRemaining();
      jest.advanceTimersByTime(10000); // lots of time, but paused
      const remaining2 = engine.getRemaining();

      expect(remaining2).toBe(remaining1);
    });

    it('should do nothing if already PAUSED', () => {
      engine.start(10);
      engine.pause();
      const remaining = engine.getRemaining();
      engine.pause(); // second pause — no-op
      expect(engine.getState()).toBe(TimerState.PAUSED);
      expect(engine.getRemaining()).toBe(remaining);
    });

    it('should do nothing if IDLE', () => {
      engine.pause();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });
  });

  describe('resume', () => {
    it('should transition from PAUSED to RUNNING', () => {
      engine.start(10);
      engine.pause();
      engine.resume();
      expect(engine.getState()).toBe(TimerState.RUNNING);
    });

    it('should continue decrementing from where it was paused', () => {
      engine.start(10);
      jest.advanceTimersByTime(3000); // 7s remaining
      engine.pause();

      engine.resume();
      jest.advanceTimersByTime(2000); // 5s remaining

      expect(engine.getRemaining()).toBeCloseTo(5, 0);
    });

    it('should do nothing if not PAUSED', () => {
      engine.resume(); // IDLE — no-op
      expect(engine.getState()).toBe(TimerState.IDLE);

      engine.start(10);
      engine.resume(); // RUNNING — no-op
      expect(engine.getState()).toBe(TimerState.RUNNING);
    });
  });

  describe('pause/resume cycle', () => {
    it('should correctly handle multiple pause/resume cycles', () => {
      const onComplete = jest.fn();
      engine.onComplete(onComplete);
      engine.start(10);

      // Run 2s, pause
      jest.advanceTimersByTime(2000);
      engine.pause();
      expect(engine.getRemaining()).toBeCloseTo(8, 0);

      // Resume, run 3s, pause
      engine.resume();
      jest.advanceTimersByTime(3000);
      engine.pause();
      expect(engine.getRemaining()).toBeCloseTo(5, 0);

      // Resume, run 5s — should complete
      engine.resume();
      jest.advanceTimersByTime(5100);
      expect(engine.getState()).toBe(TimerState.COMPLETED);
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('should preserve remaining exactly across pause/resume', () => {
      engine.start(10);
      jest.advanceTimersByTime(1);
      engine.pause();
      const remaining = engine.getRemaining();

      engine.resume();
      expect(engine.getRemaining()).toBeCloseTo(remaining, 1);
      expect(engine.getState()).toBe(TimerState.RUNNING);
    });
  });

  // ==========================================================================
  // abandon
  // ==========================================================================

  describe('abandon', () => {
    it('should transition to IDLE from RUNNING', () => {
      engine.start(10);
      engine.abandon();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should transition to IDLE from PAUSED', () => {
      engine.start(10);
      engine.pause();
      engine.abandon();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should transition to IDLE from COMPLETED', () => {
      engine.start(0.5);
      jest.advanceTimersByTime(600);
      expect(engine.getState()).toBe(TimerState.COMPLETED);
      engine.abandon();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should do nothing if already IDLE', () => {
      engine.abandon();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should reset remaining to 0', () => {
      engine.start(10);
      engine.abandon();
      expect(engine.getRemaining()).toBe(0);
    });

    it('should stop tick callbacks after abandon', () => {
      const onTick = jest.fn();
      engine.start(10);
      engine.onTick(onTick);

      jest.advanceTimersByTime(1000);
      engine.abandon();
      const callCount = onTick.mock.calls.length;

      jest.advanceTimersByTime(5000);
      expect(onTick.mock.calls.length).toBe(callCount);
    });
  });

  // ==========================================================================
  // recoverFromBackground
  // ==========================================================================

  describe('recoverFromBackground', () => {
    it('should not affect IDLE state', () => {
      engine.recoverFromBackground();
      expect(engine.getState()).toBe(TimerState.IDLE);
    });

    it('should not affect PAUSED state', () => {
      engine.start(10);
      engine.pause();
      engine.recoverFromBackground();
      expect(engine.getState()).toBe(TimerState.PAUSED);
    });

    it('should complete if time has elapsed past the end', () => {
      const onComplete = jest.fn();
      engine.start(10); // 10 second timer
      engine.onComplete(onComplete);

      // Simulate 15 seconds passing (e.g. background time)
      jest.advanceTimersByTime(15000);
      engine.recoverFromBackground();

      expect(engine.getState()).toBe(TimerState.COMPLETED);
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('should keep running if time has not elapsed past the end', () => {
      engine.start(10);
      jest.advanceTimersByTime(3000); // only 3 seconds

      engine.recoverFromBackground();
      expect(engine.getState()).toBe(TimerState.RUNNING);
      expect(engine.getRemaining()).toBeCloseTo(7, 0);
    });

    it('should continue ticking after recovery', () => {
      engine.start(10);
      jest.advanceTimersByTime(3000);
      engine.recoverFromBackground();
      expect(engine.getState()).toBe(TimerState.RUNNING);

      // Should continue ticking normally
      const onTick = jest.fn();
      engine.onTick(onTick);
      jest.advanceTimersByTime(1000);
      expect(onTick.mock.calls.length).toBeGreaterThanOrEqual(4);
    });
  });

  // ==========================================================================
  // Edge cases
  // ==========================================================================

  describe('edge cases', () => {
    it('should handle zero duration', () => {
      const onComplete = jest.fn();
      engine.onComplete(onComplete);
      engine.start(0);

      // Need at least 200ms for the first setInterval tick to fire
      jest.advanceTimersByTime(300);

      expect(engine.getState()).toBe(TimerState.COMPLETED);
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('should handle multiple start/abandon cycles', () => {
      for (let i = 0; i < 5; i++) {
        engine.start(5);
        expect(engine.getState()).toBe(TimerState.RUNNING);
        engine.abandon();
        expect(engine.getState()).toBe(TimerState.IDLE);
      }
    });

    it('should not fire complete callback if abandoned before completion', () => {
      const onComplete = jest.fn();
      engine.onComplete(onComplete);
      engine.start(10);

      jest.advanceTimersByTime(3000);
      engine.abandon();

      expect(onComplete).not.toHaveBeenCalled();
    });

    it('should prevent start from RUNNING state but allow after abandon', () => {
      engine.start(10);
      const remaining1 = engine.getRemaining();
      engine.start(20); // should be ignored
      expect(engine.getRemaining()).toBeCloseTo(remaining1, 0);

      engine.abandon();
      engine.start(5);
      expect(engine.getState()).toBe(TimerState.RUNNING);
      expect(engine.getRemaining()).toBeCloseTo(5, 0);
    });
  });
});
