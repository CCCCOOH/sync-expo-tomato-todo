/**
 * useTimerEngine — bridges the pure-JS TimerEngine to the React TimerContext
 * and manages notification lifecycle.
 *
 * Notification strategy (single persistent notification with real-time countdown):
 *
 *   1. When the app goes to background while timer is RUNNING:
 *      → Show ONE sticky foreground notification with current remaining time.
 *        The timer-focus channel has no vibration (VibrationService handles feedback).
 *
 *   2. Every 1 second (only when in background):
 *      → Update the foreground notification with fresh remaining time.
 *        Dismiss + recreate (expo-notifications doesn't support in-place update).
 *
 *   3. When the timer starts or resumes:
 *      → Schedule a TIME_INTERVAL backup notification. The OS delivers this
 *        even if JS is frozen/killed. Cancelled when timer is managed.
 *
 *   4. When the timer completes (JS alive):
 *      → Cancel TIME_INTERVAL backup, dismiss foreground, show a single
 *        clean completion notification + vibration.
 *
 *   5. When the timer is paused or abandoned:
 *      → Cancel TIME_INTERVAL backup, dismiss foreground.
 */

import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { TimerEngine } from '@/modules/timer/timer-engine';
import { TimerState } from '@/modules/timer/types';
import { useTimer } from '@/hooks/useTimer';
import { ForegroundService } from '@/modules/notification/foreground.service';
import { NotificationService } from '@/modules/notification/notification.service';
import { VibrationService } from '@/modules/notification/vibration.service';
import { FloatingTimer } from '@/modules/floating/FloatingTimer';
import type { EmitterSubscription } from 'react-native';

/** Foreground notification update interval — 1s for real-time countdown */
const FOREGROUND_UPDATE_MS = 1000;
/** Track whether the app is currently in background */
let isInBackground = false;

export function useTimerEngine() {
  const timer = useTimer();

  const engineRef = useRef<TimerEngine | null>(null);
  const foregroundRef = useRef<ForegroundService | null>(null);
  const notifRef = useRef<NotificationService | null>(null);
  const vibrateRef = useRef<VibrationService | null>(null);
  const scheduledNotifIdRef = useRef<string | null>(null);
  const prevStateRef = useRef<TimerState>(timer.timerState);
  const floatingActiveRef = useRef(false);
  const floatingCompletedRef = useRef(false);
  const floatingCompleteSubRef = useRef<EmitterSubscription | null>(null);
  const floatingDismissedSubRef = useRef<EmitterSubscription | null>(null);

  // Snapshot of stable timer values, kept current via passive render update.
  const snapRef = useRef({
    taskName: timer.currentTaskName,
    totalDuration: timer.totalDuration,
    phase: timer.currentPhase,
  });
  snapRef.current = {
    taskName: timer.currentTaskName,
    totalDuration: timer.totalDuration,
    phase: timer.currentPhase,
  };

  // Init engine + services once, subscribe to tick/complete
  useEffect(() => {
    const engine = new TimerEngine();
    const foreground = new ForegroundService();
    const notif = new NotificationService();
    const vibrate = new VibrationService();
    engineRef.current = engine;
    foregroundRef.current = foreground;
    notifRef.current = notif;
    vibrateRef.current = vibrate;

    notif.setupChannels().catch(() => {});

    const unsubTick = engine.onTick(({ remaining }) => {
      timer.tick(Math.ceil(remaining));
    });

    const unsubComplete = engine.onComplete(() => {
      timer.complete();

      // Cancel the TIME_INTERVAL backup
      const scheduledId = scheduledNotifIdRef.current;
      scheduledNotifIdRef.current = null;
      if (scheduledId) {
        notif.cancel(scheduledId).catch(() => {});
      }

      // Dismiss foreground + floating window
      foreground.stop().catch(() => {});
      if (floatingActiveRef.current) {
        FloatingTimer.hide().catch(() => {});
        floatingActiveRef.current = false;
      }

      // If the native floating window already handled completion (notification +
      // vibration fired natively), skip duplicate JS-side notification/vibration.
      if (floatingCompletedRef.current) {
        floatingCompletedRef.current = false;
        return;
      }

      // Show a single clean completion notification + vibration (app was in foreground)
      const snap = snapRef.current;
      if (snap.phase === 'focus') {
        notif.showNow(
          '专注完成',
          `「${snap.taskName ?? '未命名任务'}」专注时间结束，休息一下吧！`,
        ).catch(() => {});
        vibrate.vibrate('double').catch(() => {});
      } else {
        notif.showNow(
          '休息完成',
          '休息时间结束，准备开始下一个任务吧！',
        ).catch(() => {});
        vibrate.vibrate('short').catch(() => {});
      }
    });

    // Floating window events (native → JS)
    floatingCompleteSubRef.current = FloatingTimer.onComplete(() => {
      if (engine.getState() === TimerState.RUNNING || engine.getState() === TimerState.PAUSED) {
        // Native side already posted notification + vibrated. Mark as completed
        // so the JS engine's onComplete skips duplicate notification/vibration.
        floatingCompletedRef.current = true;
        engine.abandon();
        timer.complete();
        floatingActiveRef.current = false;
      }
    });

    floatingDismissedSubRef.current = FloatingTimer.onDismissed(() => {
      floatingActiveRef.current = false;
      timer.abandonTimer();
      foreground.stop().catch(() => {});
      const scheduledId = scheduledNotifIdRef.current;
      scheduledNotifIdRef.current = null;
      if (scheduledId) {
        notif.cancel(scheduledId).catch(() => {});
      }
    });

    return () => {
      unsubTick();
      unsubComplete();
      engine.abandon();
      foreground.stop().catch(() => {});
      notif.cancelAll().catch(() => {});
      FloatingTimer.hide().catch(() => {});
      floatingActiveRef.current = false;
      floatingCompleteSubRef.current?.remove();
      floatingDismissedSubRef.current?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync engine to context state transitions + schedule/cancel backup notification
  useEffect(() => {
    const engine = engineRef.current;
    const notif = notifRef.current;
    if (!engine || !notif) return;

    const prev = prevStateRef.current;
    const curr = timer.timerState;
    prevStateRef.current = curr;

    if (prev === curr) return;

    // Cancel any previously scheduled TIME_INTERVAL backup
    const prevScheduledId = scheduledNotifIdRef.current;
    scheduledNotifIdRef.current = null;
    if (prevScheduledId) {
      notif.cancel(prevScheduledId).catch(() => {});
    }

    if (curr === TimerState.RUNNING) {
      if (prev === TimerState.PAUSED) {
        engine.resume();
        if (floatingActiveRef.current) {
          FloatingTimer.resume(timer.totalDuration);
        }
      } else {
        engine.start(timer.totalDuration);
      }

      // Schedule TIME_INTERVAL backup — OS delivers even if JS is frozen
      const remaining = engine.getRemaining();
      if (remaining > 0) {
        const snap = snapRef.current;
        notif.schedule(
          snap.phase === 'focus' ? '专注完成' : '休息完成',
          snap.phase === 'focus'
            ? `「${snap.taskName ?? '未命名任务'}」专注时间结束，休息一下吧！`
            : '休息时间结束，准备开始下一个任务吧！',
          remaining * 1000,
        ).then((id) => {
          scheduledNotifIdRef.current = id;
        }).catch(() => {});
      }
    } else if (curr === TimerState.PAUSED) {
      engine.pause();
      // Dismiss foreground if we were showing one
      foregroundRef.current?.stop().catch(() => {});
      if (floatingActiveRef.current) {
        FloatingTimer.pause();
      }
    } else if (curr === TimerState.IDLE) {
      engine.abandon();
      foregroundRef.current?.stop().catch(() => {});
      if (floatingActiveRef.current) {
        FloatingTimer.hide().catch(() => {});
        floatingActiveRef.current = false;
      }
    }
  }, [timer.timerState, timer.totalDuration]);

  // AppState → foreground notification start/stop + background recovery
  useEffect(() => {
    const handleChange = (nextState: string) => {
      const engine = engineRef.current;
      const foreground = foregroundRef.current;
      if (!engine || !foreground) return;

      isInBackground = nextState === 'background';

      if (nextState === 'background' && engine.getState() === TimerState.RUNNING) {
        const snap = snapRef.current;
        const remaining = engine.getRemaining();

        // Foreground service notification (keeps process priority)
        foreground
          .start({
            taskName: snap.taskName ?? '',
            remainingSeconds: remaining,
            progress: snap.totalDuration > 0 ? 1 - remaining / snap.totalDuration : 0,
            phase: snap.phase,
          })
          .catch(() => {});

        // Native floating window — reliable real-time display on vivo/Chinese ROMs
        FloatingTimer.hasPermission()
          .then((hasPerm) => {
            if (hasPerm) {
              floatingActiveRef.current = true;
              return FloatingTimer.show(snap.taskName ?? '', remaining, snap.phase);
            }
          })
          .catch(() => {});
      } else if (nextState === 'active') {
        engine.recoverFromBackground();
        foreground.stop().catch(() => {});
        if (floatingActiveRef.current) {
          FloatingTimer.hide().catch(() => {});
          floatingActiveRef.current = false;
        }
      }
    };

    const sub = AppState.addEventListener('change', handleChange);
    return () => sub.remove();
  }, []);

  // Periodic foreground notification updates — only when in background, 30s intervals
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const interval = setInterval(() => {
      if (!isInBackground) return;

      const engine = engineRef.current;
      const foreground = foregroundRef.current;
      if (!engine || !foreground || engine.getState() !== TimerState.RUNNING) return;

      const snap = snapRef.current;
      const remaining = engine.getRemaining();

      foreground
        .update({
          taskName: snap.taskName ?? '',
          remainingSeconds: remaining,
          progress: snap.totalDuration > 0 ? 1 - remaining / snap.totalDuration : 0,
          phase: snap.phase,
        })
        .catch(() => {});
    }, FOREGROUND_UPDATE_MS);

    return () => clearInterval(interval);
  }, []);
}
