import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Share, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { Button, Loading } from '@/components/ui';

type ExportRange = 'all' | '7days' | '30days';
type ExportFormat = 'json' | 'csv';

export default function ExportPage() {
  const { colors } = useTheme();
  const [range, setRange] = useState<ExportRange>('all');
  const [format, setFormat] = useState<ExportFormat>('json');
  const [exporting, setExporting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const doExport = useCallback(async () => {
    setExporting(true);
    setPreview(null);
    try {
      const db = await initDatabase('syncodo.db');
      const sessionRepo = new FocusSessionRepository(db);
      const categoryRepo = new CategoryRepository(db);
      const taskRepo = new TaskRepository(db);

      let startTime = 0;
      const now = Date.now();
      if (range === '7days') startTime = now - 7 * 24 * 3600 * 1000;
      else if (range === '30days') startTime = now - 30 * 24 * 3600 * 1000;

      const sessions = range === 'all'
        ? await sessionRepo.listAll()
        : await sessionRepo.findByDateRange(startTime, now);

      const categories = await categoryRepo.list();
      const tasks = (await taskRepo.listAll()).flatMap((g: any) => g.tasks ?? []);

      let content = '';

      if (format === 'json') {
        content = JSON.stringify({
          exportedAt: new Date().toISOString(),
          range,
          categories,
          tasks,
          sessions,
        }, null, 2);
      } else {
        const header = 'session_id,task_id,start_time,end_time,duration,type,status';
        const rows = sessions.map((s: any) =>
          `${s.id},${s.taskId},${s.startTime},${s.endTime ?? ''},${s.duration},${s.type},${s.status}`
        );
        content = [header, ...rows].join('\n');
      }

      const ext = format === 'json' ? 'json' : 'csv';
      const filename = `syncodo-export-${new Date().toISOString().split('T')[0]}.${ext}`;
      const cacheDir = Paths.cache;
      if (!cacheDir) throw new Error('Cache directory not available');
      const file = new File(cacheDir, filename);
      file.write(content);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: format === 'json' ? 'application/json' : 'text/csv',
          dialogTitle: '导出 SyncTodo 数据',
        });
      } else {
        setPreview(content);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '导出失败';
      setPreview(msg);
    }
    setExporting(false);
  }, [range, format]);

  const rangeLabels: { v: ExportRange; label: string }[] = [
    { v: 'all', label: '全部' },
    { v: '7days', label: '近 7 天' },
    { v: '30days', label: '近 30 天' },
  ];

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      {/* Range selection */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>导出范围</Text>
        <View className="flex-row gap-2">
          {rangeLabels.map((r) => (
            <TouchableOpacity
              key={r.v}
              onPress={() => setRange(r.v)}
              className="px-4 py-2 rounded-full border"
              style={{
                backgroundColor: range === r.v ? colors.primary : 'transparent',
                borderColor: range === r.v ? colors.primary : colors.outlineVariant,
              }}
            >
              <Text style={{ color: range === r.v ? colors.onPrimary : colors.onSurfaceVariant }}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Format selection */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>导出格式</Text>
        <View className="flex-row gap-2">
          {(['json', 'csv'] as ExportFormat[]).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFormat(f)}
              className="px-4 py-2 rounded-full border"
              style={{
                backgroundColor: format === f ? colors.primary : 'transparent',
                borderColor: format === f ? colors.primary : colors.outlineVariant,
              }}
            >
              <Text style={{ color: format === f ? colors.onPrimary : colors.onSurfaceVariant }}>
                {f.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Button
        title={exporting ? '导出中...' : '导出并分享'}
        variant="filled"
        onPress={doExport}
        disabled={exporting}
        icon={<Ionicons name="share-outline" size={18} color={colors.onPrimary} />}
      />

      {preview && (
        <View className="rounded-xl p-4 mt-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>预览</Text>
          <ScrollView horizontal>
            <Text className="text-body-sm" style={{ color: colors.onSurface, fontFamily: 'monospace' }}>
              {preview.length > 2000 ? preview.slice(0, 2000) + '\n...' : preview}
            </Text>
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}
