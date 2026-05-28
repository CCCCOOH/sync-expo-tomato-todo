import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { Button } from '@/components/ui';
import { useConfirm } from '@/hooks/useConfirm';

export default function DataImportPage() {
  const { colors } = useTheme();
  const { confirm } = useConfirm();
  const [importing, setImporting] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const handlePickAndImport = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/csv', 'text/comma-separated-values'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      const f = new File(asset.uri);
      const content = await f.text();
      let data: any;
      try {
        data = JSON.parse(content);
      } catch {
        setLastResult('无法解析文件：仅支持 JSON 格式');
        return;
      }

      if (!data.sessions || !Array.isArray(data.sessions)) {
        setLastResult('文件格式不正确：缺少 sessions 字段');
        return;
      }

      const db = await initDatabase('syncodo.db');
      const sessionRepo = new FocusSessionRepository(db);
      let conflictCount = 0;
      for (const s of data.sessions) {
        const existing = await sessionRepo.findById(s.id);
        if (existing) conflictCount++;
      }

      if (conflictCount > 0) {
        const result = await confirm('import-replace');
        if (result !== 'confirm') { setLastResult(`导入已取消（${conflictCount} 条冲突）`); return; }
      }

      setImporting(true);
      if (data.categories) {
        const categoryRepo = new CategoryRepository(db);
        for (const c of data.categories) { try { await categoryRepo.create(c); } catch { /* skip */ } }
      }
      if (data.tasks) {
        const taskRepo = new TaskRepository(db);
        for (const t of data.tasks) { try { await taskRepo.create(t); } catch { /* skip */ } }
      }
      let imported = 0;
      for (const s of data.sessions) {
        try { await sessionRepo.create(s); imported++; } catch { /* skip */ }
      }
      setLastResult(`导入完成：${imported} 条记录`);
      setImporting(false);
    } catch (e) {
      setLastResult('导入失败：' + (e instanceof Error ? e.message : '未知错误'));
      setImporting(false);
    }
  }, [confirm]);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>导入说明</Text>
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>1. 选择从 SyncTodo 导出的 JSON 文件</Text>
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>2. 系统会检测数据冲突（相同 ID）</Text>
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>3. 确认后数据将合并到当前数据库</Text>
        <Text className="text-body-sm" style={{ color: colors.error }}>导入不可撤销，建议先导出备份</Text>
      </View>

      <Button title={importing ? '导入中...' : '选择文件并导入'} variant="filled" onPress={handlePickAndImport} disabled={importing}
        icon={<Ionicons name="document-outline" size={18} color={colors.onPrimary} />} />

      {lastResult && (
        <View className="rounded-xl p-4 mt-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-body-md" style={{ color: lastResult.includes('失败') ? colors.error : colors.onSurface }}>{lastResult}</Text>
        </View>
      )}
    </ScrollView>
  );
}
