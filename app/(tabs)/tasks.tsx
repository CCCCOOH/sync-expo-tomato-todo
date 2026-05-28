import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Animated,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { Button, Loading, EmptyState, TextInput } from '@/components/ui';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import { useConfirm } from '@/hooks/useConfirm';
import type { Category, Task } from '@/modules/task/types';

interface GroupedData {
  category: Category;
  tasks: Task[];
}

export default function TasksPage() {
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();
  const [grouped, setGrouped] = useState<GroupedData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  // Management mode state
  const [manageMode, setManageMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchArchiving, setBatchArchiving] = useState(false);

  // Track swipeable refs to close open rows when another opens
  const swipeableRefs = new Map<string, Swipeable | null>();

  const loadData = useCallback(async () => {
    if (!services) return;
    const map = await services.taskService.listAll();
    const data: GroupedData[] = Array.from(map.values());
    setGrouped(data);
    setLoading(false);
    setRefreshing(false);
  }, [services]);

  useFocusEffect(
    useCallback(() => {
      if (!services) return;
      loadData();
    }, [services, loadData]),
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleTaskPress = useCallback(
    (task: Task) => {
      if (manageMode) {
        toggleSelect(task.id);
      } else {
        router.push(`/task/${task.id}`);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [manageMode, selectedIds, router],
  );

  const handleNewTask = useCallback(() => {
    router.push('/task/edit/new');
  }, [router]);

  const handleManageCategories = useCallback(() => {
    router.push('/category/manage');
  }, [router]);

  const handleEditTask = useCallback(
    (task: Task) => {
      router.push(`/task/edit/${task.id}`);
    },
    [router],
  );

  // ---- Selection helpers ----------------------------------------------------

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Keep a ref of all currently visible task IDs for selectAll
  const visibleIdsRef = useRef<string[]>([]);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(visibleIdsRef.current));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const enterManageMode = useCallback(() => {
    setManageMode(true);
    clearSelection();
  }, [clearSelection]);

  const exitManageMode = useCallback(() => {
    setManageMode(false);
    clearSelection();
  }, [clearSelection]);

  // ---- Individual delete via swipe ------------------------------------------

  const handleDeleteTask = useCallback(
    async (task: Task) => {
      if (!services) return;
      const result = await confirm('delete-task', { name: task.name });
      if (result !== 'confirm') return;
      await services.taskService.delete(task.id);
      await loadData();
    },
    [services, confirm, loadData],
  );

  // ---- Batch operations -----------------------------------------------------

  const handleBatchDelete = useCallback(async () => {
    if (!services || selectedIds.size === 0) return;
    const result = await confirm('batch-delete-tasks', {
      count: String(selectedIds.size),
    });
    if (result !== 'confirm') return;
    setBatchDeleting(true);
    try {
      for (const id of selectedIds) {
        await services.taskService.delete(id);
      }
      clearSelection();
      await loadData();
    } catch {
      /* ignore */
    }
    setBatchDeleting(false);
  }, [services, selectedIds, confirm, loadData, clearSelection]);

  const handleBatchArchive = useCallback(async () => {
    if (!services || selectedIds.size === 0) return;
    setBatchArchiving(true);
    try {
      for (const id of selectedIds) {
        await services.taskService.archive(id);
      }
      clearSelection();
      await loadData();
    } catch {
      /* ignore */
    }
    setBatchArchiving(false);
  }, [services, selectedIds, loadData, clearSelection]);

  // ---- Render right action for swipeable rows -------------------------------

  const renderRightActions = useCallback(
    (
      _progress: Animated.AnimatedInterpolation<number>,
      _dragX: Animated.AnimatedInterpolation<number>,
      task: Task,
    ) => {
      return (
        <TouchableOpacity
          onPress={() => handleDeleteTask(task)}
          className="rounded-xl ml-2 mb-2 items-center justify-center px-5"
          style={{ backgroundColor: '#FF1744' }}
        >
          <Ionicons name="trash-outline" size={22} color="#FFFFFF" />
          <Text className="text-label-sm mt-1" style={{ color: '#FFFFFF' }}>
            删除
          </Text>
        </TouchableOpacity>
      );
    },
    [colors.error, handleDeleteTask],
  );

  // ---- Filtering ------------------------------------------------------------

  const filtered = grouped
    .map((g) => ({
      ...g,
      tasks: g.tasks.filter(
        (t) =>
          !t.isArchived &&
          (search.trim() === '' ||
            t.name.toLowerCase().includes(search.toLowerCase())),
      ),
    }))
    .filter((g) => g.tasks.length > 0);

  // Update visible IDs ref for selectAll
  visibleIdsRef.current = [];
  for (const g of filtered) {
    for (const t of g.tasks) {
      visibleIdsRef.current.push(t.id);
    }
  }

  if (loading) return <Loading />;

  return (
    <View className="flex-1" style={{ backgroundColor: colors.surface }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.category.id}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: manageMode ? 120 : 100,
        }}
        ListHeaderComponent={
          <View className="mb-4">
            <View className="flex-row items-center gap-3 mb-4">
              <View className="flex-1">
                <TextInput
                  placeholder="搜索任务..."
                  value={search}
                  onChangeText={setSearch}
                  autoCapitalize="none"
                />
              </View>
              <TouchableOpacity onPress={handleManageCategories}>
                <Text className="text-label-md" style={{ color: colors.primary }}>
                  管理分类
                </Text>
              </TouchableOpacity>
              {!manageMode ? (
                <TouchableOpacity onPress={enterManageMode}>
                  <Text className="text-label-md" style={{ color: colors.primary }}>
                    管理
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={exitManageMode}>
                  <Text className="text-label-md" style={{ color: colors.primary }}>
                    完成
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Manage mode actions */}
            {manageMode && (
              <View className="flex-row items-center justify-between mb-2">
                <TouchableOpacity onPress={selectAll}>
                  <Text className="text-label-md" style={{ color: colors.primary }}>
                    全选
                  </Text>
                </TouchableOpacity>
                {selectedIds.size > 0 && (
                  <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>
                    已选 {selectedIds.size} 项
                  </Text>
                )}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="还没有任务"
            description="创建任务来组织你的专注目标"
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <View className="mb-4">
            {/* Category header */}
            <View className="flex-row items-center mb-2 ml-1">
              <View
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: item.category.color }}
              />
              <Text className="text-title-sm" style={{ color: colors.primary }}>
                {item.category.name}
              </Text>
              <Text
                className="text-body-sm ml-2"
                style={{ color: colors.onSurfaceVariant }}
              >
                {item.tasks.length}
              </Text>
            </View>

            {/* Task rows */}
            {item.tasks.map((task) => {
              const isSelected = selectedIds.has(task.id);

              if (manageMode) {
                // ---- Manage mode: checkbox + plain row ----
                return (
                  <TouchableOpacity
                    key={task.id}
                    onPress={() => toggleSelect(task.id)}
                    className="rounded-xl p-4 mb-2 border flex-row items-center"
                    style={{
                      backgroundColor: isSelected
                        ? colors.primaryContainer
                        : colors.surfaceContainerHigh,
                      borderColor: isSelected
                        ? colors.primary
                        : colors.outlineVariant,
                    }}
                    activeOpacity={0.7}
                  >
                    <View
                      className="w-6 h-6 rounded border-2 items-center justify-center mr-3"
                      style={{
                        borderColor: isSelected
                          ? colors.primary
                          : colors.onSurfaceVariant,
                        backgroundColor: isSelected
                          ? colors.primary
                          : 'transparent',
                      }}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={16} color={colors.onPrimary} />
                      )}
                    </View>
                    <View className="flex-1">
                      <Text
                        className="text-body-lg font-medium"
                        style={{ color: colors.onSurface }}
                      >
                        {task.name}
                      </Text>
                      <Text
                        className="text-body-sm mt-1"
                        style={{ color: colors.onSurfaceVariant }}
                      >
                        {Math.round(task.defaultFocusDuration / 60)}分专注 ·{' '}
                        {Math.round(task.defaultRestDuration / 60)}分休息
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }

              // ---- Normal mode: swipeable row ----
              return (
                <Swipeable
                  key={task.id}
                  ref={(ref) => {
                    swipeableRefs.set(task.id, ref);
                  }}
                  renderRightActions={(progress, dragX) =>
                    renderRightActions(progress, dragX, task)
                  }
                  friction={2}
                  rightThreshold={40}
                  onSwipeableWillOpen={() => {
                    // Close other open swipeables
                    swipeableRefs.forEach((ref, otherId) => {
                      if (otherId !== task.id) ref?.close();
                    });
                  }}
                >
                  <TouchableOpacity
                    onPress={() => handleTaskPress(task)}
                    onLongPress={() => handleEditTask(task)}
                    className="rounded-xl p-4 mb-2 border"
                    style={{
                      backgroundColor: colors.surfaceContainerHigh,
                      borderColor: colors.outlineVariant,
                    }}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text
                          className="text-body-lg font-medium"
                          style={{ color: colors.onSurface }}
                        >
                          {task.name}
                        </Text>
                        <Text
                          className="text-body-sm mt-1"
                          style={{ color: colors.onSurfaceVariant }}
                        >
                          {Math.round(task.defaultFocusDuration / 60)}分专注 ·{' '}
                          {Math.round(task.defaultRestDuration / 60)}分休息
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.onSurfaceVariant}
                      />
                    </View>
                  </TouchableOpacity>
                </Swipeable>
              );
            })}
          </View>
        )}
      />

      {/* FAB — hidden in manage mode */}
      {!manageMode && (
        <View className="absolute bottom-6 right-6">
          <Button title="+ 新建任务" variant="filled" onPress={handleNewTask} />
        </View>
      )}

      {/* Batch action bar — shown in manage mode with selection */}
      {manageMode && selectedIds.size > 0 && (
        <View
          className="absolute bottom-0 left-0 right-0 px-4 py-4 border-t flex-row gap-3"
          style={{
            backgroundColor: colors.surfaceContainerHigh,
            borderColor: colors.outlineVariant,
          }}
        >
          <View className="flex-1">
            <Button
              title="归档"
              variant="outlined"
              onPress={handleBatchArchive}
              loading={batchArchiving}
            />
          </View>
          <View className="flex-1">
            <Button
              title={`删除 (${selectedIds.size})`}
              variant="filled"
              onPress={handleBatchDelete}
              loading={batchDeleting}
            />
          </View>
        </View>
      )}
    </View>
  );
}
