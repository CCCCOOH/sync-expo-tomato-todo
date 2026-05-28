import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { EncouragementRepository } from '@/storage/repositories/encouragement.repo';
import { EncouragementService } from '@/modules/encouragement/encouragement.service';
import type { Encouragement } from '@/modules/encouragement/types';
import { Button, Loading } from '@/components/ui';
import { useConfirm } from '@/hooks/useConfirm';

export default function EncouragementPage() {
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const [service, setService] = useState<EncouragementService | null>(null);
  const [phrases, setPhrases] = useState<Encouragement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newText, setNewText] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    (async () => {
      const db = await initDatabase('syncodo.db');
      const repo = new EncouragementRepository(db);
      const svc = new EncouragementService(repo);
      setService(svc);
      const all = await svc.listAll();
      setPhrases(all);
      setLoading(false);
    })();
  }, []);

  const handleAdd = useCallback(async () => {
    if (!service || !newText.trim()) return;
    setAdding(true);
    try {
      const created = await service.add(newText.trim());
      setPhrases((prev) => [...prev, created]);
      setNewText('');
      setShowAdd(false);
    } catch { /* ignore */ }
    setAdding(false);
  }, [service, newText]);

  const handleDelete = useCallback(async (phrase: Encouragement) => {
    if (!service) return;
    const result = await confirm('delete-category', { name: phrase.text });
    if (result !== 'confirm') return;
    try {
      await service.delete(phrase.id);
      setPhrases((prev) => prev.filter((p) => p.id !== phrase.id));
    } catch { /* ignore */ }
  }, [service, confirm]);

  if (loading) return <Loading />;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-headline-sm" style={{ color: colors.onSurface }}>鼓励语管理</Text>
        <TouchableOpacity onPress={() => setShowAdd(!showAdd)} className="flex-row items-center">
          <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
          <Text className="text-label-lg ml-1" style={{ color: colors.primary }}>添加</Text>
        </TouchableOpacity>
      </View>

      {showAdd && (
        <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <TextInput
            value={newText}
            onChangeText={setNewText}
            placeholder="输入新的鼓励语..."
            placeholderTextColor={colors.onSurfaceVariant}
            className="rounded-lg p-3 mb-3 border"
            style={{ color: colors.onSurface, backgroundColor: colors.surfaceContainer }}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
          />
          <View className="flex-row justify-end gap-2">
            <Button title="取消" variant="text" onPress={() => { setShowAdd(false); setNewText(''); }} />
            <Button title="添加" variant="filled" onPress={handleAdd} disabled={!newText.trim() || adding} />
          </View>
        </View>
      )}

      <View className="rounded-xl border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        {phrases.map((phrase, i) => (
          <View
            key={phrase.id}
            className={`flex-row items-center justify-between p-4 ${i < phrases.length - 1 ? 'border-b' : ''}`}
            style={i < phrases.length - 1 ? { borderBottomColor: colors.outlineVariant } : undefined}
          >
            <View className="flex-1 mr-3">
              <Text className="text-body-lg" style={{ color: colors.onSurface }}>{phrase.text}</Text>
              <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>
                {phrase.isBuiltin ? '内置' : '自定义'}
              </Text>
            </View>
            {!phrase.isBuiltin && (
              <TouchableOpacity onPress={() => handleDelete(phrase)} className="p-2">
                <Ionicons name="trash-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        ))}
        {phrases.length === 0 && (
          <View className="p-8 items-center">
            <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>暂无鼓励语</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
