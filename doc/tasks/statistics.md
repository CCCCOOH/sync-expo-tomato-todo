# 统计模块任务列表

## Phase 1

### 类型定义

- [ ] 1.1 实现 `src/modules/statistics/types.ts`（DailyStats, WeeklyStats, CategoryBreakdown, KeyMetrics, PieChartData 等接口）

### 统计查询服务

- [ ] 1.2 实现 `src/modules/statistics/stats-query.service.ts`（构造函数接收 IDatabase）
- [ ] 1.3 实现 `getDailyStats(date)`（当日各分类/任务专注时长分布、完成/放弃次数、session 列表）
- [ ] 1.4 实现 `getWeeklyStats(weekStart)`（本周每日专注时长趋势、总计）
- [ ] 1.5 实现 `getFocusHistory(taskId, range?)`（指定任务的专注历史记录查询）

### 图表数据转换

- [ ] 1.6 实现 `src/modules/statistics/chart-transformers.ts`（toPieData: 将 CategoryBreakdown[] 转为 PieChart 数据格式，含 categoryColor/percentage/label）

### 关键指标计算

- [ ] 1.7 实现 `src/modules/statistics/key-metrics.ts`（calculateKeyMetrics: 总专注时长、总完成次数、日均专注时长、最佳日）
- [ ] 1.8 实现连续打卡天数计算 `calculateStreak()`（从今日/昨日往前逐一比对日期，中断则停止）

### 图表组件

- [ ] 1.9 实现 `src/components/charts/PieChart.tsx`（Props: data, size, innerRadius；使用 react-native-skia Canvas 绘制环形饼图，中心显示总计）
- [ ] 1.10 实现 `src/components/charts/KeyMetricsCards.tsx`（Props: metrics；展示总时长、完成次数、连续打卡、日均时长四张卡片）

### 测试

- [ ] 1.11 编写 StatsQueryService 单元测试（预填充 SQLite 数据集，验证日/周聚合查询正确性）
- [ ] 1.12 编写 chart-transformers 单元测试（纯函数，输入/输出比对）
- [ ] 1.13 编写 key-metrics / calculateStreak 单元测试（已知 sessions 数据，验证计算准确性）

---

## Phase 2

### 扩展统计查询

- [ ] 2.1 实现 `getMonthlyStats(month, year)`（本月每日专注汇总、总计、日均、完成次数）
- [ ] 2.2 实现 `getYearlyStats(year)`（全年月度汇总、总计、日均）
- [ ] 2.3 实现 `getHeatmapData(start, end)`（返回 HeatmapCell[]，含 date/seconds/level 0-4）
- [ ] 2.4 实现 `getKeyMetrics(range)`（支持时间范围参数）

### 扩展图表转换

- [ ] 2.5 实现 `toHeatmapMatrix(cells, start, end)`（将 HeatmapCell[] 转为 7 行 × N 列的矩阵）
- [ ] 2.6 实现 `toLineChartData(daily)`（将 daily breakdown 转为折线图数据格式，含日期/时长/标签）

### 扩展图表组件

- [ ] 2.7 实现 `src/components/charts/HeatmapChart.tsx`（Props: data/matrix, cellSize, cellSpacing, colorScheme；GitHub 风格热力图，7 行 = 周一至周日，颜色分级渲染，图例标注）
- [ ] 2.8 实现 `src/components/charts/LineChart.tsx`（Props: data, width, height, showFill；使用 victory-native 绘制趋势折线图，含坐标轴、填充区域、数据点标记）

### 记录管理

- [ ] 2.9 实现专注记录编辑功能（修改 duration、taskId 归属，调用 FocusSessionService.update）
- [ ] 2.10 实现专注记录删除功能（单条删除，需触发 ConfirmDialog）

### 测试

- [ ] 2.11 编写 StatsQueryService Phase 2 单元测试（月/年聚合、热力图数据）
- [ ] 2.12 编写 toHeatmapMatrix / toLineChartData 单元测试
