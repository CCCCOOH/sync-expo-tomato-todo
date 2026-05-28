import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G as SvgG, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { StatsQueryService } from '@/modules/statistics/stats-query.service';
import type { Task } from '@/modules/task/types';
import type { FocusSession } from '@/storage/repositories/focusSession.repo';
import { Loading } from '@/components/ui';

const CHART_WIDTH = Dimensions.get('window').width - 64;

function formatMinutes(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}小时${m}分钟`;
  return `${m}分钟`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDayStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function TaskPieChart({ taskSeconds, totalSeconds, taskName, bgColor, colors }: { taskSeconds: number; totalSeconds: number; taskName: string; bgColor: string; colors: any }) {
  const size = 140;
  const radius = size / 2 - 4;
  const taskRatio = totalSeconds > 0 ? taskSeconds / totalSeconds : 0;
  const otherRatio = 1 - taskRatio;

  if (totalSeconds <= 0) {
    return (
      <View className="py-8 items-center">
        <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>暂无专注记录</Text>
      </View>
    );
  }

  const slices = [
    { label: taskName, value: taskSeconds, color: colors.primary },
    { label: '其他任务', value: totalSeconds - taskSeconds, color: colors.outlineVariant },
  ];

  return (
    <View className="items-center">
      <Svg width={size} height={size}>
        {slices.map((slice, i) => {
          const ratio = slice.value / totalSeconds;
          const angle = ratio * 360;
          const startAngle = i === 0 ? -90 : -90 + slices[0].value / totalSeconds * 360;
          return (
            <SvgG key={i}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={20}
                strokeDasharray={`${(angle / 360) * 2 * Math.PI * radius} ${2 * Math.PI * radius}`}
                transform={`rotate(${startAngle} ${size / 2} ${size / 2})`}
                origin={`${size / 2}, ${size / 2}`}
              />
            </SvgG>
          );
        })}
        <Circle cx={size / 2} cy={size / 2} r={radius - 12} fill={bgColor} />
        {/* Center percentage text */}
        <SvgText x={size / 2} y={size / 2 + 2} fill={colors.onSurface} fontSize={18} textAnchor="middle" fontWeight="bold">
          {Math.round(taskRatio * 100)}%
        </SvgText>
      </Svg>
      <View className="flex-row gap-4 mt-3">
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded-full mr-1" style={{ backgroundColor: colors.primary }} />
          <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>{formatMinutes(taskSeconds)}</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded-full mr-1" style={{ backgroundColor: colors.outlineVariant }} />
          <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>{formatMinutes(totalSeconds - taskSeconds)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function TaskDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [task, setTask] = useState<Task | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [abandonedCount, setAbandonedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Time-range task percentages
  const [todayData, setTodayData] = useState<{ taskSeconds: number; totalSeconds: number }>({ taskSeconds: 0, totalSeconds: 0 });
  const [weekData, setWeekData] = useState<{ taskSeconds: number; totalSeconds: number }>({ taskSeconds: 0, totalSeconds: 0 });
  const [monthData, setMonthData] = useState<{ taskSeconds: number; totalSeconds: number }>({ taskSeconds: 0, totalSeconds: 0 });
  const [yearData, setYearData] = useState<{ taskSeconds: number; totalSeconds: number }>({ taskSeconds: 0, totalSeconds: 0 });

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const db = await initDatabase('syncodo.db');
        const taskRepo = new TaskRepository(db);
        const categoryRepo = new CategoryRepository(db);
        const statsService = new StatsQueryService(db);

        const t = await taskRepo.findById(id);
        if (!t) { setLoading(false); return; }
        setTask(t);

        if (t.categoryId) {
          const cat = await categoryRepo.findById(t.categoryId);
          if (cat) setCategoryName(cat.name);
        }

        const history = await statsService.getFocusHistory(id);
        setSessions(history);

        let total = 0;
        let completed = 0;
        let abandoned = 0;
        for (const s of history) {
          total += s.duration;
          if (s.status === 'completed') completed++;
          else abandoned++;
        }
        setTotalSeconds(total);
        setCompletedCount(completed);
        setAbandonedCount(abandoned);

        // ---- Time-range queries ----
        const now = new Date();

        const todayStart = getDayStart(now);
        const todayEnd = new Date(todayStart.getTime() + 86400000);
        setTodayData(await statsService.getTaskTimeInRange(id, todayStart.getTime(), todayEnd.getTime()));

        const dayOfWeek = now.getDay();
        const monday = new Date(now);
        monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        const weekStart = getDayStart(monday);
        const weekEnd = new Date(weekStart.getTime() + 7 * 86400000);
        setWeekData(await statsService.getTaskTimeInRange(id, weekStart.getTime(), weekEnd.getTime()));

        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        setMonthData(await statsService.getTaskTimeInRange(id, monthStart.getTime(), monthEnd.getTime()));

        const yearStart = new Date(now.getFullYear(), 0, 1);
        const yearEnd = new Date(now.getFullYear() + 1, 0, 1);
        setYearData(await statsService.getTaskTimeInRange(id, yearStart.getTime(), yearEnd.getTime()));
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <Loading />;
  if (!task) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.surface }}>
        <Text style={{ color: colors.onSurfaceVariant }}>任务未找到</Text>
      </View>
    );
  }

  const completionRate = (completedCount + abandonedCount) > 0
    ? Math.round((completedCount / (completedCount + abandonedCount)) * 100)
    : 0;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      {/* Task info */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-headline-sm flex-1" style={{ color: colors.onSurface }}>{task.name}</Text>
          <TouchableOpacity
            onPress={() => router.push(`/task/edit/${task.id}`)}
            className="ml-3 p-2 rounded-full"
            style={{ backgroundColor: colors.primary + '20' }}
            accessibilityLabel="编辑任务"
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
        {categoryName ? (
          <Text className="text-body-md mb-3" style={{ color: colors.onSurfaceVariant }}>{categoryName}</Text>
        ) : null}
        <View className="flex-row gap-4">
          <View>
            <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>默认专注</Text>
            <Text className="text-body-md" style={{ color: colors.onSurface }}>{Math.round(task.defaultFocusDuration / 60)}分钟</Text>
          </View>
          <View>
            <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>默认休息</Text>
            <Text className="text-body-md" style={{ color: colors.onSurface }}>{Math.round(task.defaultRestDuration / 60)}分钟</Text>
          </View>
        </View>
      </View>

      {/* Stats cards */}
      <View className="flex-row flex-wrap gap-3 mb-4">
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-1" style={{ color: colors.onSurfaceVariant }}>总专注时长</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>{formatMinutes(totalSeconds)}</Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-1" style={{ color: colors.onSurfaceVariant }}>总次数</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>{completedCount + abandonedCount}</Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-1" style={{ color: colors.onSurfaceVariant }}>完成率</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>{completionRate}%</Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-1" style={{ color: colors.onSurfaceVariant }}>完成次数</Text>
          <Text className="text-title-lg" style={{ color: '#4CAF50' }}>{completedCount}</Text>
        </View>
      </View>

      {/* Time-range task percentage pie charts */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>今日占比</Text>
        <TaskPieChart taskSeconds={todayData.taskSeconds} totalSeconds={todayData.totalSeconds} taskName={task.name} bgColor={colors.surfaceContainerHigh} colors={colors} />
      </View>
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>本周占比</Text>
        <TaskPieChart taskSeconds={weekData.taskSeconds} totalSeconds={weekData.totalSeconds} taskName={task.name} bgColor={colors.surfaceContainerHigh} colors={colors} />
      </View>
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>本月占比</Text>
        <TaskPieChart taskSeconds={monthData.taskSeconds} totalSeconds={monthData.totalSeconds} taskName={task.name} bgColor={colors.surfaceContainerHigh} colors={colors} />
      </View>
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>本年占比</Text>
        <TaskPieChart taskSeconds={yearData.taskSeconds} totalSeconds={yearData.totalSeconds} taskName={task.name} bgColor={colors.surfaceContainerHigh} colors={colors} />
      </View>

      {/* Session history */}
      <View className="rounded-xl border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm p-4 pb-2" style={{ color: colors.onSurface }}>专注历史</Text>
        {sessions.length === 0 ? (
          <View className="p-8 items-center">
            <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>暂无专注记录</Text>
          </View>
        ) : (
          sessions.map((session, i) => (
            <View
              key={session.id}
              className={`flex-row items-center justify-between p-4 ${i < sessions.length - 1 ? 'border-b' : ''}`}
              style={i < sessions.length - 1 ? { borderBottomColor: colors.outlineVariant } : undefined}
            >
              <View className="flex-1">
                <Text className="text-body-md" style={{ color: colors.onSurface }}>
                  {session.type === 'focus' ? '专注' : '休息'}
                  {' · '}
                  {session.status === 'completed' ? '完成' : '放弃'}
                </Text>
                <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
                  {formatDate(session.startTime)} · {formatMinutes(session.duration)}
                </Text>
              </View>
              <View
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: session.status === 'completed' ? '#4CAF50' : colors.error }}
              />
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
