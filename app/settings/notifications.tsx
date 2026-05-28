import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Switch } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { SettingsRepository } from '@/storage/repositories/settings.repo';

interface NotificationSettings {
  focusComplete: boolean;
  restReminder: boolean;
  oneMinuteWarning: boolean;
  vibration: boolean;
}

const DEFAULTS: NotificationSettings = {
  focusComplete: true,
  restReminder: true,
  oneMinuteWarning: false,
  vibration: true,
};

export default function NotificationsPage() {
  const { colors } = useTheme();
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const db = await initDatabase('syncodo.db');
        const repo = new SettingsRepository(db);
        const saved = await repo.get('notification_settings');
        if (saved) {
          setSettings({ ...DEFAULTS, ...JSON.parse(saved) });
        }
      } catch { /* use defaults */ }
      setLoaded(true);
    })();
  }, []);

  const save = useCallback(async (updated: NotificationSettings) => {
    setSettings(updated);
    try {
      const db = await initDatabase('syncodo.db');
      const repo = new SettingsRepository(db);
      await repo.set('notification_settings', JSON.stringify(updated));
    } catch { /* silent fail */ }
  }, []);

  if (!loaded) return null;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-4" style={{ color: colors.onSurfaceVariant }}>提醒设置</Text>

        <View className="flex-row items-center justify-between py-3 border-b" style={{ borderBottomColor: colors.outlineVariant }}>
          <View className="flex-1 mr-4">
            <Text className="text-body-lg" style={{ color: colors.onSurface }}>专注完成提醒</Text>
            <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>专注计时结束时发送通知</Text>
          </View>
          <Switch
            value={settings.focusComplete}
            onValueChange={(v) => save({ ...settings, focusComplete: v })}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />
        </View>

        <View className="flex-row items-center justify-between py-3 border-b" style={{ borderBottomColor: colors.outlineVariant }}>
          <View className="flex-1 mr-4">
            <Text className="text-body-lg" style={{ color: colors.onSurface }}>休息提醒</Text>
            <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>休息时间结束时发送通知</Text>
          </View>
          <Switch
            value={settings.restReminder}
            onValueChange={(v) => save({ ...settings, restReminder: v })}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />
        </View>

        <View className="flex-row items-center justify-between py-3 border-b" style={{ borderBottomColor: colors.outlineVariant }}>
          <View className="flex-1 mr-4">
            <Text className="text-body-lg" style={{ color: colors.onSurface }}>即将完成提醒</Text>
            <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>专注结束前 1 分钟提醒</Text>
          </View>
          <Switch
            value={settings.oneMinuteWarning}
            onValueChange={(v) => save({ ...settings, oneMinuteWarning: v })}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />
        </View>

        <View className="flex-row items-center justify-between py-3">
          <View className="flex-1 mr-4">
            <Text className="text-body-lg" style={{ color: colors.onSurface }}>振动</Text>
            <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>专注完成时设备振动</Text>
          </View>
          <Switch
            value={settings.vibration}
            onValueChange={(v) => save({ ...settings, vibration: v })}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />
        </View>
      </View>
    </ScrollView>
  );
}
