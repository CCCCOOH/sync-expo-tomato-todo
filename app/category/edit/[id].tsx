import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  TextInput,
  Card,
  ColorPicker,
  IconPicker,
  Loading,
  EmptyState,
} from '@/components/ui';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import { useConfirm } from '@/hooks/useConfirm';
import type { Category } from '@/modules/task/types';

/**
 * Edit category page.
 *
 * Pre-fills existing category data. Supports updating fields and
 * deleting the category (with confirm dialog via Alert as a simpler
 * alternative to the global useConfirm context).
 */
export default function EditCategoryPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const services = useTaskServices();

  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6750A4');
  const [icon, setIcon] = useState('folder');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  // Load existing category data
  useEffect(() => {
    if (!services || !id) return;
    (async () => {
      const cat = await services.categoryService.update(id, {});
      if (cat) {
        setCategory(cat);
        setName(cat.name);
        setColor(cat.color);
        setIcon(cat.icon);
      }
      setLoading(false);
    })();
  }, [services, id]);

  const validate = useCallback((): boolean => {
    if (name.trim().length === 0) {
      setError('请输入分类名称');
      return false;
    }
    if (name.trim().length > 50) {
      setError('名称不能超过 50 个字符');
      return false;
    }
    setError(undefined);
    return true;
  }, [name]);

  const handleSave = useCallback(async () => {
    if (!services || !id || !validate()) return;
    setSaving(true);
    try {
      const updated = await services.categoryService.update(id, {
        name: name.trim(),
        color,
        icon,
      });
      if (updated) {
        router.back();
      } else {
        Alert.alert('错误', '分类不存在或已被删除');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '保存失败';
      Alert.alert('错误', message);
    } finally {
      setSaving(false);
    }
  }, [services, id, name, color, icon, validate, router]);

  const handleDelete = useCallback(async () => {
    if (!services || !id || !category) return;
    const result = await confirm('delete-category', { name: category.name });
    if (result !== 'confirm') return;
    setDeleting(true);
    try {
      await services.categoryService.delete(id);
      router.back();
    } catch (e) {
      const message = e instanceof Error ? e.message : '删除失败';
      Alert.alert('错误', message);
    } finally {
      setDeleting(false);
    }
  }, [services, id, category, confirm, router]);

  // ---- Render ---------------------------------------------------------------

  if (loading) return <Loading />;
  if (!category) {
    return (
      <EmptyState
        title="分类未找到"
        description="该分类可能已被删除"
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
      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>分类名称</Text>
        <TextInput
          label="名称"
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (error) setError(undefined);
          }}
          placeholder="输入分类名称"
          error={error}
          maxLength={50}
          autoCapitalize="none"
        />
      </Card>

      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>选择颜色</Text>
        <ColorPicker
          selectedColor={color}
          onSelect={(c) => setColor(c)}
        />
      </Card>

      <Card className="mb-4">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>选择图标</Text>
        <IconPicker
          selectedKey={icon}
          onSelect={(i) => setIcon(i)}
        />
      </Card>

      {/* Save / Cancel */}
      <View className="flex-row gap-3 mb-6">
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
            disabled={!name.trim()}
            loading={saving}
          />
        </View>
      </View>

      {/* Delete (destructive action at bottom) */}
      <View className="border-t pt-4 mt-2" style={{ borderColor: colors.outlineVariant }}>
        <Button
          title="删除分类"
          variant="text"
          onPress={handleDelete}
          loading={deleting}
        />
      </View>
    </ScrollView>
  );
}
