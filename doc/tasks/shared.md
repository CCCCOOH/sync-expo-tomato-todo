# 共享组件与 Hooks 任务列表

## Phase 1

### 通用 UI 组件

- [x] 1.1 实现通用 Button 组件（variant: filled/outlined/text，支持 icon，disabled 状态，MD3 样式）
- [x] 1.2 实现通用 TextInput 组件（label, error 提示，MD3 样式）
- [x] 1.3 实现通用 Card 组件（elevation, rounded corners，MD3 surface 色）
- [x] 1.4 实现通用 Modal/Sheet 组件（底部弹出选择器、对话框基础容器）
- [x] 1.5 实现通用 EmptyState 组件（空列表占位图 + 提示文案）
- [x] 1.6 实现通用 Loading 组件（加载中指示器）
- [x] 1.7 实现通用 Toast/SnackBar 组件（操作结果提示）
- [x] 1.8 实现通用 ColorPicker 组件（预设颜色选择器，用于分类颜色）
- [x] 1.9 实现通用 IconPicker 组件（预设图标选择器，用于分类图标）

### Hooks

- [x] 1.10 实现 `src/hooks/useTimer.ts`（封装 TimerContext 消费，提供 timerState, remaining, currentTask, startTimer, pauseTimer, resumeTimer, abandonTimer）
- [x] 1.11 实现 `src/hooks/useDatabase.ts`（初始化数据库连接、执行 migration、返回 IDatabase 实例，应用启动时调用一次）

### 工具函数补充

- [x] 1.12 完善 `src/utils/time.ts`（formatSeconds → "25:00" 格式、getDateRange 返回起止时间戳、dateOnly 截取日期部分、isToday/isYesterday 判断）
- [x] 1.13 完善 `src/utils/format.ts`（formatDuration: "1小时25分钟" 中文格式、formatDate: "2026年5月28日" 中文格式、formatDateTime: 完整时间、formatRelativeTime: "3分钟前"）

---

## Phase 2

### 扩展通用组件

- [ ] 2.1 实现 DragHandle / DraggableList 组件（拖拽排序列表，用于队列排序和分类排序）
- [ ] 2.2 实现 TimeRangeSelector 组件（时间范围选择器：快捷选项 全部/7天/30天/自定义 + 日期选择器）
- [ ] 2.3 实现 ThemeSelector 组件（主题预览卡片选择器，用于海报主题选择）
