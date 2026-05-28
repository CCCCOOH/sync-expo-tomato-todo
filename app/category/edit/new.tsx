import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Button,
  TextInput,
  Card,
  ColorPicker,
  IconPicker,
  Loading,
} from '@/components/ui';
import { useCategoryService } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';

/**
 * New category page.
 *
 * Form with name input, ColorPicker, and IconPicker.
 * Saves the new category and navigates back on success.
 */
export default function NewCategoryPage() {
  const router = useRouter();
  const { colors } = useTheme();
  const categoryService = useCategoryService();

  const [name, setName] = useState('');
  const [color, setColor] = useState('#6750A4');
  const [icon, setIcon] = useState('folder');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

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
    if (!categoryService || !validate()) return;
    setSaving(true);
    try {
      await categoryService.create({
        name: name.trim(),
        color,
        icon,
      });
      router.back();
    } catch (e) {
      const message = e instanceof Error ? e.message : '保存失败';
      Alert.alert('错误', message);
    } finally {
      setSaving(false);
    }
  }, [categoryService, name, color, icon, validate, router]);

  // ---- Render ---------------------------------------------------------------

  if (!categoryService) return <Loading />;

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

      <Card className="mb-6">
        <Text className="text-title-sm mb-3" style={{ color: colors.onSurface }}>选择图标</Text>
        <IconPicker
          selectedKey={icon}
          onSelect={(i) => setIcon(i)}
        />
      </Card>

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
            disabled={!name.trim()}
            loading={saving}
          />
        </View>
      </View>
    </ScrollView>
  );
}
