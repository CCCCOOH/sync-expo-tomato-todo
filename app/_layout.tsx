import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Notifications from 'expo-notifications';
import '../global.css';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { TimerProvider } from '../src/hooks/useTimer';
import { ConfirmProvider, ConfirmDialog } from '../src/components/confirmation';
import { TimerEngineBridge } from '../src/components/TimerEngineBridge';

// Show notifications even when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldVibrate: true,
  }),
});

function AppStack() {
  const { colors } = useTheme();

  // Request notification permissions on mount (Android 13+)
  useEffect(() => {
    if (Platform.OS === 'android') {
      Notifications.requestPermissionsAsync().catch(() => {});
    }
    Notifications.getPermissionsAsync().then(({ status }) => {
      if (status !== 'granted') {
        Notifications.requestPermissionsAsync().catch(() => {});
      }
    }).catch(() => {});
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TimerProvider>
        <TimerEngineBridge />
        <ConfirmProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.surface },
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.onSurface,
              headerTitleStyle: { color: colors.onSurface },
              animation: 'slide_from_right',
            }}
          >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="task/[id]"
            options={{ headerShown: true, title: '专注历史', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="task/edit/[id]"
            options={{ headerShown: true, title: '编辑任务', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="task/edit/new"
            options={{ headerShown: true, title: '新建任务', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="category/manage"
            options={{ headerShown: true, title: '分类管理', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="category/edit/[id]"
            options={{ headerShown: true, title: '编辑分类', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="category/edit/new"
            options={{ headerShown: true, title: '新建分类', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="queue/manage"
            options={{ headerShown: true, title: '队列管理', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="queue/edit"
            options={{ headerShown: true, title: '编辑队列', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="queue/execute"
            options={{ headerShown: true, title: '队列执行', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="poster/generate"
            options={{ headerShown: true, title: '生成海报', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="poster/preview"
            options={{ headerShown: true, title: '海报预览', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="data/export"
            options={{ headerShown: true, title: '数据导出', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="data/import"
            options={{ headerShown: true, title: '数据导入', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="settings/encouragement"
            options={{ headerShown: true, title: '鼓励语管理', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="settings/export"
            options={{ headerShown: true, title: '导出数据', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="settings/import"
            options={{ headerShown: true, title: '导入数据', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="settings/notifications"
            options={{ headerShown: true, title: '通知设置', headerBackTitle: '返回' }}
          />
          <Stack.Screen
            name="about"
            options={{ headerShown: true, title: '关于', headerBackTitle: '返回' }}
          />
        </Stack>
          <ConfirmDialog />
        </ConfirmProvider>
      </TimerProvider>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AppStack />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
