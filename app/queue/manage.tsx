import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useTaskServices } from '@/modules/task/hooks';
import type { EnrichedQueueItem } from '@/modules/queue/queue.service';
import { Button, EmptyState, Loading } from '@/components/ui';
import { useConfirm } from '@/hooks/useConfirm';

export default function QueueManagePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();
  const [items, setItems] = useState<EnrichedQueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    if (!services) return;
    const list = await services.queueService.listEnriched();
    setItems(list);
    setLoading(false);
  }, [services]);

  useEffect(() => {
    if (services) loadItems();
  }, [services, loadItems]);

  const handleMoveUp = useCallback(async (index: number) => {
    if (index <= 0 || !services) return;
    const updated = [...items];
    [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
    setItems(updated);
    await services.queueService.reorder(updated.map((i) => i.id));
  }, [items, services]);

  const handleMoveDown = useCallback(async (index: number) => {
    if (index >= items.length - 1 || !services) return;
    const updated = [...items];
    [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
    setItems(updated);
    await services.queueService.reorder(updated.map((i) => i.id));
  }, [items, services]);

  const handleDelete = useCallback(async (item: EnrichedQueueItem) => {
    if (!services) return;
    const result = await confirm('delete-task', { name: item.taskName });
    if (result !== 'confirm') return;
    await services.queueService.remove(item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }, [services, confirm]);

  const handleClearAll = useCallback(async () => {
    if (!services) return;
    const result = await confirm('clear-all-data');
    if (result !== 'confirm') return;
    await services.queueService.clear();
    setItems([]);
  }, [services, confirm]);

  if (loading) return <Loading />;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-headline-sm" style={{ color: colors.onSurface }}>队列管理</Text>
        <View className="flex-row gap-2">
          {items.length > 0 && (
            <>
              <TouchableOpacity onPress={handleClearAll} className="px-3 py-2 rounded-full border" style={{ borderColor: colors.outlineVariant }}>
                <Text className="text-label-md" style={{ color: colors.error }}>清空</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/queue/execute')}
                className="px-4 py-2 rounded-full"
                style={{ backgroundColor: colors.primary }}
              >
                <Text className="text-label-lg" style={{ color: colors.onPrimary }}>开始</Text>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity
            onPress={() => router.push('/queue/edit')}
            className="flex-row items-center"
          >
            <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="list-outline" size={48} color={colors.onSurfaceVariant} />}
          title="队列为空"
          description="添加任务到队列，规划你的专注序列"
        />
      ) : (
        <View className="rounded-xl border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          {items.map((item, index) => (
            <View
              key={item.id}
              className={`p-4 ${index < items.length - 1 ? 'border-b' : ''}`}
              style={index < items.length - 1 ? { borderColor: colors.outlineVariant } : undefined}
            >
              <View className="flex-row items-center">
                {/* Order controls */}
                <View className="mr-2">
                  <TouchableOpacity
                    onPress={() => handleMoveUp(index)}
                    disabled={index === 0}
                    className="p-1"
                  >
                    <Ionicons name="chevron-up" size={16} color={index === 0 ? colors.outlineVariant : colors.onSurfaceVariant} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleMoveDown(index)}
                    disabled={index === items.length - 1}
                    className="p-1"
                  >
                    <Ionicons name="chevron-down" size={16} color={index === items.length - 1 ? colors.outlineVariant : colors.onSurfaceVariant} />
                  </TouchableOpacity>
                </View>

                {/* Timeline dot */}
                <View className="items-center mr-3">
                  <View className="w-2 h-2 rounded-full" style={{ backgroundColor: item.categoryColor }} />
                  {index < items.length - 1 && (
                    <View className="w-0.5 h-6 mt-0.5" style={{ backgroundColor: colors.outlineVariant }} />
                  )}
                </View>

                {/* Item info */}
                <View className="flex-1">
                  <Text className="text-body-lg" style={{ color: colors.onSurface }}>{item.taskName}</Text>
                  <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
                    {item.categoryName} · 专注 {Math.round(item.focusDuration / 60)}分钟 · 休息 {Math.round(item.restDuration / 60)}分钟
                  </Text>
                </View>

                <TouchableOpacity onPress={() => handleDelete(item)} className="p-2">
                  <Ionicons name="trash-outline" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
