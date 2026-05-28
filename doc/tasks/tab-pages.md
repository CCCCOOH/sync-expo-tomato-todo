# Tab 主页面任务列表

## Phase 1

### Tab 布局

- [x] 1.1 实现 `app/(tabs)/_layout.tsx`（底部 Tab 导航：专注/任务/统计/设置 四个 Tab，图标使用 Material Design Icons，选中高亮 MD3 primary 色）

### 专注计时主页

- [ ] 1.2 实现 `app/(tabs)/index.tsx`（专注计时主页：任务选择器、倒计时环形进度条 CircleProgress、剩余时间数字显示 mm:ss、预计结束时间、暂停/继续/放弃按钮组、放弃触发 ConfirmDialog、计时结束展示鼓励语句弹窗 + 休息确认弹窗）
- [ ] 1.3 实现 CircleProgress 环形进度条组件（Props: progress 0.0-1.0, size, strokeWidth, color；使用 react-native-skia 或 SVG 绘制）

### 任务列表页

- [ ] 1.4 实现 `app/(tabs)/tasks.tsx`（任务列表页：按分类分组展示任务卡片，每个任务卡片显示名称、默认时长、完成次数；快速开始计时按钮；点击进入任务编辑页；长按/滑动删除；底部 FAB 新建任务；搜索/筛选功能；归档任务可切换显示）

### 统计视图页

- [ ] 1.5 实现 `app/(tabs)/stats.tsx`（统计视图页：日/周切换 Tab、饼图分类占比、每日时长柱状图、关键数字卡片、日期选择器切换日期/周、下拉刷新）

### 设置页

- [ ] 1.6 实现 `app/(tabs)/settings.tsx`（设置页：数据导出入口、数据导入入口、海报生成入口、队列管理入口、分类管理入口、（Phase 2）自定义鼓励语句管理入口、（Phase 2）云同步开关；危险操作：清空所有数据按钮（触发 ConfirmDialog）；关于信息）
