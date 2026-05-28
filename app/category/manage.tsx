import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Loading, EmptyState, Button, Card } from '@/components/ui';
import { useTaskServices } from '@/modules/task/hooks';
import { useTheme } from '@/theme/ThemeContext';
import { useConfirm } from '@/hooks/useConfirm';
import type { Category } from '@/modules/task/types';

/**
 * Category management list page.
 *
 * Displays all categories in a FlatList with swipe-to-delete,
 * drag-to-reorder hint, and a FAB to create new categories.
 */
export default function CategoryManagePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const services = useTaskServices();
  const { confirm } = useConfirm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCategories = useCallback(async () => {
    if (!services) return;
    const list = await services.categoryService.list();
    setCategories(list);
    setLoading(false);
    setRefreshing(false);
  }, [services]);

  React.useEffect(() => {
    if (services) {
      loadCategories();
    }
  }, [services, loadCategories]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadCategories();
  }, [loadCategories]);

  const handleDelete = useCallback(
    async (category: Category) => {
      const result = await confirm('delete-category', { name: category.name });
      if (result !== 'confirm') return;
      await services?.categoryService.delete(category.id);
      await loadCategories();
    },
    [services, loadCategories, confirm],
  );

  const handleEdit = useCallback(
    (category: Category) => {
      router.push(`/category/edit/${category.id}`);
    },
    [router],
  );

  const handleNew = useCallback(() => {
    router.push('/category/edit/new');
  }, [router]);

  // ---- Render ---------------------------------------------------------------

  if (!services) return <Loading />;

  const renderItem = ({ item }: { item: Category }) => (
    <TouchableOpacity
      onPress={() => handleEdit(item)}
      onLongPress={() => handleDelete(item)}
      className="mx-4 mb-2"
      activeOpacity={0.7}
    >
      <Card className="flex-row items-center">
        {/* Color indicator */}
        <View
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: item.color }}
        >
          <Text className="text-lg">
            {PRESET_ICONS.find((i) => i.key === item.icon)?.emoji ?? '📁'}
          </Text>
        </View>

        {/* Category info */}
        <View className="flex-1">
          <Text className="text-body-lg font-medium" style={{ color: colors.onSurface }}>
            {item.name}
          </Text>
          <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>
            {item.icon} · 排序: {item.sortOrder}
          </Text>
        </View>

        {/* Delete button */}
        <TouchableOpacity
          onPress={() => handleDelete(item)}
          className="ml-2 p-2"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={`删除分类 ${item.name}`}
        >
          <Text className="text-body-sm" style={{ color: colors.error }}>删除</Text>
        </TouchableOpacity>
      </Card>
    </TouchableOpacity>
  );

  if (loading) return <Loading />;

  return (
    <View className="flex-1" style={{ backgroundColor: colors.surface }}>
      {categories.length === 0 ? (
        <EmptyState
          title="还没有分类"
          description="创建分类来组织你的专注任务"
        />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingVertical: 12 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        />
      )}

      {/* FAB for new category */}
      <View className="absolute bottom-6 right-6">
        <Button
          title="+ 新建"
          variant="filled"
          onPress={handleNew}
        />
      </View>
    </View>
  );
}

// Local re-export from IconPicker for emoji lookup in the list
const PRESET_ICONS = [
  { key: 'folder', emoji: '📁' },
  { key: 'book', emoji: '📖' },
  { key: 'code', emoji: '💻' },
  { key: 'sports', emoji: '🏃' },
  { key: 'music', emoji: '🎵' },
  { key: 'work', emoji: '💼' },
  { key: 'study', emoji: '📝' },
  { key: 'heart', emoji: '❤️' },
  { key: 'star', emoji: '⭐' },
  { key: 'home', emoji: '🏠' },
  { key: 'art', emoji: '🎨' },
  { key: 'plant', emoji: '🌱' },
  { key: 'coffee', emoji: '☕' },
  { key: 'bulb', emoji: '💡' },
  { key: 'chat', emoji: '💬' },
  { key: 'calendar', emoji: '📅' },
];
