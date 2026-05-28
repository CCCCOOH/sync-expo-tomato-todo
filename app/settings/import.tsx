import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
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

export default function ImportPage() {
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
        setLastResult('无法解析文件：仅支持 JSON 格式的 SyncTodo 导出文件');
        return;
      }

      if (!data.sessions || !Array.isArray(data.sessions)) {
        setLastResult('文件格式不正确：缺少 sessions 字段');
        return;
      }

      // Detect conflicts
      const db = await initDatabase('syncodo.db');
      const sessionRepo = new FocusSessionRepository(db);
      let conflictCount = 0;
      for (const s of data.sessions) {
        const existing = await sessionRepo.findById(s.id);
        if (existing) conflictCount++;
      }

      if (conflictCount > 0) {
        const result = await confirm('import-replace');
        if (result !== 'confirm') {
          setLastResult(`导入已取消（发现 ${conflictCount} 条可能冲突的记录）`);
          return;
        }
      }

      setImporting(true);

      // Import categories
      if (data.categories && Array.isArray(data.categories)) {
        const categoryRepo = new CategoryRepository(db);
        for (const c of data.categories) {
          try { await categoryRepo.create(c); } catch { /* skip duplicates */ }
        }
      }

      // Import tasks
      if (data.tasks && Array.isArray(data.tasks)) {
        const taskRepo = new TaskRepository(db);
        for (const t of data.tasks) {
          try { await taskRepo.create(t); } catch { /* skip duplicates */ }
        }
      }

      // Import sessions
      let imported = 0;
      for (const s of data.sessions) {
        try {
          await sessionRepo.create(s);
          imported++;
        } catch { /* skip duplicates */ }
      }

      setLastResult(`导入完成：${imported} 条专注记录`);
      setImporting(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '导入失败';
      setLastResult(`导入失败：${msg}`);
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
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>
          1. 选择从 SyncTodo 导出的 JSON 文件
        </Text>
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>
          2. 系统会检测数据冲突（相同 ID 的记录）
        </Text>
        <Text className="text-body-md mb-2" style={{ color: colors.onSurface }}>
          3. 确认后数据将合并到当前数据库
        </Text>
        <Text className="text-body-sm" style={{ color: colors.error }}>
          导入将不可撤销，建议先导出备份
        </Text>
      </View>

      <Button
        title={importing ? '导入中...' : '选择文件并导入'}
        variant="filled"
        onPress={handlePickAndImport}
        disabled={importing}
        icon={<Ionicons name="document-outline" size={18} color={colors.onPrimary} />}
      />

      {lastResult && (
        <View className="rounded-xl p-4 mt-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-body-md" style={{ color: lastResult.includes('失败') ? colors.error : colors.onSurface }}>
            {lastResult}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
