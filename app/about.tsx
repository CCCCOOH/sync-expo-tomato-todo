import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';

export default function AboutPage() {
  const { colors } = useTheme();

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40, alignItems: 'center' }}
    >
      <View className="items-center mb-8 mt-6">
        <View className="w-20 h-20 rounded-2xl items-center justify-center mb-4" style={{ backgroundColor: colors.primary + '20' }}>
          <Ionicons name="timer-outline" size={40} color={colors.primary} />
        </View>
        <Text className="text-headline-sm" style={{ color: colors.onSurface }}>SyncTodo</Text>
        <Text className="text-body-md mt-1" style={{ color: colors.onSurfaceVariant }}>版本 1.0.0</Text>
      </View>

      <View className="rounded-xl p-4 mb-4 w-full border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-body-md leading-6" style={{ color: colors.onSurface }}>
          SyncTodo 是一个基于番茄工作法的专注计时器应用。通过任务分类、专注计时、统计分析等功能，帮助你更好地管理时间，提高工作和学习效率。
        </Text>
      </View>

      <View className="rounded-xl p-4 w-full border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-3" style={{ color: colors.onSurfaceVariant }}>功能特色</Text>
        {[
          '番茄钟专注计时器',
          '任务分类与管理',
          '队列顺序执行专注',
          '专注统计分析图表',
          '明暗色主题切换',
          '数据导出与导入',
          '自定义鼓励语',
          '通知与提醒',
        ].map((feature, i) => (
          <View key={i} className="flex-row items-center mb-2">
            <Ionicons name="checkmark-circle" size={16} color={colors.primary} style={{ marginRight: 8 }} />
            <Text className="text-body-md" style={{ color: colors.onSurface }}>{feature}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
