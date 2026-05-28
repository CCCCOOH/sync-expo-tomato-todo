import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useTaskServices } from '@/modules/task/hooks';
import type { Task } from '@/modules/task/types';
import { Button, Loading } from '@/components/ui';

export default function EditQueuePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const services = useTaskServices();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [focusMinutes, setFocusMinutes] = useState('25');
  const [restMinutes, setRestMinutes] = useState('5');
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!services) return;
    (async () => {
      const grouped = await services.taskService.listAll();
      const all: Task[] = [];
      for (const g of grouped.values()) {
        all.push(...g.tasks);
      }
      setTasks(all.filter((t) => !t.isArchived));
      setLoading(false);
    })();
  }, [services]);

  const handleSelectTask = useCallback((task: Task) => {
    setSelectedTask(task);
    setFocusMinutes(String(Math.round(task.defaultFocusDuration / 60)));
    setRestMinutes(String(Math.round(task.defaultRestDuration / 60)));
    setShowPicker(false);
  }, []);

  const handleSave = useCallback(async () => {
    if (!services || !selectedTask) return;
    setSaving(true);
    try {
      await services.queueService.add({
        taskId: selectedTask.id,
        focusDuration: parseInt(focusMinutes, 10) * 60 || selectedTask.defaultFocusDuration,
        restDuration: parseInt(restMinutes, 10) * 60 || selectedTask.defaultRestDuration,
      });
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    } catch { /* ignore */ }
    setSaving(false);
  }, [services, selectedTask, focusMinutes, restMinutes]);

  if (loading) return <Loading />;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Task selector */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>选择任务</Text>
        {selectedTask ? (
          <TouchableOpacity
            onPress={() => setShowPicker(true)}
            className="flex-row items-center justify-between p-3 rounded-lg border"
            style={{ backgroundColor: colors.surfaceContainer, borderColor: colors.outlineVariant }}
          >
            <View>
              <Text className="text-body-lg" style={{ color: colors.onSurface }}>{selectedTask.name}</Text>
              <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
                默认 {Math.round(selectedTask.defaultFocusDuration / 60)}分钟专注
              </Text>
            </View>
            <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => setShowPicker(true)}
            className="border border-dashed rounded-xl p-6 items-center" style={{ borderColor: colors.outlineVariant }}
          >
            <Text className="text-body-lg" style={{ color: colors.onSurfaceVariant }}>选择要添加的任务</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Task picker */}
      {showPicker && (
        <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>可用任务</Text>
          {tasks.length === 0 ? (
            <View className="items-center py-4">
              <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>没有可用任务</Text>
              <Button title="创建新任务" variant="text" onPress={() => router.push('/task/edit/new')} />
            </View>
          ) : (
            tasks.map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => handleSelectTask(t)}
                className="p-3 rounded-lg mb-1"
                style={{
                  backgroundColor: selectedTask?.id === t.id ? colors.primary + '15' : 'transparent',
                  borderWidth: selectedTask?.id === t.id ? 1 : 0,
                  borderColor: colors.primary,
                }}
              >
                <Text className="text-body-md" style={{ color: colors.onSurface }}>{t.name}</Text>
                <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>
                  {Math.round(t.defaultFocusDuration / 60)}分钟 · {Math.round(t.defaultRestDuration / 60)}分钟休息
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}

      {/* Duration settings */}
      {selectedTask && (
        <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>时间设置</Text>
          <View className="flex-row gap-4 mb-4">
            <View className="flex-1">
              <Text className="text-body-sm mb-1" style={{ color: colors.onSurfaceVariant }}>专注时长（分钟）</Text>
              <TextInput
                value={focusMinutes}
                onChangeText={setFocusMinutes}
                keyboardType="number-pad"
                className="rounded-lg p-3 border"
                style={{ color: colors.onSurface, backgroundColor: colors.surfaceContainer, borderColor: colors.outlineVariant }}
              />
            </View>
            <View className="flex-1">
              <Text className="text-body-sm mb-1" style={{ color: colors.onSurfaceVariant }}>休息时长（分钟）</Text>
              <TextInput
                value={restMinutes}
                onChangeText={setRestMinutes}
                keyboardType="number-pad"
                className="rounded-lg p-3 border"
                style={{ color: colors.onSurface, backgroundColor: colors.surfaceContainer, borderColor: colors.outlineVariant }}
              />
            </View>
          </View>
          <View className="flex-row gap-3 mb-2">
            <View className="flex-1">
              <Button
                title={saving ? '保存中...' : justAdded ? '已添加！' : '添加到队列'}
                variant="filled"
                onPress={handleSave}
                disabled={saving}
                icon={justAdded ? <Ionicons name="checkmark" size={18} color={colors.onPrimary} /> : <Ionicons name="add" size={18} color={colors.onPrimary} />}
              />
            </View>
          </View>
          {justAdded && (
            <Text className="text-body-sm text-center mb-2" style={{ color: colors.primary }}>
              已添加到队列，可继续添加或修改时长再次添加
            </Text>
          )}
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                title="返回"
                variant="outlined"
                onPress={() => router.back()}
              />
            </View>
            <View className="flex-1">
              <Button
                title="查看队列"
                variant="text"
                onPress={() => router.replace('/queue/manage')}
              />
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
