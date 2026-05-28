import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useTaskServices } from '@/modules/task/hooks';
import { useTimer, TimerState } from '@/hooks/useTimer';
import { QueueExecutor } from '@/modules/queue/queue-executor';
import type { EnrichedQueueItem } from '@/modules/queue/queue.service';
import { Button, EmptyState, Loading } from '@/components/ui';
import { useConfirm } from '@/hooks/useConfirm';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function QueueExecutePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();
  const timer = useTimer();
  const [items, setItems] = useState<EnrichedQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [started, setStarted] = useState(false);
  const executorRef = useRef<QueueExecutor>(new QueueExecutor());

  // Track current focus session for early-end recording
  const sessionIdRef = useRef<string | null>(null);

  const executor = executorRef.current;

  useEffect(() => {
    if (!services) return;
    (async () => {
      const list = await services.queueService.listEnriched();
      setItems(list);
      executor.loadQueue(list);
      setLoading(false);
    })();
  }, [services]);

  // Create a focus session when a new focus phase starts
  const createSession = useCallback(async (taskId: string) => {
    if (!services) return;
    try {
      const session = await services.focusSessionService.create({
        taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      sessionIdRef.current = session.id;
    } catch { /* best-effort */ }
  }, [services]);

  // Handle timer completion → advance queue
  useEffect(() => {
    if (!started) return;
    if (timer.timerState === TimerState.COMPLETED) {
      const phase = timer.currentPhase;

      if (phase === 'focus') {
        // Complete the session record
        const sid = sessionIdRef.current;
        sessionIdRef.current = null;
        if (sid && services) {
          services.focusSessionService.complete(sid).catch(() => {});
        }

        // Focus done, start rest
        const next = executor.onFocusComplete();
        if (next) {
          // No rest needed, go to next focus
          createSession(next.taskId);
          timer.startTimer(next.taskId, next.taskName, next.focusDuration);
        } else {
          // Start rest
          const restDuration = executor.getCurrentRestDuration();
          if (restDuration > 0) {
            timer.startRest(restDuration);
          }
        }
      } else if (phase === 'rest') {
        // Rest done, go to next
        const next = executor.onRestComplete();
        if (next) {
          createSession(next.taskId);
          timer.startTimer(next.taskId, next.taskName, next.focusDuration);
        }
      }
    }
  }, [timer.timerState, timer.currentPhase, started]);

  const handleStart = useCallback(() => {
    const first = executor.start();
    if (!first) return;
    createSession(first.taskId);
    timer.startTimer(first.taskId, first.taskName, first.focusDuration);
    setStarted(true);
  }, [executor, timer, createSession]);

  const handleSkipRest = useCallback(async () => {
    if (timer.currentPhase !== 'rest') return;
    const result = await confirm('abandon-timer');
    if (result !== 'confirm') return;
    const next = executor.skipRest();
    if (next) {
      createSession(next.taskId);
      timer.startTimer(next.taskId, next.taskName, next.focusDuration);
    }
  }, [executor, timer, confirm, createSession]);

  const handleSkipNext = useCallback(async () => {
    const elapsed = timer.totalDuration - timer.remaining;

    if (timer.currentPhase === 'focus') {
      if (elapsed < 30) {
        const result = await confirm('end-queue-focus-too-short');
        if (result !== 'confirm') return;
        const sid = sessionIdRef.current;
        sessionIdRef.current = null;
        if (sid && services) {
          services.focusSessionService.abandon(sid).catch(() => {});
        }
      } else {
        const result = await confirm('end-queue-focus-early');
        if (result === 'cancel') return;
        const sid = sessionIdRef.current;
        sessionIdRef.current = null;
        if (sid && services) {
          services.focusSessionService.complete(sid).catch(() => {});
        }
        if (result === 'confirm') {
          // Enter rest
          const restDuration = executor.getCurrentRestDuration();
          if (restDuration > 0) {
            timer.startRest(restDuration);
          }
          return;
        }
        // result === 'secondary': skip to next
      }
    }

    // Advance to next
    const next = executor.skipToNext();
    if (next) {
      createSession(next.taskId);
      timer.startTimer(next.taskId, next.taskName, next.focusDuration);
    } else {
      timer.abandonTimer();
    }
  }, [executor, timer, confirm, services, createSession]);

  const handleStop = useCallback(async () => {
    const elapsed = timer.totalDuration - timer.remaining;

    if (timer.currentPhase === 'focus') {
      if (elapsed < 30) {
        const result = await confirm('end-queue-focus-too-short');
        if (result !== 'confirm') return;
        const sid = sessionIdRef.current;
        sessionIdRef.current = null;
        if (sid && services) {
          services.focusSessionService.abandon(sid).catch(() => {});
        }
      } else {
        const result = await confirm('end-queue-focus-early');
        if (result === 'cancel') return;
        const sid = sessionIdRef.current;
        sessionIdRef.current = null;
        if (sid && services) {
          services.focusSessionService.complete(sid).catch(() => {});
        }
      }
    }

    executor.stop();
    timer.abandonTimer();
    setStarted(false);
    router.back();
  }, [executor, timer, confirm, services, router]);

  const progress = executor.progress;
  const isRunning = timer.timerState === TimerState.RUNNING;
  const isPaused = timer.timerState === TimerState.PAUSED;
  const isResting = timer.currentPhase === 'rest' && isRunning;
  const isQueueComplete = progress.currentPhase === 'completed';

  if (loading) return <Loading />;

  if (items.length === 0) {
    return (
      <View className="flex-1" style={{ backgroundColor: colors.surface }}>
        <EmptyState
          icon={<Ionicons name="list-outline" size={48} color={colors.onSurfaceVariant} />}
          title="队列为空"
          description="请先在队列管理中添加任务"
        />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      {/* Header */}
      <View className="items-center mb-6">
        <Text className="text-headline-sm mb-2" style={{ color: colors.onSurface }}>
          {isQueueComplete ? '队列完成！' : isResting ? '休息中' : '队列执行'}
        </Text>
        <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>
          {progress.currentIndex + 1} / {progress.totalItems}
          {progress.currentItem ? ` · ${progress.currentItem.taskName}` : ''}
        </Text>
      </View>

      {/* Timer display (when running) */}
      {started && !isQueueComplete && (
        <View className="items-center mb-6">
          <View
            className="w-40 h-40 rounded-full items-center justify-center mb-4 border-4"
            style={{
              borderColor: isResting ? '#4CAF50' : colors.primary,
              backgroundColor: colors.surfaceContainerHigh,
            }}
          >
            <Text className="text-display-sm" style={{ color: colors.onSurface, fontVariant: ['tabular-nums'] }}>
              {formatTime(timer.remaining)}
            </Text>
            <Text className="text-label-md mt-1" style={{ color: isResting ? '#4CAF50' : colors.primary }}>
              {isResting ? '休息' : isPaused ? '已暂停' : '专注'}
            </Text>
          </View>

          {/* Controls */}
          <View className="flex-row gap-4">
            {isResting && (
              <TouchableOpacity
                onPress={handleSkipRest}
                className="px-6 py-3 rounded-full border"
                style={{ borderColor: colors.primary }}
              >
                <Text className="text-label-lg" style={{ color: colors.primary }}>跳过休息</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleSkipNext}
              className="px-6 py-3 rounded-full border"
              style={{ borderColor: colors.outlineVariant }}
            >
              <Text className="text-label-lg" style={{ color: colors.onSurfaceVariant }}>下一个</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleStop}
              className="px-6 py-3 rounded-full"
              style={{ backgroundColor: colors.error }}
            >
              <Text className="text-label-lg" style={{ color: colors.onPrimary }}>停止</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Start button */}
      {!started && !isQueueComplete && (
        <View className="items-center mb-6">
          <TouchableOpacity
            onPress={handleStart}
            className="w-20 h-20 rounded-full items-center justify-center"
            style={{ backgroundColor: colors.primary + '33', borderWidth: 2, borderColor: colors.primary }}
          >
            <Ionicons name="play" size={32} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-label-md mt-3" style={{ color: colors.onSurfaceVariant }}>开始执行队列</Text>
        </View>
      )}

      {/* Queue complete */}
      {isQueueComplete && (
        <View className="items-center mb-6">
          <Ionicons name="checkmark-circle" size={64} color="#4CAF50" />
          <Text className="text-title-lg mt-2" style={{ color: '#4CAF50' }}>所有任务已完成</Text>
          <Button title="返回" variant="text" onPress={() => router.back()} />
        </View>
      )}

      {/* Next item preview */}
      {started && progress.nextItem && !isQueueComplete && (
        <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>下一个</Text>
          <Text className="text-body-lg" style={{ color: colors.onSurface }}>{progress.nextItem.taskName}</Text>
          <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
            专注 {Math.round(progress.nextItem.focusDuration / 60)}分钟 · 休息 {Math.round(progress.nextItem.restDuration / 60)}分钟
          </Text>
        </View>
      )}

      {/* Queue timeline */}
      <View className="rounded-xl border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm p-4 pb-2" style={{ color: colors.onSurface }}>队列时间轴</Text>
        {items.map((item, index) => {
          const isCurrent = index === progress.currentIndex;
          const isPast = index < progress.currentIndex;
          const isFuture = index > progress.currentIndex;

          return (
            <View
              key={item.id}
              className={`p-4 flex-row items-center ${index < items.length - 1 ? 'border-b' : ''}`}
              style={index < items.length - 1 ? { borderBottomColor: colors.outlineVariant } : undefined}
            >
              <View className="items-center mr-3">
                <View
                  className={`w-2.5 h-2.5 rounded-full ${isCurrent && isRunning ? 'animate-pulse' : ''}`}
                  style={{
                    backgroundColor: isPast ? '#4CAF50' : isCurrent ? colors.primary : colors.outlineVariant,
                  }}
                />
                {index < items.length - 1 && (
                  <View className="w-0.5 h-8 mt-0.5" style={{ backgroundColor: colors.outlineVariant }} />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-body-md" style={{ color: isPast ? colors.onSurfaceVariant : colors.onSurface }}>
                  {item.taskName}
                </Text>
                <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
                  专注 {Math.round(item.focusDuration / 60)}分钟 · 休息 {Math.round(item.restDuration / 60)}分钟
                </Text>
              </View>
              {isCurrent && isRunning && (
                <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: colors.primary + '33' }}>
                  <Text className="text-label-sm" style={{ color: colors.primary }}>
                    {timer.currentPhase === 'rest' ? '休息' : '进行中'}
                  </Text>
                </View>
              )}
              {isPast && (
                <Ionicons name="checkmark-circle" size={18} color="#4CAF50" />
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
