import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Button,
  TextInput,
  Card,
  Loading,
} from '@/components/ui';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import type { Category } from '@/modules/task/types';

/**
 * New task page.
 *
 * Form with name input, category selector, default focus duration,
 * and default rest duration. Validates category existence before saving.
 */
export default function NewTaskPage() {
  const router = useRouter();
  const { colors } = useTheme();
  const services = useTaskServices();

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [focusDuration, setFocusDuration] = useState('25');
  const [restDuration, setRestDuration] = useState('5');
  const [saving, setSaving] = useState(false);
  const [loadingCats, setLoadingCats] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);

  // Load categories for the selector
  useEffect(() => {
    if (!services) return;
    (async () => {
      const list = await services.categoryService.list();
      setCategories(list);
      if (list.length > 0) {
        setSelectedCategoryId(list[0].id);
      }
      setLoadingCats(false);
    })();
  }, [services]);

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
    if (!services || !validate()) return;
    setSaving(true);
    try {
      await services.taskService.create({
        categoryId: selectedCategoryId!,
        name: name.trim(),
        defaultFocusDuration: parseInt(focusDuration, 10) * 60,
        defaultRestDuration: parseInt(restDuration, 10) * 60,
      });
      router.back();
    } catch (e) {
      const message = e instanceof Error ? e.message : '保存失败';
      Alert.alert('错误', message);
    } finally {
      setSaving(false);
    }
  }, [services, selectedCategoryId, name, focusDuration, restDuration, validate, router]);

  // ---- Render ---------------------------------------------------------------

  if (!services || loadingCats) return <Loading />;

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
            暂无分类，请先创建分类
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
      <View className="flex-row gap-3">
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
    </ScrollView>
  );
}
