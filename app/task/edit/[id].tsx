import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  TextInput,
  Card,
  Loading,
  EmptyState,
} from '@/components/ui';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import { useConfirm } from '@/hooks/useConfirm';
import type { Category, Task } from '@/modules/task/types';

/**
 * Edit task page.
 *
 * Pre-fills existing task data. Supports updating fields, toggling
 * archive status, and deleting the task.
 */
export default function EditTaskPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();

  const [task, setTask] = useState<Task | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [focusDuration, setFocusDuration] = useState('');
  const [restDuration, setRestDuration] = useState('');
  const [isArchived, setIsArchived] = useState(false);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  // Load existing task data and categories
  useEffect(() => {
    if (!services || !id) return;
    (async () => {
      const [t, catList] = await Promise.all([
        services.taskService.getById(id),
        services.categoryService.list(),
      ]);
      if (t) {
        setTask(t);
        setName(t.name);
        setSelectedCategoryId(t.categoryId);
        setFocusDuration(String(Math.round(t.defaultFocusDuration / 60)));
        setRestDuration(String(Math.round(t.defaultRestDuration / 60)));
        setIsArchived(t.isArchived);
      }
      setCategories(catList);
      setLoading(false);
    })();
  }, [services, id]);

  const validate = useCallback((): boolean => {
    if (name.trim().length === 0) {
      setError('请输入任务名称');
      return false;
    }
    if (name.trim().length > 100) {
      setError('名称不能超过 100 个字符');
      return false;
    }
    if (!selectedCategoryId) {
      setError('请选择一个分类');
      return false;
    }
    const focusMin = parseInt(focusDuration, 10);
    const restMin = parseInt(restDuration, 10);
    if (isNaN(focusMin) || focusMin < 1 || focusMin > 180) {
      setError('专注时长必须在 1-180 分钟之间');
      return false;
    }
    if (isNaN(restMin) || restMin < 0 || restMin > 60) {
      setError('休息时长必须在 0-60 分钟之间');
      return false;
    }
    setError(undefined);
    return true;
  }, [name, selectedCategoryId, focusDuration, restDuration]);

  const handleSave = useCallback(async () => {
    if (!services || !id || !validate()) return;
    setSaving(true);
    try {
      const updated = await services.taskService.update(id, {
        name: name.trim(),
        categoryId: selectedCategoryId,
        defaultFocusDuration: parseInt(focusDuration, 10) * 60,
        defaultRestDuration: parseInt(restDuration, 10) * 60,
      });
      if (updated) {
        router.back();
      } else {
        Alert.alert('错误', '任务不存在或已被删除');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '保存失败';
      Alert.alert('错误', message);
    } finally {
      setSaving(false);
    }
  }, [services, id, name, selectedCategoryId, focusDuration, restDuration, validate, router]);

  const handleToggleArchive = useCallback(async () => {
    if (!services || !id) return;
    setArchiving(true);
    try {
      if (isArchived) {
        await services.taskService.unarchive(id);
        setIsArchived(false);
      } else {
        await services.taskService.archive(id);
        setIsArchived(true);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '操作失败';
      Alert.alert('错误', message);
    } finally {
      setArchiving(false);
    }
  }, [services, id, isArchived]);

  const handleDelete = useCallback(async () => {
    if (!services || !id || !task) return;
    const result = await confirm('delete-task', { name: task.name });
    if (result !== 'confirm') return;
    setDeleting(true);
    try {
      await services.taskService.delete(id);
      router.back();
    } catch (e) {
      const message = e instanceof Error ? e.message : '删除失败';
      Alert.alert('错误', message);
    } finally {
      setDeleting(false);
    }
  }, [services, id, task, confirm, router]);

  // ---- Render ---------------------------------------------------------------

  if (loading) return <Loading />;
  if (!task) {
    return (
      <EmptyState
        title="任务未找到"
        description="该任务可能已被删除"
      />
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Task name */}
      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>任务名称</Text>
        <TextInput
          label="名称"
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (error) setError(undefined);
          }}
          placeholder="输入任务名称"
          error={error?.includes('名称') ? error : undefined}
          maxLength={100}
          autoCapitalize="none"
        />
      </Card>

      {/* Category selector */}
      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>选择分类</Text>
        {categories.length === 0 ? (
          <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>
            暂无分类
          </Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {categories.map((cat) => {
              const isSelected = cat.id === selectedCategoryId;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedCategoryId(cat.id)}
                  className="flex-row items-center rounded-full px-3 py-2 border"
                  style={{
                    backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
                    borderColor: isSelected ? colors.primary : colors.outlineVariant,
                  }}
                  activeOpacity={0.7}
                >
                  <View
                    className="w-4 h-4 rounded-full mr-1.5"
                    style={{ backgroundColor: cat.color }}
                  />
                  <Text
                    className="text-label-lg"
                    style={{ color: isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant }}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {error?.includes('分类') ? (
          <Text className="text-body-sm mt-1 ml-1" style={{ color: colors.error }}>{error}</Text>
        ) : null}
      </Card>

      {/* Default durations */}
      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>默认时长（分钟）</Text>

        <View className="mb-3">
          <TextInput
            label="专注时长（分钟）"
            value={focusDuration}
            onChangeText={(text) => {
              setFocusDuration(text);
              if (error) setError(undefined);
            }}
            placeholder="25"
            keyboardType="numeric"
            maxLength={3}
          />
        </View>

        <View>
          <TextInput
            label="休息时长（分钟）"
            value={restDuration}
            onChangeText={(text) => {
              setRestDuration(text);
              if (error) setError(undefined);
            }}
            placeholder="5"
            keyboardType="numeric"
            maxLength={2}
          />
        </View>
      </Card>

      {/* Overall error */}
      {error && !error.includes('名称') && !error.includes('分类') ? (
        <Text className="text-body-sm mb-3" style={{ color: colors.error }}>{error}</Text>
      ) : null}

      {/* Action buttons */}
      <View className="flex-row gap-3 mb-4">
        <View className="flex-1">
          <Button
            title="取消"
            variant="outlined"
            onPress={() => router.back()}
          />
        </View>
        <View className="flex-1">
          <Button
            title="保存"
            variant="filled"
            onPress={handleSave}
            disabled={!name.trim() || !selectedCategoryId}
            loading={saving}
          />
        </View>
      </View>

      {/* Archive toggle */}
      <View className="mb-4">
        <Button
          title={isArchived ? '取消归档' : '归档任务'}
          variant="outlined"
          onPress={handleToggleArchive}
          loading={archiving}
        />
      </View>

      {/* Delete */}
      <View className="border-t pt-4 mt-2" style={{ borderColor: colors.outlineVariant }}>
        <Button
          title="删除任务"
          variant="text"
          onPress={handleDelete}
          loading={deleting}
        />
      </View>
    </ScrollView>
  );
}
