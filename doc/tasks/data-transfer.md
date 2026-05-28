# 数据导入导出模块任务列表

## Phase 1

### 类型定义

- [ ] 1.1 实现 `src/modules/data-transfer/types.ts`（ExportFormat, ExportTimeRange, BackupData, ConflictReport, 各 Service 接口）

### 文件服务

- [ ] 1.2 实现 `src/modules/data-transfer/file.service.ts`（writeTemp: 写入临时文件并返回 URI，readFile: 读取文件内容，deleteTemp: 删除临时文件；封装 expo-file-system）

### 导出服务

- [ ] 1.3 实现 `src/modules/data-transfer/export.service.ts`（exportToJSON: 读取全量数据，按 timeRange 筛选 focusSessions，组装 BackupData 结构，写入 JSON 文件，返回文件路径）
- [ ] 1.4 实现时间范围筛选逻辑（all: 全量 / 7days: 最近 7 天 / 30days: 最近 30 天 / custom: 自定义起止日期）
- [ ] 1.5 实现 `shareFile(filePath)`（调用 expo-sharing 系统分享菜单）

### UI 页面

- [ ] 1.6 实现 `app/data/export.tsx`（导出选项页：格式选择 JSON/CSV switch、时间范围选择、自定义日期范围、导出按钮、进度提示、导出完成后触发分享）

### 测试

- [ ] 1.7 编写 FileService 单元测试（Mock expo-file-system，验证读写路径和内容）
- [ ] 1.8 编写 ExportService 单元测试（预填充数据库，导出后比对 JSON 结构和数据正确性，验证时间范围筛选）

---

## Phase 2

### CSV 导出

- [ ] 2.1 实现 `exportToCSV(range, customStart?, customEnd?)`（按时间范围筛选 focusSessions，关联 task 和 category 名称，输出 CSV 格式：start_time, end_time, duration_seconds, type, status, task_name, category_name）
- [ ] 2.2 实现 CSV 表头和数据行格式化、特殊字符转义、UTF-8 BOM 头
