# 项目初始化任务列表

## Phase 1

### Expo 项目搭建

- [x] 1.1 使用 `npx create-expo-app` 创建 Bare Workflow 项目
- [x] 1.2 配置 TypeScript（tsconfig.json）
- [x] 1.3 安装核心依赖（expo-router, expo-sqlite, expo-notifications, expo-task-manager, expo-haptics, react-native-skia, victory-native, react-native-view-shot, expo-print, expo-file-system, expo-sharing, nativewind, tailwindcss）
- [x] 1.4 配置 ESLint 和 Prettier

### NativeWind / Tailwind CSS 配置

- [x] 1.5 配置 `tailwind.config.ts`，映射 MD3 色彩 Token
- [x] 1.6 配置 NativeWind babel plugin
- [x] 1.7 验证 Tailwind 类名在组件中正常生效

### app.json 配置

- [x] 1.8 配置 Android 包名、版本号、图标、启动屏
- [x] 1.9 配置 Android 前台服务权限（FOREGROUND_SERVICE, FOREGROUND_SERVICE_SPECIAL_USE, VIBRATE, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM）
- [x] 1.10 配置通知 Channel（timer-focus, timer-reminder, rest-reminder）
- [x] 1.11 配置 `foregroundServiceType: "specialUse"`
- [x] 1.12 配置 Android 最低版本 API 26，目标版本 API 34+

### Material Design 3 主题

- [x] 1.13 实现 `src/theme/index.ts`（MD3 Light/Dark 色彩角色、排版比例、形状比例）
- [x] 1.14 在 tailwind.config.ts 中扩展 MD3 色彩 Token

### 路由系统

- [x] 1.15 创建 `app/_layout.tsx`（根布局，加载全局 Provider）
- [x] 1.16 创建 tab 路由 `app/(tabs)/_layout.tsx`
- [x] 1.17 创建所有页面占位文件（空壳页面，确保路由可访问）

### 依赖注入 Bootstrap

- [x] 1.18 实现 `src/modules/_bootstrap.ts`（工厂函数组装所有 Service 和 Repository 依赖）
- [x] 1.19 实现全局 TimerProvider（React Context + useReducer，提供 timerState, remaining, currentTask, currentPhase）
- [x] 1.20 在 `app/_layout.tsx` 中挂载 TimerProvider 和 bootstrap 初始化

### 工具函数

- [x] 1.21 实现 `src/utils/time.ts`（时间计算：formatSeconds, getDateRange, dateOnly 等）
- [x] 1.22 实现 `src/utils/format.ts`（格式化：formatDuration, formatDate, formatDateTime 等）
- [x] 1.23 实现 `src/utils/id.ts`（uuid 生成）
