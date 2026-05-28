/**
 * TimerEngine — pure JavaScript countdown engine.
 *
 * Features:
 * - State machine: IDLE -> RUNNING -> PAUSED / COMPLETED
 * - abandon from any non-IDLE state back to IDLE
 * - High-precision timing via Date.now() diff — eliminates drift
 * - 200ms setInterval refresh rate
 * - Event-based onTick / onComplete subscriptions
 * - recoverFromBackground support
 *
 * This class is framework-agnostic and has zero React / Expo dependencies.
 */

import { TimerState, type TickPayload } from './types';

export { TimerState };

type TickCallback = (payload: TickPayload) => void;
type CompleteCallback = () => void;
type Unsubscribe = () => void;

export class TimerEngine {
  private state: TimerState = TimerState.IDLE;
  private duration: number = 0; // total duration in seconds
  private startTime: number = 0; // Date.now() when started
  private endTime: number = 0; // startTime + duration * 1000
  private remainingAtPause: number = 0; // saved remaining when paused
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private tickCallbacks: TickCallback[] = [];
  private completeCallbacks: CompleteCallback[] = [];

  // ===========================================================================
  // Public API
  // ===========================================================================

  /** Start a countdown for the given duration (seconds). */
  start(duration: number): void {
    if (this.state === TimerState.RUNNING) return;

    this.duration = duration;
    this.startTime = Date.now();
    this.endTime = this.startTime + duration * 1000;
    this.state = TimerState.RUNNING;
    this.startInterval();
  }

  /** Pause the current countdown. Only valid from RUNNING state. */
  pause(): void {
    if (this.state !== TimerState.RUNNING) return;

    const now = Date.now();
    this.remainingAtPause = Math.max(0, (this.endTime - now) / 1000);
    this.clearInterval();
    this.state = TimerState.PAUSED;
  }

  /** Resume a paused countdown. Only valid from PAUSED state. */
  resume(): void {
    if (this.state !== TimerState.PAUSED) return;
    this.start(this.remainingAtPause);
  }

  /** Abandon the current countdown and return to IDLE. */
  abandon(): void {
    if (this.state === TimerState.IDLE) return;

    this.clearInterval();
    this.duration = 0;
    this.startTime = 0;
    this.endTime = 0;
    this.remainingAtPause = 0;
    this.state = TimerState.IDLE;
  }

  /** Get the current remaining time in seconds (drift-free). */
  getRemaining(): number {
    if (this.state === TimerState.RUNNING) {
      const now = Date.now();
      return Math.max(0, (this.endTime - now) / 1000);
    }
    if (this.state === TimerState.PAUSED) {
      return this.remainingAtPause;
    }
    return 0;
  }

  /** Get the current timer state. */
  getState(): TimerState {
    return this.state;
  }

  /**
   * Subscribe to tick events. Called approximately every 200ms while RUNNING.
   * Returns an unsubscribe function.
   */
  onTick(callback: TickCallback): Unsubscribe {
    this.tickCallbacks.push(callback);
    return () => {
      const idx = this.tickCallbacks.indexOf(callback);
      if (idx >= 0) this.tickCallbacks.splice(idx, 1);
    };
  }

  /**
   * Subscribe to the completion event. Called once when remaining reaches 0.
   * Returns an unsubscribe function.
   */
  onComplete(callback: CompleteCallback): Unsubscribe {
    this.completeCallbacks.push(callback);
    return () => {
      const idx = this.completeCallbacks.indexOf(callback);
      if (idx >= 0) this.completeCallbacks.splice(idx, 1);
    };
  }

  /**
   * Recover timer state after the app returns from background.
   *
   * If the timer would have expired while in background, it transitions
   * to COMPLETED and fires the complete callbacks. Otherwise the running
   * interval naturally corrects itself via Date.now() diff on the next tick.
   */
  recoverFromBackground(): void {
    if (this.state !== TimerState.RUNNING) return;

    const now = Date.now();
    const elapsed = (now - this.startTime) / 1000;
    const remaining = Math.max(0, this.duration - elapsed);

    if (remaining <= 0) {
      this.state = TimerState.COMPLETED;
      this.clearInterval();
      this.completeCallbacks.forEach((cb) => cb());
    }
    // If still running, the existing interval keeps ticking and
    // corrects itself automatically because each tick computes
    // remaining from Date.now() rather than decrementing a counter.
  }

  // ===========================================================================
  // Private helpers
  // ===========================================================================

  private startInterval(): void {
    this.clearInterval();
    this.intervalId = setInterval(() => {
      const now = Date.now();
      const elapsed = (now - this.startTime) / 1000;
      const remaining = Math.max(0, this.duration - elapsed);

      // Fire tick callbacks with current state
      this.tickCallbacks.forEach((cb) => cb({ remaining, elapsed }));

      // Check for completion
      if (remaining <= 0) {
        this.state = TimerState.COMPLETED;
        this.clearInterval();
        this.completeCallbacks.forEach((cb) => cb());
      }
    }, 200);
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
