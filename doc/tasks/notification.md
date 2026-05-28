# 通知模块任务列表

## Phase 1

### 类型定义

- [x] 1.1 实现 `src/modules/notification/types.ts`（TimerNotificationData, VibrationPattern, 各 Service 接口定义）

### 本地通知服务

- [x] 1.2 实现 `src/modules/notification/notification.service.ts`（封装 expo-notifications：schedule 延时通知、showNow 立即通知、cancel 取消单个、cancelAll 取消全部、setupChannels 初始化 Android Channel）
- [x] 1.3 实现通知 Channel 配置（timer-focus: 高优先级，timer-reminder: 默认优先级，rest-reminder: 默认优先级）

### 震动服务

- [x] 1.4 实现 `src/modules/notification/vibration.service.ts`（封装 expo-haptics：vibrate('short'/'long'/'double')，Android 上使用 notificationFeedback/impactFeedback）

### 测试

- [x] 1.5 编写 NotificationService 单元测试（Mock expo-notifications，验证 schedule/cancel/setupChannels 调用参数）
- [x] 1.6 编写 VibrationService 单元测试（Mock expo-haptics，验证 vibrate 各 pattern 的调用）

---

## Phase 2

### 前台服务

- [ ] 2.1 实现 `src/modules/notification/foreground-service.ts`（封装 expo-notifications 前台服务 API：start 启动常驻通知并返回通知 ID，update 更新通知内容含进度条，stop 停止前台服务）
- [ ] 2.2 实现前台服务通知内容动态更新（任务名称、剩余时间 mm:ss、进度条 0.0-1.0、当前阶段 focus/rest 图标）
- [ ] 2.3 实现前台服务生命周期对接（Timer.start → ForegroundService.start，Timer.tick → ForegroundService.update，Timer 结束 → ForegroundService.stop）
- [ ] 2.4 处理前台服务被系统杀死（记录当前 session 为 'interrupted'，下次启动时提示用户恢复）
- [ ] 2.5 适配 Android 14+ 前台服务新规（FOREGROUND_SERVICE_SPECIAL_USE 权限声明，app.json foregroundServiceType 配置）

### 测试

- [ ] 2.6 编写 ForegroundService 单元测试（Mock expo-notifications，验证 start/update/stop 调用参数和通知内容格式）
