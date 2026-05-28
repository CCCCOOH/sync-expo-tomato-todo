import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Button, Card, Loading, Modal } from '@/components/ui';
import { useTimer, TimerState } from '@/hooks/useTimer';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import { useConfirm } from '@/hooks/useConfirm';
import { PermissionService } from '@/modules/permission/PermissionService';
import type { AllPermissions } from '@/modules/permission/PermissionService';
import type { Task } from '@/modules/task/types';
import type { EnrichedQueueItem } from '@/modules/queue/queue.service';

const CIRCLE_RADIUS = 140;
const CIRCLE_STROKE = 10;
const SVG_SIZE = (CIRCLE_RADIUS + CIRCLE_STROKE) * 2;
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TimerPage() {
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();
  const timer = useTimer();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [queueItems, setQueueItems] = useState<EnrichedQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPicker, setShowPicker] = useState(false);
  const [addingToQueue, setAddingToQueue] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<AllPermissions | null>(null);

  // Track current focus session for early-end recording
  const sessionIdRef = useRef<string | null>(null);
  const currentRestDurationRef = useRef(0);
  const completionHandledRef = useRef(false);

  const loadData = useCallback(async () => {
    if (!services) return;
    const grouped = await services.taskService.listAll();
    const allTasks: Task[] = [];
    for (const g of grouped.values()) {
      allTasks.push(...g.tasks);
    }
    setTasks(allTasks.filter((t) => !t.isArchived));

    const qItems = await services.queueService.listEnriched();
    setQueueItems(qItems);
  }, [services]);

  useFocusEffect(
    useCallback(() => {
      if (!services) return;
      loadData().finally(() => setLoading(false));
      PermissionService.checkAll().then(setPermissions).catch(() => {});
    }, [services, loadData]),
  );

  const progress = timer.totalDuration > 0
    ? (timer.remaining / timer.totalDuration)
    : 1;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const isRunning = timer.timerState === TimerState.RUNNING;
  const isPaused = timer.timerState === TimerState.PAUSED;
  const isIdle = timer.timerState === TimerState.IDLE;
  const isCompleted = timer.timerState === TimerState.COMPLETED;

  const handleTaskSelect = useCallback(async (task: Task) => {
    if (!services) return;
    // Create a focus session record
    try {
      const session = await services.focusSessionService.create({
        taskId: task.id,
        startTime: Date.now(),
        type: 'focus',
      });
      sessionIdRef.current = session.id;
    } catch { /* session recording is best-effort */ }
    currentRestDurationRef.current = task.defaultRestDuration;
    timer.startTimer(task.id, task.name, task.defaultFocusDuration);
    setShowPicker(false);
  }, [timer, services]);

  const handleAddToQueue = useCallback(async (task: Task) => {
    if (!services) return;
    setAddingToQueue(task.id);
    try {
      await services.queueService.add({
        taskId: task.id,
        focusDuration: task.defaultFocusDuration,
        restDuration: task.defaultRestDuration,
      });
      const qItems = await services.queueService.listEnriched();
      setQueueItems(qItems);
    } catch { /* ignore */ }
    setAddingToQueue(null);
  }, [services]);

  const handlePauseResume = useCallback(() => {
    if (isRunning) timer.pauseTimer();
    else if (isPaused) timer.resumeTimer();
  }, [isRunning, isPaused, timer]);

  const handleStop = useCallback(async () => {
    const elapsed = timer.totalDuration - timer.remaining;

    if (elapsed < 30) {
      // Too short — warn, don't record
      const result = await confirm('end-focus-too-short');
      if (result !== 'confirm') return;
      // Abandon session
      const sid = sessionIdRef.current;
      sessionIdRef.current = null;
      if (sid && services) {
        services.focusSessionService.abandon(sid).catch(() => {});
      }
      timer.abandonTimer();
      return;
    }

    // >= 30s — offer enter rest / skip rest
    const result = await confirm('end-focus-early');
    if (result === 'cancel') return;

    // Record the session with actual elapsed duration
    const sid = sessionIdRef.current;
    sessionIdRef.current = null;
    if (sid && services) {
      services.focusSessionService.complete(sid).catch(() => {});
    }

    if (result === 'confirm') {
      // Enter rest
      timer.startRest(currentRestDurationRef.current);
    } else {
      // Skip rest — just end
      timer.abandonTimer();
    }
  }, [timer, confirm, services]);

  const handleNewTask = useCallback(() => {
    router.push('/task/edit/new');
  }, [router]);

  // Handle natural timer completion: record session + auto-prompt rest
  useEffect(() => {
    if (timer.timerState !== TimerState.COMPLETED) {
      completionHandledRef.current = false;
      return;
    }
    if (completionHandledRef.current) return;
    completionHandledRef.current = true;

    const phase = timer.currentPhase;

    if (phase === 'focus') {
      // Complete the session record
      const sid = sessionIdRef.current;
      sessionIdRef.current = null;
      if (sid && services) {
        services.focusSessionService.complete(sid).catch(() => {});
      }

      // Auto-prompt to enter rest
      confirm('focus-complete-rest').then((result) => {
        if (result === 'confirm') {
          timer.startRest(currentRestDurationRef.current);
        }
      });
    } else if (phase === 'rest') {
      // Rest completed naturally — just show the completion dialog
      confirm('rest-complete');
    }
  }, [timer.timerState, timer.currentPhase, confirm, timer, services]);

  if (loading) return <Loading />;

  const progressColor = (() => {
    if (isCompleted) return '#4CAF50';
    if (timer.currentPhase === 'rest') return '#4CAF50';
    if (timer.remaining < 60 && isRunning) return colors.error;
    return colors.primary;
  })();

  return (
    <View className="flex-1" style={{ backgroundColor: colors.surface }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingVertical: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <Text className="text-title-lg mb-4" style={{ color: colors.onSurface }}>
          {isIdle ? '准备开始' : isCompleted && timer.currentPhase === 'rest' ? '休息完成' : isCompleted ? '完成！' : timer.currentPhase === 'rest' ? '休息中' : '专注中'}
        </Text>

        {/* Permission banner — shown when timer is idle and permissions are missing */}
        {isIdle && permissions && PermissionService.hasMissing(permissions) && (
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            className="w-11/12 mb-4 p-3 rounded-xl flex-row items-center"
            style={{ backgroundColor: colors.error + '1A', borderColor: colors.error + '40', borderWidth: 1 }}
          >
            <Ionicons name="warning-outline" size={18} color={colors.error} />
            <Text className="text-body-sm flex-1 ml-2" style={{ color: colors.error }}>
              {PermissionService.getMissingLabels(permissions).join('、')}权限未开启，后台计时提醒可能无法正常工作。点击前往设置。
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.error} />
          </TouchableOpacity>
        )}

        {/* Circular progress */}
        <View className="items-center justify-center mb-8">
          <Svg width={SVG_SIZE} height={SVG_SIZE}>
            <Circle
              cx={SVG_SIZE / 2}
              cy={SVG_SIZE / 2}
              r={CIRCLE_RADIUS}
              stroke={colors.surfaceContainerHigh}
              strokeWidth={CIRCLE_STROKE}
              fill="none"
            />
            <Circle
              cx={SVG_SIZE / 2}
              cy={SVG_SIZE / 2}
              r={CIRCLE_RADIUS}
              stroke={progressColor}
              strokeWidth={CIRCLE_STROKE}
              fill="none"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${SVG_SIZE / 2} ${SVG_SIZE / 2})`}
            />
            {isCompleted && (
              <Circle
                cx={SVG_SIZE / 2}
                cy={SVG_SIZE / 2}
                r={CIRCLE_RADIUS - 5}
                stroke={progressColor}
                strokeWidth={2}
                fill="none"
                opacity={0.3}
              />
            )}
          </Svg>

          <View className="absolute inset-0 items-center justify-center">
            <Text
              className="text-display-md"
              style={{ color: colors.onSurface, fontVariant: ['tabular-nums'] }}
            >
              {isIdle ? '00:00' : formatTime(timer.remaining)}
            </Text>
            {isRunning && (
              <Text className="text-label-lg mt-2" style={{ color: timer.currentPhase === 'rest' ? '#4CAF50' : colors.onSurfaceVariant }}>
                {timer.currentPhase === 'focus' ? '专注' : '休息'}
              </Text>
            )}
            {isPaused && (
              <Text className="text-label-lg mt-2" style={{ color: '#FFB74D' }}>已暂停</Text>
            )}
            {isCompleted && (
              <Text className="text-label-lg mt-2" style={{ color: '#4CAF50' }}>太棒了！</Text>
            )}
          </View>
        </View>

        {/* Task selector / current task */}
        <View className="w-full px-6 mb-8">
          {timer.currentTaskName ? (
            <Card style={{ backgroundColor: colors.surfaceContainerHigh }}>
              <Text className="text-label-md mb-1" style={{ color: colors.onSurfaceVariant }}>当前任务</Text>
              <Text className="text-title-md" style={{ color: colors.onSurface }}>{timer.currentTaskName}</Text>
            </Card>
          ) : (
            <TouchableOpacity
              onPress={() => setShowPicker(true)}
              className="border border-dashed rounded-xl p-6 items-center"
              style={{ borderColor: colors.outlineVariant }}
            >
              <Text className="text-body-lg" style={{ color: colors.onSurfaceVariant }}>选择要专注的任务</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Controls */}
        <View className="flex-row items-center gap-6 mb-8">
          {!isIdle && !isCompleted && (
            <TouchableOpacity
              onPress={handleStop}
              className="w-16 h-16 rounded-full items-center justify-center"
              style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}
            >
              <Ionicons name="stop-circle-outline" size={24} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={isIdle || isCompleted ? () => setShowPicker(true) : handlePauseResume}
            className="w-20 h-20 rounded-full items-center justify-center border-2"
            style={{
              backgroundColor: isCompleted
                ? '#4CAF5033'
                : isRunning && timer.currentPhase === 'rest'
                  ? '#4CAF5033'
                  : isRunning
                    ? '#FFB74D33'
                    : colors.primary + '33',
              borderColor: isCompleted
                ? '#4CAF50'
                : isRunning && timer.currentPhase === 'rest'
                  ? '#4CAF50'
                  : isRunning
                    ? '#FFB74D'
                    : colors.primary,
            }}
          >
            {isRunning ? (
              <Ionicons name="pause" size={32} color={timer.currentPhase === 'rest' ? '#4CAF50' : '#FFB74D'} />
            ) : isCompleted ? (
              <Ionicons name="refresh" size={32} color="#4CAF50" />
            ) : (
              <Ionicons name="play" size={32} color={colors.primary} />
            )}
          </TouchableOpacity>

          {isCompleted && (
            <TouchableOpacity
              onPress={handleStop}
              className="w-16 h-16 rounded-full items-center justify-center"
              style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}
            >
              <Ionicons name="checkmark-circle-outline" size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Queue section — shown on main page, separate from single task picker */}
        {isIdle && queueItems.length > 0 && (
          <View className="w-full px-6 mb-4">
            <View className="rounded-xl p-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <Ionicons name="layers-outline" size={20} color={colors.primary} />
                  <Text className="text-title-sm ml-2" style={{ color: colors.onSurface }}>队列</Text>
                  <Text className="text-body-sm ml-2" style={{ color: colors.onSurfaceVariant }}>
                    {queueItems.length} 个任务
                  </Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/queue/manage')}>
                  <Text className="text-label-md" style={{ color: colors.onSurfaceVariant }}>管理</Text>
                </TouchableOpacity>
              </View>

              {/* Queue timeline preview */}
              {queueItems.slice(0, 3).map((item, i) => (
                <View key={item.id} className="flex-row items-center mb-1.5">
                  <View className="w-1.5 h-1.5 rounded-full mr-2" style={{ backgroundColor: item.categoryColor }} />
                  <Text className="text-body-sm flex-1" style={{ color: colors.onSurface }} numberOfLines={1}>
                    {item.taskName}
                  </Text>
                  <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>
                    {Math.round(item.focusDuration / 60)}分
                  </Text>
                </View>
              ))}
              {queueItems.length > 3 && (
                <Text className="text-label-sm mb-2" style={{ color: colors.onSurfaceVariant }}>
                  还有 {queueItems.length - 3} 个任务...
                </Text>
              )}

              <TouchableOpacity
                onPress={() => router.push('/queue/execute')}
                className="mt-2 py-3 rounded-lg items-center"
                style={{ backgroundColor: colors.primary }}
              >
                <Text className="text-label-lg" style={{ color: colors.onPrimary }}>执行队列</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Task picker modal — selects from existing tasks only */}
      <Modal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        title="选择专注"
      >
        {/* Queue hint — lets user know about queue without mixing functions */}
        {queueItems.length === 0 && tasks.length > 0 && (
          <View className="mb-4 p-3 rounded-lg" style={{ backgroundColor: colors.surfaceContainerHighest }}>
            <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>
              点击任务右侧的 ⊕ 按钮将任务加入队列，可顺序执行多个专注任务
            </Text>
          </View>
        )}

        {/* Task list */}
        {tasks.length === 0 ? (
          <View className="items-center py-4">
            <Text className="text-body-md mb-3" style={{ color: colors.onSurfaceVariant }}>还没有任务</Text>
            <Button title="创建第一个任务" variant="filled" onPress={handleNewTask} />
          </View>
        ) : (
          tasks.map((task) => (
            <View
              key={task.id}
              className="rounded-xl p-4 mb-2 flex-row items-center"
              style={{ backgroundColor: colors.surfaceContainer }}
            >
              <TouchableOpacity
                onPress={() => handleTaskSelect(task)}
                className="flex-1"
              >
                <Text className="text-body-lg" style={{ color: colors.onSurface }}>{task.name}</Text>
                <Text className="text-body-sm mt-1" style={{ color: colors.onSurfaceVariant }}>
                  {Math.round(task.defaultFocusDuration / 60)}分钟专注 · {Math.round(task.defaultRestDuration / 60)}分钟休息
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleAddToQueue(task)}
                className="ml-3 w-9 h-9 rounded-full items-center justify-center"
                style={{ backgroundColor: colors.primary + '20' }}
                disabled={addingToQueue === task.id}
              >
                <Ionicons
                  name={addingToQueue === task.id ? 'checkmark' : 'add'}
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          ))
        )}
      </Modal>
    </View>
  );
}
