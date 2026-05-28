# 任务管理模块任务列表

## Phase 1

### 类型定义

- [x] 1.1 实现 `src/modules/task/types.ts`（Category, Task, CreateCategoryDTO, UpdateCategoryDTO, CreateTaskDTO, UpdateTaskDTO 接口）

### Category 服务

- [x] 1.2 实现 `src/modules/task/category.service.ts`（create: 创建分类，update: 更新分类属性，delete: 删除分类并迁移任务至「未分类」，list: 按 sortOrder 排序返回，reorder: 拖拽排序后批量更新 sortOrder）
- [x] 1.3 实现删除分类事务逻辑（查找或创建「未分类」→ 批量 UPDATE tasks SET category_id → DELETE category）

### Task 服务

- [x] 1.4 实现 `src/modules/task/task.service.ts`（create: 创建任务需校验 categoryId 存在，update: 更新任务属性，delete: 删除任务，getById: 单个查询，listByCategory: 按分类筛选，listAll: 全量查询按分类分组，listArchived: 归档列表，archive/unarchive: 切换归档状态）
- [x] 1.5 实现 ValidationError（创建任务时分类不存在抛出）

### 错误处理

- [x] 1.6 处理 NotFoundError（更新/删除不存在的实体 → 静默成功，幂等）
- [x] 1.7 处理 ValidationError（名称校验、分类存在性校验）

### UI 页面 - 分类

- [x] 1.8 实现 `app/category/manage.tsx`（分类管理列表页：展示所有分类，支持拖拽排序，点击进入编辑，滑动删除，新建入口）
- [x] 1.9 实现 `app/category/edit/new.tsx`（新建分类页：名称输入、颜色选择器、图标选择器）
- [x] 1.10 实现 `app/category/edit/[id].tsx`（编辑分类页：复用新建表单，预填现有数据，删除按钮触发 ConfirmDialog）

### UI 页面 - 任务

- [x] 1.11 实现 `app/task/edit/new.tsx`（新建任务页：名称输入、分类选择器、默认专注时长、默认休息时长）
- [x] 1.12 实现 `app/task/edit/[id].tsx`（编辑任务页：复用新建表单，预填现有数据，归档/取消归档切换，删除按钮触发 ConfirmDialog）

### 测试

- [x] 1.13 编写 CategoryService 单元测试（Mock IDatabase，验证 SQL 调用；集成测试用内存 SQLite 验证完整 CRUD + 删除分类后任务迁移）
- [x] 1.14 编写 TaskService 单元测试（Mock + 内存 SQLite 集成测试）

---

## Phase 2

### UI 页面 - 任务详情

- [ ] 2.1 实现 `app/task/[id].tsx`（任务专注历史详情页：累计专注时长、完成次数、近期专注趋势折线图，依赖 IStatsQueryService.getFocusHistory）
