# 鼓励语句模块任务列表

## Phase 1

### 类型定义

- [x] 1.1 实现 `src/modules/encouragement/types.ts`（Encouragement 接口, IEncouragementService 接口）

### 内置短语库

- [x] 1.2 实现 `src/modules/encouragement/built-in-phrases.ts`（预设 50+ 条中文鼓励语句，涵盖完成鼓励、继续加油、休息提醒等类别）

### 鼓励语句服务

- [x] 1.3 实现 `src/modules/encouragement/encouragement.service.ts`（getRandom: 随机获取一条，内置+自定义混合池）
- [x] 1.4 实现防重复机制（维护 recentIds 数组，最近展示过的 10 条不会重复选中；候选池为空时重置）
- [x] 1.5 实现 `listAll()`（全量查询，内置和自定义合并返回）

### 测试

- [x] 1.6 编写 EncouragementService 单元测试（内存 SQLite + 预置数据，验证随机性、防重复机制生效、候选池为空时回退）

---

## Phase 2

### 自定义鼓励语句管理

- [ ] 2.1 实现 `add(text)`（添加自定义语句，标记 isBuiltin=false）
- [ ] 2.2 实现 `update(id, text)`（编辑自定义语句，内置语句 isBuiltin=true 时拒绝编辑并抛出 ValidationError）
- [ ] 2.3 实现 `delete(id)`（删除自定义语句，内置语句 isBuiltin=true 时拒绝删除并抛出 ValidationError）

### 测试

- [ ] 2.4 编写自定义语句增删改单元测试（验证内置保护、增删改正确性）
