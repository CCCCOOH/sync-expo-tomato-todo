# 海报生成模块任务列表

## Phase 2（全部）

### 类型定义

- [ ] 2.1 实现 `src/modules/poster/types.ts`（PosterTheme, PosterConfig, IPosterGenerator 接口）

### 海报主题

- [ ] 2.2 实现 `src/modules/poster/poster-themes.ts`（PRESET_THEMES: default 默认配色、dark 深色主题、warm 暖色主题、cool 冷色主题，每个主题含 background, textPrimary, textSecondary, accent, chartColors）
- [ ] 2.3 实现 `createCustomTheme(overrides)`（接收 Partial<PosterTheme>，覆盖默认主题）

### 海报图表渲染

- [ ] 2.4 实现 `src/modules/poster/poster-charts.ts`（使用 react-native-skia Canvas API 在海报上绘制饼图、热力图、折线图的静态版本）

### 海报生成器

- [ ] 2.5 实现 `src/modules/poster/poster-generator.ts`（generate: 接收 PosterConfig，调用 IStatsQueryService 获取数据，转换图表数据，渲染海报视图，使用 react-native-view-shot 截图，保存 PNG 到临时文件，返回文件路径）
- [ ] 2.6 实现海报布局（标题「我的专注报告」、时间范围、关键数字卡片行、饼图、热力图、趋势折线图、水印）
- [ ] 2.7 实现 `share(posterPath)`（调用 expo-sharing 系统分享菜单分享海报图片）

### UI 页面

- [ ] 2.8 实现 `app/poster/generate.tsx`（海报参数配置页：时间范围选择、自定义日期范围、主题选择器预览、生成按钮、生成中 loading 状态）
- [ ] 2.9 实现 `app/poster/preview.tsx`（海报预览页：全屏展示生成的海报图片，分享按钮、重新生成按钮）

### 测试

- [ ] 2.10 编写 PosterThemes 单元测试（验证预设主题完整性、自定义主题覆盖逻辑）
- [ ] 2.11 编写 PosterGenerator 单元测试（注入 Mock IStatsQueryService，验证数据转换和文件生成路径）
