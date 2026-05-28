import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { StatsQueryService } from '@/modules/statistics/stats-query.service';
import { Button, Loading } from '@/components/ui';

function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function PosterGeneratePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const [range, setRange] = useState<'all' | '7days' | '30days'>('7days');
  const [generating, setGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    try {
      const db = await initDatabase('syncodo.db');
      const statsService = new StatsQueryService(db);

      let startTime = 0;
      const now = Date.now();
      if (range === '7days') startTime = now - 7 * 24 * 3600 * 1000;
      else if (range === '30days') startTime = now - 30 * 24 * 3600 * 1000;

      const metrics = await statsService.getKeyMetrics(
        range === 'all' ? undefined : { start: startTime, end: now }
      );

      setPreviewData({
        metrics,
        range,
        generatedAt: new Date().toISOString(),
      });
    } catch { /* ignore */ }
    setGenerating(false);
  }, [range]);

  if (generating) return <Loading />;

  const rangeLabels = [
    { v: 'all' as const, label: '全部' },
    { v: '7days' as const, label: '近 7 天' },
    { v: '30days' as const, label: '近 30 天' },
  ];

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>选择时间范围</Text>
        <View className="flex-row gap-2 mb-4">
          {rangeLabels.map((r) => (
            <TouchableOpacity
              key={r.v}
              onPress={() => setRange(r.v)}
              className="px-4 py-2 rounded-full border"
              style={{ backgroundColor: range === r.v ? colors.primary : 'transparent', borderColor: range === r.v ? colors.primary : colors.outlineVariant }}
            >
              <Text style={{ color: range === r.v ? colors.onPrimary : colors.onSurfaceVariant }}>{r.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button title="生成海报预览" variant="filled" onPress={handleGenerate}
          icon={<Ionicons name="image-outline" size={18} color={colors.onPrimary} />} />
      </View>

      {previewData && (
        <View className="rounded-xl p-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>海报预览</Text>
          <View className="items-center py-8 border border-dashed rounded-lg mb-4" style={{ borderColor: colors.outlineVariant }}>
            <Ionicons name="timer-outline" size={48} color={colors.primary} />
            <Text className="text-headline-sm mt-3" style={{ color: colors.onSurface }}>SyncTodo</Text>
            <Text className="text-body-md mt-1" style={{ color: colors.onSurfaceVariant }}>
              {range === '7days' ? '近 7 天' : range === '30days' ? '近 30 天' : '全部'}专注统计
            </Text>
            <View className="flex-row gap-6 mt-4">
              <View className="items-center">
                <Text className="text-title-lg" style={{ color: colors.primary }}>
                  {Math.round((previewData.metrics.totalFocusSeconds || 0) / 60)}
                </Text>
                <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>总分钟</Text>
              </View>
              <View className="items-center">
                <Text className="text-title-lg" style={{ color: colors.primary }}>
                  {previewData.metrics.totalCompletedSessions || 0}
                </Text>
                <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>完成次数</Text>
              </View>
              <View className="items-center">
                <Text className="text-title-lg" style={{ color: colors.primary }}>
                  {previewData.metrics.streak || 0}天
                </Text>
                <Text className="text-label-sm" style={{ color: colors.onSurfaceVariant }}>连续打卡</Text>
              </View>
            </View>
          </View>
          <Button title="分享海报" variant="filled" onPress={() => router.push('/poster/preview')}
            icon={<Ionicons name="share-outline" size={18} color={colors.onPrimary} />} />
        </View>
      )}
    </ScrollView>
  );
}
