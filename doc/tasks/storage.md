# Storage 层任务列表

## Phase 1

### 数据库核心

- [x] 1.1 实现 `src/storage/types.ts`（定义 IDatabase, ITransaction, DatabaseError, 通用类型）
- [x] 1.2 实现 `src/storage/database.ts`（expo-sqlite 连接管理、query/execute/transaction 方法、PRAGMA user_version 读取、关闭连接）
- [x] 1.3 实现错误处理（DatabaseError 类，包含 SQL 语句摘要和原始错误）

### 数据库迁移 v1

- [x] 1.4 实现 `src/storage/migrations/v1_initial.ts`（创建 categories, tasks, focus_sessions, encouragements, settings 表）
- [x] 1.5 实现迁移执行引擎（在 database.ts 启动时按版本号顺序执行未应用的迁移，事务内执行，失败回滚）
- [x] 1.6 实现迁移后更新 `PRAGMA user_version`

### Repository 实现

- [x] 1.7 实现 `src/storage/repositories/category.repo.ts`（findById, findByName, list, create, update, delete, reorder）
- [x] 1.8 实现 `src/storage/repositories/task.repo.ts`（findById, findByCategory, listAll, listArchived, create, update, delete, archive, unarchive）
- [x] 1.9 实现 `src/storage/repositories/focusSession.repo.ts`（findById, findByTask, findByDateRange, create, update, delete）
- [x] 1.10 实现 `src/storage/repositories/encouragement.repo.ts`（findById, listAll, listBuiltin, listCustom, create, update, delete）
- [x] 1.11 实现 `src/storage/repositories/settings.repo.ts`（get, set, delete, getAll）

### 测试

- [x] 1.12 编写 database.ts 单元测试（内存 SQLite 模式，验证 query/execute/transaction）
- [x] 1.13 编写 Migration v1 单元测试（执行迁移后验证 schema 完整性）
- [x] 1.14 编写各 Repository 单元测试（内存 SQLite + 预置数据，验证 CRUD 正确性）

---

## Phase 2

### 数据库迁移 v2

- [ ] 2.1 实现 `src/storage/migrations/v2_queue.ts`（创建 queues 表、queue_items 表，外键约束，索引）
- [ ] 2.2 实现 `src/storage/repositories/queue.repo.ts`（findById, listAll, create, update, delete, addItem, removeItem, reorderItems, getItems）

### 测试

- [ ] 2.3 编写 Migration v2 单元测试
- [ ] 2.4 编写 QueueRepository 单元测试
