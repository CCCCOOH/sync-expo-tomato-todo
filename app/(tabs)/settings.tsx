import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui';
import { useTheme } from '@/theme/ThemeContext';
import { PermissionService } from '@/modules/permission/PermissionService';
import type { AllPermissions } from '@/modules/permission/PermissionService';
import type { ThemeMode } from '@/theme/ThemeContext';

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
}

function SettingRow({ icon, title, subtitle, onPress, right }: SettingRowProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress && !right}
      className="flex-row items-center py-4 border-b" style={{ borderColor: colors.outlineVariant }}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <Ionicons name={icon} size={22} color={colors.primary} style={{ marginRight: 16 }} />
      <View className="flex-1">
        <Text className="text-body-lg" style={{ color: colors.onSurface }}>{title}</Text>
        {subtitle && (
          <Text className="text-body-sm mt-0.5" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>
        )}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.outline} /> : null)}
    </TouchableOpacity>
  );
}

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: '浅色' },
  { mode: 'dark', label: '深色' },
  { mode: 'system', label: '跟随系统' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { colors, mode, setMode } = useTheme();
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [permissions, setPermissions] = useState<AllPermissions | null>(null);

  const modeLabel = THEME_OPTIONS.find((o) => o.mode === mode)?.label ?? '深色';

  // Refresh permission status each time settings page is focused
  useFocusEffect(
    useCallback(() => {
      PermissionService.checkAll().then(setPermissions).catch(() => {});
    }, []),
  );

  const handlePermissionTap = useCallback((key: 'notification' | 'overlay') => {
    if (key === 'overlay') {
      PermissionService.openOverlaySettings();
    } else {
      PermissionService.openNotificationSettings();
    }
  }, []);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <Text className="text-headline-sm mb-6" style={{ color: colors.onSurface }}>设置</Text>

      {/* Task & Category */}
      <Card className="mb-4" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>任务管理</Text>
        <SettingRow
          icon="folder-outline"
          title="分类管理"
          subtitle="创建、排序和删除分类"
          onPress={() => router.push('/category/manage')}
        />
        <SettingRow
          icon="chatbubble-ellipses-outline"
          title="鼓励语管理"
          subtitle="自定义专注结束时的鼓励语"
          onPress={() => router.push('/settings/encouragement')}
        />
      </Card>

      {/* Data */}
      <Card className="mb-4" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>数据</Text>
        <SettingRow
          icon="cloud-upload-outline"
          title="导出数据"
          subtitle="导出为 JSON 或 CSV 格式"
          onPress={() => router.push('/settings/export')}
        />
        <SettingRow
          icon="cloud-download-outline"
          title="导入数据"
          subtitle="从文件恢复数据"
          onPress={() => router.push('/settings/import')}
        />
      </Card>

      {/* Preferences */}
      <Card className="mb-4" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>偏好设置</Text>
        <SettingRow
          icon="notifications-outline"
          title="通知设置"
          subtitle="管理提醒和通知偏好"
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingRow
          icon="moon-outline"
          title="主题模式"
          subtitle={modeLabel}
          onPress={() => setShowThemePicker(!showThemePicker)}
        />
        {showThemePicker && (
          <View className="pb-3">
            {THEME_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.mode}
                onPress={() => { setMode(opt.mode); setShowThemePicker(false); }}
                className="flex-row items-center py-3 pl-10"
              >
                <Ionicons
                  name={mode === opt.mode ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={mode === opt.mode ? colors.primary : colors.onSurfaceVariant}
                />
                <Text
                  className="text-body-lg ml-3"
                  style={{ color: mode === opt.mode ? colors.primary : colors.onSurfaceVariant }}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </Card>

      {/* Permissions */}
      <Card className="mb-4" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>权限管理</Text>
        <SettingRow
          icon="notifications-outline"
          title="通知权限"
          subtitle={
            permissions
              ? (permissions.notification.granted ? '已开启' : '未开启 — 点击前往设置')
              : '检查中...'
          }
          right={
            permissions && (
              <View
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: permissions.notification.granted ? '#4CAF50' : colors.error,
                }}
              />
            )
          }
          onPress={() => handlePermissionTap('notification')}
        />
        <SettingRow
          icon="tablet-landscape-outline"
          title="悬浮窗权限"
          subtitle={
            permissions
              ? (permissions.overlay.granted ? '已开启' : '未开启 — 点击前往设置')
              : '检查中...'
          }
          right={
            permissions && (
              <View
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: permissions.overlay.granted ? '#4CAF50' : colors.error,
                }}
              />
            )
          }
          onPress={() => handlePermissionTap('overlay')}
        />
        {permissions && PermissionService.hasMissing(permissions) && (
          <View className="mt-3 p-3 rounded-lg" style={{ backgroundColor: colors.error + '1A' }}>
            <Text className="text-body-sm" style={{ color: colors.error }}>
              未开启的权限可能导致后台计时提醒和悬浮窗无法正常工作
            </Text>
          </View>
        )}
      </Card>

      {/* About */}
      <Card className="mb-4" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>关于</Text>
        <SettingRow
          icon="information-circle-outline"
          title="关于 SyncTodo"
          subtitle="版本 1.0.0"
          onPress={() => router.push('/about')}
        />
        <SettingRow
          icon="shield-checkmark-outline"
          title="隐私政策"
          subtitle="查看隐私政策"
          onPress={() => Linking.openURL('https://example.com/privacy')}
        />
        <SettingRow
          icon="logo-github"
          title="开源代码"
          subtitle="GitHub"
          onPress={() => Linking.openURL('https://github.com')}
        />
      </Card>
    </ScrollView>
  );
}
