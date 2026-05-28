/**
 * FloatingTimer — TypeScript bridge to the native Android floating window.
 *
 * On vivo / Chinese ROMs, JS-based background execution is aggressively killed
 * even with a foreground service notification. The native floating window runs
 * the countdown on the Android main thread independently of the JS thread,
 * guaranteeing real-time display even when the JS engine is frozen.
 *
 * No-op on iOS (NativeModules.FloatingWindowModule is undefined).
 */

import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import type { EmitterSubscription } from 'react-native';

const NativeFloating: {
  show(taskName: string, remaining: number, phase: string): Promise<void>;
  updateTimer(remaining: number, phase: string): void;
  pauseTimer(): void;
  resumeTimer(remaining: number): void;
  hideOverlay(): Promise<void>;
  hasPermission(): Promise<boolean>;
  openOverlaySettings(): Promise<void>;
} | undefined =
  Platform.OS === 'android' ? NativeModules.FloatingWindowModule : undefined;

let eventEmitter: NativeEventEmitter | null = null;
if (NativeFloating && NativeModules.FloatingWindowModule) {
  eventEmitter = new NativeEventEmitter(NativeModules.FloatingWindowModule);
}

export const FloatingTimer = {
  show(taskName: string, remainingSeconds: number, phase: string): Promise<void> {
    if (!NativeFloating) return Promise.resolve();
    return NativeFloating.show(taskName, remainingSeconds, phase);
  },

  update(remainingSeconds: number, phase: string): void {
    NativeFloating?.updateTimer(remainingSeconds, phase);
  },

  pause(): void {
    NativeFloating?.pauseTimer();
  },

  resume(remainingSeconds: number): void {
    NativeFloating?.resumeTimer(remainingSeconds);
  },

  hide(): Promise<void> {
    if (!NativeFloating) return Promise.resolve();
    return NativeFloating.hideOverlay();
  },

  async hasPermission(): Promise<boolean> {
    if (!NativeFloating) return false;
    return NativeFloating.hasPermission();
  },

  openSettings(): Promise<void> {
    if (!NativeFloating) return Promise.resolve();
    return NativeFloating.openOverlaySettings();
  },

  onComplete(callback: () => void): EmitterSubscription | null {
    return eventEmitter?.addListener('floatingTimerComplete', callback) ?? null;
  },

  onDismissed(callback: () => void): EmitterSubscription | null {
    return eventEmitter?.addListener('floatingTimerDismissed', callback) ?? null;
  },
};
