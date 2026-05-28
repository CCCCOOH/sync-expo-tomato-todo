# 番茄专注计时器 — 详细设计文档

## 1. 架构概览

### 1.1 分层架构

```
┌─────────────────────────────────────────────────────────┐
│                    UI Layer (expo-router)                 │
│  页面: 任务列表 / 计时器 / 统计 / 设置 / 海报 / 导入导出      │
├─────────────────────────────────────────────────────────┤
│                  Service Layer (模块)                     │
│  Task │ Timer │ Notification │ Encouragement │ Stats    │
│  Export/Import │ Poster │ Sync (Phase 3)                 │
├─────────────────────────────────────────────────────────┤
│                  Storage Layer (expo-sqlite)              │
│  Database │ Migrations │ Repositories                    │
└─────────────────────────────────────────────────────────┘
```

### 1.2 模块依赖关系

```
                          ┌─────────────────┐
                          │   Confirmation   │ (纯 UI，无业务依赖)
                          └─────────────────┘

  ┌──────────┐     ┌──────────────┐     ┌──────────────┐
  │ Storage  │◀────│ TaskManager  │     │ Notification │
  │          │     └──────┬───────┘     │  (expo-*)    │
  │          │◀──┐        │             └──────▲───────┘
  │          │   │  ┌─────▼──────┐            │
  │          │   │  │   Timer    ├────────────┘
  │          │   │  └─────┬──────┘
  │          │   │        │
  │          │   │  ┌─────▼──────┐
  │          │   │  │Encouragement│
  │          │   │  └────────────┘
  │          │   │
  │          │◄──┤  ┌──────────────┐     ┌──────────────┐
  │          │   │  │  Statistics  │────▶│    Poster    │
  │          │   │  └──────────────┘     └──────┬───────┘
  │          │   │                              │
  │          │◄──┼──────────────────────────────┘
  │          │   │
  │          │◄──┴── ┌──────────────┐
  │          │       │DataTransfer  │
  └──────────┘       └──────────────┘

Phase 3:
  ┌──────────┐     ┌──────────────┐
  │ Firebase │◀────│  CloudSync   │────▶ Storage
  └──────────┘     └──────────────┘
```

依赖规则：
- 所有模块仅依赖 Storage 层接口，不直接访问 SQL
- Notification / Encouragement 作为能力模块，通过接口注入
- 模块间通过接口契约交互，构造时注入依赖，可独立 Mock 测试
- UI 层仅调用 Service 层，不直接操作 Storage

---

## 2. 目录结构

```
syncTodo/
├── app/                          # expo-router 页面
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx             # 专注计时页
│   │   ├── tasks.tsx             # 任务列表页
│   │   ├── stats.tsx             # 统计页
│   │   └── settings.tsx          # 设置页
│   ├── task/
│   │   ├── [id].tsx              # 任务详情（专注历史）
│   │   └── edit/
│   │       ├── [id].tsx          # 编辑任务
│   │       └── new.tsx           # 新建任务
│   ├── category/
│   │   ├── manage.tsx            # 分类管理
│   │   └── edit/
│   │       ├── [id].tsx          # 编辑分类
│   │       └── new.tsx           # 新建分类
│   ├── queue/
│   │   ├── manage.tsx            # 队列管理
│   │   ├── edit.tsx              # 编辑队列
│   │   └── execute.tsx           # 队列执行
│   ├── poster/
│   │   ├── generate.tsx          # 海报生成
│   │   └── preview.tsx           # 海报预览
│   ├── data/
│   │   ├── export.tsx            # 数据导出
│   │   └── import.tsx            # 数据导入
│   └── _layout.tsx
├── src/
│   ├── storage/                  # Storage 层
│   │   ├── database.ts           # 数据库初始化与连接管理
│   │   ├── migrations/           # 数据库迁移脚本
│   │   │   ├── v1_initial.ts
│   │   │   ├── v2_queue.ts
│   │   │   └── v3_sync.ts
│   │   └── repositories/         # 每个实体的数据访问
│   │       ├── category.repo.ts
│   │       ├── task.repo.ts
│   │       ├── focusSession.repo.ts
│   │       ├── queue.repo.ts
│   │       ├── encouragement.repo.ts
│   │       └── settings.repo.ts
│   ├── modules/                  # 业务模块
│   │   ├── task/                 # 任务管理模块
│   │   │   ├── category.service.ts
│   │   │   ├── task.service.ts
│   │   │   └── types.ts
│   │   ├── timer/                # 专注计时模块
│   │   │   ├── timer-engine.ts
│   │   │   ├── queue-executor.ts
│   │   │   ├── focus-session.service.ts
│   │   │   └── types.ts
│   │   ├── notification/         # 通知模块
│   │   │   ├── foreground-service.ts
│   │   │   ├── notification.service.ts
│   │   │   ├── vibration.service.ts
│   │   │   └── types.ts
│   │   ├── encouragement/        # 鼓励语句模块
│   │   │   ├── encouragement.service.ts
│   │   │   └── built-in-phrases.ts
│   │   ├── statistics/           # 统计模块
│   │   │   ├── stats-query.service.ts
│   │   │   ├── chart-transformers.ts
│   │   │   ├── key-metrics.ts
│   │   │   └── types.ts
│   │   ├── data-transfer/        # 数据导入导出模块
│   │   │   ├── export.service.ts
│   │   │   ├── import.service.ts
│   │   │   ├── file.service.ts
│   │   │   └── types.ts
│   │   ├── poster/               # 海报模块
│   │   │   ├── poster-generator.ts
│   │   │   ├── poster-charts.ts
│   │   │   ├── poster-themes.ts
│   │   │   └── types.ts
│   │   └── sync/                 # 云同步模块 (Phase 3)
│   │       ├── auth.service.ts
│   │       ├── sync.service.ts
│   │       ├── sync-monitor.ts
│   │       └── types.ts
│   ├── components/               # 共享 UI 组件
│   │   ├── confirmation/
│   │   │   └── ConfirmDialog.tsx
│   │   ├── charts/
│   │   │   ├── PieChart.tsx
│   │   │   ├── HeatmapChart.tsx
│   │   │   ├── LineChart.tsx
│   │   │   └── KeyMetricsCards.tsx
│   │   └── ui/                   # 通用 UI 组件
│   ├── hooks/                    # 共享 Hooks
│   │   ├── useTimer.ts
│   │   ├── useDatabase.ts
│   │   └── useConfirm.ts
│   ├── utils/
│   │   ├── time.ts               # 时间计算工具
│   │   ├── format.ts             # 格式化工具
│   │   └── id.ts                 # ID 生成（uuid）
│   └── theme/
│       └── index.ts              # Material Design 3 主题配置
└── doc/
    ├── REQUIREMENTS.md
    └── DETAILED_DESIGN.md        # 本文档
```

---

## 3. Storage 层设计

### 3.1 职责

- 管理 expo-sqlite 数据库连接与生命周期
- 管理数据库 schema 版本迁移
- 为上层模块提供类型安全的 CRUD Repository

### 3.2 数据库 Schema

```sql
-- 分类
CREATE TABLE categories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT '#6750A4',
  icon        TEXT NOT NULL DEFAULT 'folder',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL -- timestamp ms
);

-- 任务
CREATE TABLE tasks (
  id                      TEXT PRIMARY KEY,
  category_id             TEXT NOT NULL REFERENCES categories(id) ON DELETE SET NULL,
  name                    TEXT NOT NULL,
  default_focus_duration  INTEGER NOT NULL DEFAULT 1500, -- seconds
  default_rest_duration   INTEGER NOT NULL DEFAULT 300,  -- seconds
  is_archived             INTEGER NOT NULL DEFAULT 0,    -- boolean
  created_at              INTEGER NOT NULL
);
CREATE INDEX idx_tasks_category ON tasks(category_id);

-- 专注记录
CREATE TABLE focus_sessions (
  id          TEXT PRIMARY KEY,
  task_id     TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  start_time  INTEGER NOT NULL,
  end_time    INTEGER,
  duration    INTEGER NOT NULL DEFAULT 0, -- seconds
  type        TEXT NOT NULL CHECK(type IN ('focus', 'rest')),
  status      TEXT NOT NULL CHECK(status IN ('completed', 'abandoned', 'interrupted')),
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_sessions_task ON focus_sessions(task_id);
CREATE INDEX idx_sessions_start ON focus_sessions(start_time);

-- 专注队列
CREATE TABLE queues (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  is_loop     INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

-- 队列项
CREATE TABLE queue_items (
  id              TEXT PRIMARY KEY,
  queue_id        TEXT NOT NULL REFERENCES queues(id) ON DELETE CASCADE,
  task_id         TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  focus_duration  INTEGER NOT NULL,
  rest_duration   INTEGER NOT NULL,
  sort_order      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_queue_items_queue ON queue_items(queue_id);

-- 鼓励语句
CREATE TABLE encouragements (
  id          TEXT PRIMARY KEY,
  text        TEXT NOT NULL,
  is_builtin  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

-- 设置（key-value）
CREATE TABLE settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);
```

### 3.3 公开接口

```typescript
// src/storage/database.ts

interface IDatabase {
  /** 执行读查询，返回类型化结果 */
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;

  /** 执行写操作，返回受影响行数 */
  execute(sql: string, params?: unknown[]): Promise<number>;

  /** 事务执行，自动回滚 */
  transaction<T>(fn: (tx: ITransaction) => Promise<T>): Promise<T>;

  /** 关闭数据库连接 */
  close(): Promise<void>;
}

interface ITransaction {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<number>;
}
```

### 3.4 Migration 机制

```
src/storage/migrations/
  v1_initial.ts    → schema version 1: categories, tasks, focus_sessions,
                      encouragements, settings
  v2_queue.ts      → schema version 2: queues, queue_items
  v3_sync.ts       → schema version 3: sync_metadata, updated_at columns
```

迁移策略：
- 在 `database.ts` 启动时读取 `PRAGMA user_version`，确定当前版本
- 按版本号顺序依次执行未应用的迁移
- 每个迁移在一个事务内执行，失败则回滚并阻止应用启动
- 迁移完成后更新 `PRAGMA user_version`

### 3.5 Repository 模式

每个 Repository 接收 `IDatabase` 实例：

```typescript
// 示例：src/storage/repositories/task.repo.ts
class TaskRepository {
  constructor(private db: IDatabase) {}

  async findById(id: string): Promise<Task | null> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE id = ?', [id]
    );
    return rows.length ? this.mapRow(rows[0]) : null;
  }

  async findByCategory(categoryId: string): Promise<Task[]> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE category_id = ? AND is_archived = 0 ORDER BY created_at DESC',
      [categoryId]
    );
    return rows.map(r => this.mapRow(r));
  }

  async create(task: CreateTaskData): Promise<Task> { /* ... */ }
  async update(id: string, data: UpdateTaskData): Promise<Task> { /* ... */ }
  async delete(id: string): Promise<void> { /* ... */ }

  private mapRow(row: TaskRow): Task { /* 转换整数布尔值为 boolean */ }
}
```

### 3.6 错误处理

- `query` 查询失败抛出 `DatabaseError`，包含原始错误信息和 SQL 语句摘要
- `execute` 写操作失败抛出 `DatabaseError`
- `transaction` 中任何操作失败自动回滚，异常向上传播
- 初始化时数据库文件损坏 → 重建数据库并从备份恢复（如果有）

### 3.7 测试策略

- 使用 `:memory:` 模式创建内存 SQLite 实例
- 每个测试用例前执行 migration 初始化 schema
- 直接测试 Repository 的 CRUD 操作，断言返回数据

---

## 4. 任务管理模块 (TaskManager)

### 4.1 职责

- 分类（Category）的增删改查与排序
- 任务（Task）的增删改查、归档与分类归属管理
- 任务专注历史汇总查询（委托统计模块）

### 4.2 依赖

- `IDatabase` (storage)
- `IStatsQueryService` (statistics) — 仅 `getHistory` 时使用

### 4.3 公开接口

```typescript
// src/modules/task/types.ts

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  sortOrder: number;
  createdAt: number;
}

interface Task {
  id: string;
  categoryId: string;
  name: string;
  defaultFocusDuration: number; // seconds
  defaultRestDuration: number;  // seconds
  isArchived: boolean;
  createdAt: number;
}

// src/modules/task/category.service.ts
interface ICategoryService {
  create(data: CreateCategoryDTO): Promise<Category>;
  update(id: string, data: UpdateCategoryDTO): Promise<Category>;
  delete(id: string): Promise<void>; // 分类下任务移至「未分类」
  list(): Promise<Category[]>;
  reorder(ids: string[]): Promise<void>; // 拖拽排序后批量更新 sortOrder
}

interface CreateCategoryDTO {
  name: string;
  color?: string;
  icon?: string;
}

interface UpdateCategoryDTO {
  name?: string;
  color?: string;
  icon?: string;
}

// src/modules/task/task.service.ts
interface ITaskService {
  create(data: CreateTaskDTO): Promise<Task>;
  update(id: string, data: UpdateTaskDTO): Promise<Task>;
  delete(id: string): Promise<void>;
  getById(id: string): Promise<Task | null>;
  listByCategory(categoryId: string): Promise<Task[]>;
  listAll(): Promise<Task[]>;          // 按分类分组
  listArchived(): Promise<Task[]>;
  archive(id: string): Promise<void>;
  unarchive(id: string): Promise<void>;
}

interface CreateTaskDTO {
  categoryId: string;
  name: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

interface UpdateTaskDTO {
  name?: string;
  categoryId?: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}
```

### 4.4 关键算法

**删除分类时任务迁移**：
```
function deleteCategory(categoryId):
  begin transaction
    // 查找或创建「未分类」分类
    uncategorized = findByName('未分类') || create({ name: '未分类' })
    // 批量迁移
    update tasks SET category_id = uncategorized.id WHERE category_id = categoryId
    delete categories WHERE id = categoryId
  commit transaction
```

### 4.5 错误处理

| 场景 | 处理 |
|------|------|
| 创建任务时分类不存在 | 抛出 `ValidationError('category not found')` |
| 删除不存在的实体 | 静默成功（幂等） |
| 重名分类 | 允许，不做唯一约束 |

### 4.6 测试策略

- Mock `IDatabase`，验证 Service 调用正确的 SQL
- 用内存 SQLite 做集成测试，验证完整 CRUD 流程
- 测试删除分类后任务正确迁移到「未分类」

---

## 5. 专注计时模块 (Timer)

### 5.1 职责

- 管理单任务番茄计时器状态机
- 管理专注队列的顺序执行与循环
- 创建和更新 FocusSession 记录

### 5.2 依赖

- `IDatabase` (storage) — 持久化 FocusSession
- `INotificationService` (notification) — 前台服务通知更新
- `IVibrationService` (notification) — 震动提醒
- `IEncouragementService` (encouragement) — 计时结束展示鼓励语

### 5.3 公开接口

```typescript
// src/modules/timer/types.ts

enum TimerState {
  IDLE = 'idle',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
}

interface FocusSession {
  id: string;
  taskId: string;
  startTime: number;
  endTime: number | null;
  duration: number;         // seconds
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  createdAt: number;
}

// src/modules/timer/timer-engine.ts
interface ITimerEngine {
  /** 开始计时，duration 单位秒 */
  start(duration: number): void;
  /** 暂停计时 */
  pause(): void;
  /** 继续计时 */
  resume(): void;
  /** 放弃计时 */
  abandon(): void;
  /** 获取剩余秒数 */
  getRemaining(): number;
  /** 获取当前状态 */
  getState(): TimerState;
  /** 注册每秒回调，返回取消订阅函数 */
  onTick(callback: (remaining: number) => void): () => void;
  /** 注册完成回调，返回取消订阅函数 */
  onComplete(callback: () => void): () => void;
}

// src/modules/timer/queue-executor.ts
interface IQueueExecutor {
  /** 加载队列并开始执行 */
  start(queue: Queue): void;
  /** 跳过当前休息 */
  skipRest(): void;
  /** 停止队列执行 */
  stop(): void;
  /** 获取当前执行的队列项 */
  getCurrentItem(): QueueItem | null;
  /** 获取当前执行进度 */
  getProgress(): QueueProgress;
  /** 队列项完成回调（focus/rest 分别触发） */
  onItemComplete(callback: (item: QueueItem, type: 'focus' | 'rest') => void): () => void;
  /** 整个队列完成回调 */
  onQueueComplete(callback: () => void): () => void;
}

interface Queue {
  id: string;
  name: string;
  isLoop: boolean;
  items: QueueItem[];
}

interface QueueItem {
  id: string;
  taskId: string;
  focusDuration: number;
  restDuration: number;
  sortOrder: number;
}

interface QueueProgress {
  currentIndex: number;
  totalItems: number;
  currentPhase: 'focus' | 'rest' | 'idle';
}

// src/modules/timer/focus-session.service.ts
interface IFocusSessionService {
  create(data: CreateSessionDTO): Promise<FocusSession>;
  complete(id: string, endTime?: number): Promise<FocusSession>;
  abandon(id: string): Promise<FocusSession>;
  getById(id: string): Promise<FocusSession | null>;
  getByTask(taskId: string, range?: TimeRange): Promise<FocusSession[]>;
  getByDateRange(start: number, end: number): Promise<FocusSession[]>;
  update(id: string, data: UpdateSessionDTO): Promise<FocusSession>;
  delete(id: string): Promise<void>;
}
```

### 5.4 TimerEngine 状态机

```
                    ┌──────────┐
                    │   IDLE   │
                    └────┬─────┘
                         │ start(duration)
                         ▼
                    ┌──────────┐
              ┌─────│ RUNNING  │─────┐
              │     └────┬─────┘     │
              │ pause()  │           │ tick → remaining=0
              ▼          │ resume()  ▼
         ┌──────────┐   │      ┌───────────┐
         │  PAUSED  │───┘      │ COMPLETED │
         └────┬─────┘          └───────────┘
              │ abandon()
              ▼
         ┌───────────┐
         │ (→ IDLE)   │  abandon 在任何非 IDLE 状态都可用，直接回到 IDLE
         └───────────┘
```

### 5.5 TimerEngine 关键算法

**高精度倒计时（避免 setInterval 漂移）**：
```
function start(duration):
  state = RUNNING
  startTime = Date.now()
  endTime = startTime + duration * 1000
  remaining = duration

  timerId = setInterval(() => {
    now = Date.now()
    remaining = max(0, round((endTime - now) / 1000))
    emitTick(remaining)

    if remaining <= 0:
      clearInterval(timerId)
      state = COMPLETED
      emitComplete()
  }, 200)  // 200ms 刷新率，显示精度 1s

function pause():
  state = PAUSED
  clearInterval(timerId)
  remaining = max(0, round((endTime - Date.now()) / 1000))

function resume():
  state = RUNNING
  start(remaining)  // 用剩余时间重新开始
```

**后台恢复计时**：
```
// 应用从后台恢复时调用
function recoverFromBackground():
  if state == RUNNING:
    elapsed = Date.now() - lastTickTime
    if elapsed >= remaining * 1000:
      // 计时已结束
      remaining = 0
      state = COMPLETED
      emitComplete()
    else:
      // 继续计时
      remaining = remaining - round(elapsed / 1000)
      start(remaining)
```

### 5.6 QueueExecutor 关键算法

```
function start(queue):
  this.queue = queue
  this.currentIndex = 0
  this.currentPhase = 'focus'
  executeCurrentItem()

function executeCurrentItem():
  item = queue.items[currentIndex]
  if currentPhase == 'focus':
    timer.start(item.focusDuration)
  else:
    timer.start(item.restDuration)

// timer 完成回调
function onTimerComplete():
  item = queue.items[currentIndex]

  if currentPhase == 'focus':
    emitItemComplete(item, 'focus')
    if item.restDuration > 0:
      // 等待用户确认是否休息 → 调用 enterRest() 或 skipRest()
    else:
      moveToNext()
  else: // rest
    emitItemComplete(item, 'rest')
    vibration.vibrate('double')
    notification.notify('休息结束，开始下一轮专注')
    moveToNext()

function skipRest():
  moveToNext()

function moveToNext():
  if currentIndex + 1 < queue.items.length:
    currentIndex++
    currentPhase = 'focus'
    executeCurrentItem()
  else if queue.isLoop:
    currentIndex = 0
    currentPhase = 'focus'
    executeCurrentItem()
  else:
    stop()
    emitQueueComplete()
```

### 5.7 错误处理

| 场景 | 处理 |
|------|------|
| 应用被系统杀死 | 前台服务被杀 → 记录当前 session 为 `interrupted`。下次启动时检测未完成 session，提示用户 |
| 设备重启 | 同上。启动时检查 `status != 'completed'` 的 session，标记为 `interrupted` |
| 计时中切换任务 | 不允许。需先放弃当前计时再开始新计时 |

### 5.8 测试策略

- TimerEngine：使用 `jest.useFakeTimers()` 模拟时间推进，验证 tick 回调和状态转换
- QueueExecutor：Mock TimerEngine 和 Notification，验证队列顺序执行和循环逻辑
- FocusSessionService：使用内存 SQLite 验证 CRUD

---

## 6. 通知模块 (Notification)

### 6.1 职责

- 管理 Android 前台服务（Foreground Service）
- 管理本地通知的调度与取消
- 管理震动反馈
- 封装 expo-notifications / expo-task-manager / expo-haptics

### 6.2 依赖

- expo-notifications
- expo-task-manager
- expo-haptics
- expo-notifications 的 Android 配置（`app.json` 中的 notification channel 定义）

### 6.3 公开接口

```typescript
// src/modules/notification/types.ts

interface TimerNotificationData {
  taskName: string;
  remainingSeconds: number;
  progress: number;          // 0.0 - 1.0
  phase: 'focus' | 'rest';
}

type VibrationPattern = 'short' | 'long' | 'double';

// src/modules/notification/foreground-service.ts
interface IForegroundService {
  /** 启动前台服务，显示常驻通知。返回通知 ID */
  start(data: TimerNotificationData): Promise<string>;

  /** 更新前台服务通知内容 */
  update(notificationId: string, data: TimerNotificationData): Promise<void>;

  /** 停止前台服务 */
  stop(notificationId: string): Promise<void>;
}

// src/modules/notification/notification.service.ts
interface INotificationService {
  /** 调度本地通知 */
  schedule(title: string, body: string, delayMs: number): Promise<string>;

  /** 立即显示通知 */
  showNow(title: string, body: string): Promise<string>;

  /** 取消指定通知 */
  cancel(notificationId: string): Promise<void>;

  /** 取消所有待发送通知 */
  cancelAll(): Promise<void>;

  /** 初始化 notification channel (Android) */
  setupChannels(): Promise<void>;
}

// src/modules/notification/vibration.service.ts
interface IVibrationService {
  vibrate(pattern: VibrationPattern): Promise<void>;
}
```

### 6.4 关键设计

**前台服务生命周期**：
```
Timer.start() → ForegroundService.start() → 显示常驻通知
Timer.tick()  → ForegroundService.update() → 更新进度
Timer 结束    → ForegroundService.stop()  → 移除常驻通知
```

**通知 Channel (Android)**：
```
Channel 1: "timer-focus"     → 专注计时（高优先级，前台服务）
Channel 2: "timer-reminder"  → 计时提醒（默认优先级）
Channel 3: "rest-reminder"   → 休息提醒（默认优先级）
```

**Android 14+ 前台服务适配**：
- 声明 `FOREGROUND_SERVICE_SPECIAL_USE` 权限
- `app.json` 中配置 `foregroundServiceType: "specialUse"`

### 6.5 测试策略

- 各 Service 封装简单的平台调用，mock expo 模块进行测试
- 集成测试：在真机/模拟器上验证前台服务通知的行为

---

## 7. 鼓励语句模块 (Encouragement)

### 7.1 职责

- 管理内置 50+ 条鼓励语句
- 支持用户添加、编辑、删除自定义语句
- 计时结束时随机选择一条返回

### 7.2 依赖

- `IDatabase` (storage) — 仅自定义语句需要持久化

### 7.3 公开接口

```typescript
// src/modules/encouragement/encouragement.service.ts

interface Encouragement {
  id: string;
  text: string;
  isBuiltin: boolean;
  createdAt: number;
}

interface IEncouragementService {
  /** 随机获取一条鼓励语句（内置+自定义混合池） */
  getRandom(): Promise<Encouragement>;

  /** 添加自定义语句 */
  add(text: string): Promise<Encouragement>;

  /** 编辑自定义语句（内置语句不可编辑） */
  update(id: string, text: string): Promise<void>;

  /** 删除自定义语句（内置语句不可删除） */
  delete(id: string): Promise<void>;

  /** 获取全量列表 */
  listAll(): Promise<Encouragement[]>;
}
```

### 7.4 关键算法

**随机选择（带权重防重复）**：
```
class EncouragementService:
  recentIds: string[] = []  // 最近展示过的 ID，最多缓存 10 条

  async getRandom():
    all = await listAll()
    candidates = all.filter(e => !recentIds.includes(e.id))
    if candidates.length == 0:
      candidates = all
      recentIds = []

    picked = candidates[random(0, candidates.length)]
    recentIds.push(picked.id)
    if recentIds.length > 10:
      recentIds.shift()
    return picked
```

### 7.5 测试策略

- 直接测试：内存 SQLite + 预置数据，验证随机性和编辑/删除限制

---

## 8. 统计模块 (Statistics)

### 8.1 职责

- 按日/周/月/年维度聚合查询专注数据
- 计算关键指标数字卡片
- 将原始数据转换为各图表所需格式
- 提供图表渲染所需的数据结构

### 8.2 依赖

- `IDatabase` (storage) — 只读查询
- react-native-skia + victory-native — 图表渲染

### 8.3 公开接口

```typescript
// src/modules/statistics/types.ts

interface DailyStats {
  date: string;             // 'YYYY-MM-DD'
  totalFocusSeconds: number;
  completedCount: number;
  abandonedCount: number;
  byCategory: CategoryBreakdown[];
  sessions: FocusSession[];
}

interface WeeklyStats {
  weekStart: string;
  dailyBreakdown: { date: string; totalSeconds: number }[];
  totalFocusSeconds: number;
  completedCount: number;
}

interface MonthlyStats {
  month: number;
  year: number;
  dailyBreakdown: { date: string; totalSeconds: number }[];
  totalFocusSeconds: number;
  completedCount: number;
  avgDailySeconds: number;
}

interface YearlyStats {
  year: number;
  monthlyBreakdown: { month: number; totalSeconds: number }[];
  totalFocusSeconds: number;
  totalCompleted: number;
  avgDailySeconds: number;
}

interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  totalSeconds: number;
  percentage: number;
}

interface HeatmapCell {
  date: string;
  seconds: number;
  level: 0 | 1 | 2 | 3 | 4;  // 0=无, 1~4 颜色逐级加深
}

interface KeyMetrics {
  totalFocusSeconds: number;
  totalCompletedSessions: number;
  streakDays: number;           // 连续打卡天数
  avgDailyFocusSeconds: number;
  bestDay: { date: string; seconds: number };
}

// src/modules/statistics/stats-query.service.ts
interface IStatsQueryService {
  getDailyStats(date: Date): Promise<DailyStats>;
  getWeeklyStats(weekStart: Date): Promise<WeeklyStats>;
  getMonthlyStats(month: number, year: number): Promise<MonthlyStats>;
  getYearlyStats(year: number): Promise<YearlyStats>;
  getHeatmapData(start: Date, end: Date): Promise<HeatmapCell[]>;
  getKeyMetrics(range: TimeRange): Promise<KeyMetrics>;
  getFocusHistory(taskId: string, range?: TimeRange): Promise<FocusSession[]>;
}

// src/modules/statistics/chart-transformers.ts

/** 将 CategoryBreakdown[] 转为 PieChart 数据 */
function toPieData(breakdown: CategoryBreakdown[]): PieChartData[];

/** 将 HeatmapCell[] 转为热力图矩阵 */
function toHeatmapMatrix(cells: HeatmapCell[], start: Date, end: Date): HeatmapMatrix;

/** 将 daily breakdown 转为折线图数据 */
function toLineChartData(daily: { date: string; totalSeconds: number }[]): LineChartData[];

// src/modules/statistics/key-metrics.ts
function calculateKeyMetrics(sessions: FocusSession[]): KeyMetrics;
```

### 8.4 关键算法

**连续打卡天数计算**：
```
function calculateStreak(sessions):
  dates = unique(sessions.map(s => dateOnly(s.startTime))).sort(desc)
  today = dateOnly(Date.now())
  yesterday = today - 1day

  // 如果今天或昨天没有记录，streak 中断
  if dates[0] != today and dates[0] != yesterday:
    return 0

  streak = 0
  expected = dates[0]
  for date in dates:
    if date == expected:
      streak++
      expected = expected - 1day
    else:
      break
  return streak
```

**热力图 level 分级**：
```
function calculateLevel(seconds, maxSeconds):
  if seconds == 0: return 0
  percentile = seconds / maxSeconds
  if percentile <= 0.25: return 1
  if percentile <= 0.50: return 2
  if percentile <= 0.75: return 3
  return 4
```

### 8.5 图表组件设计

所有图表组件接收纯数据 props，不直接访问数据库：

```typescript
// PieChart
<PieChart
  data={pieData}
  size={200}
  innerRadius={60}
/>

// HeatmapChart (GitHub 风格)
<HeatmapChart
  data={heatmapMatrix}
  cellSize={14}
  cellSpacing={3}
  colorScheme="green"  // green | blue | purple
/>

// LineChart (趋势折线图)
<LineChart
  data={lineData}
  width={350}
  height={200}
  showFill={true}
/>

// KeyMetricsCards
<KeyMetricsCards metrics={keyMetrics} />
```

图表渲染使用 react-native-skia 的 Canvas API 绘制，victory-native 辅助处理坐标轴、标签等。

### 8.6 测试策略

- StatsQueryService：使用预填充 SQLite 数据集验证聚合查询的正确性
- Chart Transformers：纯函数，输入/输出测试
- Key Metrics：提供已知 sessions 验证 streak、avg 等计算结果
- 图表组件：使用快照测试验证渲染结构

---

## 9. 数据导入导出模块 (DataTransfer)

### 9.1 职责

- 导出全量数据为 JSON / CSV
- 从 JSON 文件导入数据
- 导出时间范围筛选
- 导入冲突检测与合并/覆盖处理
- 文件读写与系统分享

### 9.2 依赖

- `IDatabase` (storage)
- expo-file-system
- expo-sharing

### 9.3 公开接口

```typescript
// src/modules/data-transfer/types.ts

type ExportFormat = 'json' | 'csv';
type ExportTimeRange = 'all' | '7days' | '30days' | 'custom';

interface BackupData {
  version: number;
  exportedAt: number;
  categories: Category[];
  tasks: Task[];
  focusSessions: FocusSession[];
  queues: Queue[];
  encouragements: Encouragement[];
  settings: Record<string, string>;
}

interface ConflictReport {
  hasConflict: boolean;
  newCategories: number;
  newTasks: number;
  newSessions: number;
  conflictingSessions: number;  // 同 ID 存在
}

// src/modules/data-transfer/export.service.ts
interface IExportService {
  /** 导出为指定格式，返回临时文件路径 */
  exportToJSON(range: ExportTimeRange, customStart?: Date, customEnd?: Date): Promise<string>;

  /** 导出为 CSV（仅导出 focus_sessions），返回临时文件路径 */
  exportToCSV(range: ExportTimeRange, customStart?: Date, customEnd?: Date): Promise<string>;

  /** 通过系统分享菜单分享文件 */
  shareFile(filePath: string): Promise<void>;
}

// src/modules/data-transfer/import.service.ts
interface IImportService {
  /** 读取并解析 JSON 文件 */
  parseFile(fileUri: string): Promise<BackupData>;

  /** 检测数据冲突 */
  detectConflicts(data: BackupData): Promise<ConflictReport>;

  /** 合并模式：保留现有数据，追加导入数据 */
  merge(data: BackupData): Promise<void>;

  /** 覆盖模式：清空现有数据，替换为导入数据 */
  replace(data: BackupData): Promise<void>;
}

// src/modules/data-transfer/file.service.ts
interface IFileService {
  /** 写入临时文件，返回文件 URI */
  writeTemp(filename: string, content: string): Promise<string>;
  /** 读取文件内容 */
  readFile(fileUri: string): Promise<string>;
  /** 删除临时文件 */
  deleteTemp(fileUri: string): Promise<void>;
}
```

### 9.4 关键算法

**CSV 导出格式**：
```
start_time,end_time,duration_seconds,type,status,task_name,category_name
2026-05-28T09:00:00,2026-05-28T09:25:00,1500,focus,completed,学习 React,学习
2026-05-28T09:25:00,2026-05-28T09:30:00,300,rest,completed,学习 React,学习
```

**导入合并策略**：
```
function merge(data):
  begin transaction
    for category in data.categories:
      if exists(category.id): skip   // 已有则保留
      else: insert(category)

    for task in data.tasks:
      if exists(task.id): skip
      else: insert(task)

    for session in data.sessions:
      if exists(session.id): skip    // 同 ID 跳过
      else: insert(session)

    // settings: 仅导入当前不存在的 key
    for (key, value) in data.settings:
      if not exists(key): insert(key, value)
  commit
```

**导入覆盖策略**：
```
function replace(data):
  begin transaction
    DELETE FROM queue_items
    DELETE FROM queues
    DELETE FROM focus_sessions
    DELETE FROM tasks
    DELETE FROM categories
    DELETE FROM encouragements  // 仅删除自定义语句
    DELETE FROM settings

    // 逐表插入备份数据
    insert all from data
  commit
```

### 9.5 测试策略

- ExportService：预填充数据库，导出后比对 JSON/CSV 结构和数据
- ImportService：提供已知 BackupData，验证合并和覆盖的结果
- FileService：mock expo-file-system 验证读写路径

---

## 10. 海报生成模块 (Poster)

### 10.1 职责

- 根据时间范围生成包含统计图的海报图片
- 支持自定义配色主题
- 通过系统分享菜单分享海报

### 10.2 依赖

- `IStatsQueryService` (statistics) — 获取统计数据
- `IFileService` (data-transfer) — 保存临时海报文件
- react-native-view-shot — 截取视图为图片
- expo-sharing — 分享文件

### 10.3 公开接口

```typescript
// src/modules/poster/types.ts

interface PosterTheme {
  name: string;
  background: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  chartColors: string[];
}

interface PosterConfig {
  range: TimeRange;
  customStart?: Date;
  customEnd?: Date;
  theme: PosterTheme;
}

// src/modules/poster/poster-generator.ts
interface IPosterGenerator {
  /** 生成海报图片，返回文件路径 */
  generate(config: PosterConfig): Promise<string>;

  /** 分享海报图片 */
  share(posterPath: string): Promise<void>;
}

// src/modules/poster/poster-themes.ts
const PRESET_THEMES: Record<string, PosterTheme> = {
  default: { /* MD3 默认配色 */ },
  dark: { /* 深色主题 */ },
  warm: { /* 暖色主题 */ },
  cool: { /* 冷色主题 */ },
};

function getPresetThemes(): PosterTheme[];
function createCustomTheme(overrides: Partial<PosterTheme>): PosterTheme;
```

### 10.4 海报布局

```
┌────────────────────────────┐
│      🍅 我的专注报告        │  ← 标题
│      2026.05.01 - 05.28    │  ← 时间范围
│                            │
│  ┌──────┐ ┌──────┐ ┌────┐ │
│  │ 42h  │ │ 156  │ │ 28 │ │  ← 关键数字卡片行
│  │总时长│ │完成次│ │连续│ │
│  └──────┘ └──────┘ └────┘ │
│                            │
│       ┌─────────┐          │
│       │ PieChart│          │  ← 分类占比饼图
│       │ (分类)  │          │
│       └─────────┘          │
│                            │
│  ┌──────────────────────┐  │
│  │ GitHub 风格 Heatmap   │  │  ← 活跃度热力图
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ 趋势折线图            │  │  ← 专注时长趋势
│  └──────────────────────┘  │
│                            │
│     Powered by 番茄专注     │  ← 水印
└────────────────────────────┘
```

### 10.5 生成流程

```
function generate(config):
  // 1. 查询数据
  stats = statsQueryService.getStatsByRange(config.range)
  pieData = toPieData(stats.byCategory)
  heatmapData = statsQueryService.getHeatmapData(config.start, config.end)
  lineData = toLineChartData(stats.dailyBreakdown)
  metrics = calculateKeyMetrics(stats.sessions)

  // 2. 渲染海报视图（隐藏的 React 组件树，使用 Skia Canvas）
  posterView = renderPosterView({
    theme: config.theme,
    metrics,
    pieData,
    heatmapData,
    lineData,
    dateRange: config.range
  })

  // 3. 使用 view-shot 截图为 PNG
  imagePath = captureRef(posterView, { format: 'png', quality: 1.0 })

  // 4. 保存到临时文件
  return imagePath
```

### 10.6 测试策略

- PosterGenerator：注入 mock StatsQueryService，验证数据转换和文件生成路径
- PosterThemes：验证预设主题的完整性和自定义主题覆盖逻辑

---

## 11. 确认模块 (Confirmation) — 跨模块共享

### 11.1 职责

- 提供统一的危险操作确认对话框
- 根据操作类型展示对应的确认文案

### 11.2 设计

该模块是一个纯 UI 共享组件，不涉及业务逻辑。使用 React Context 提供全局确认能力。

```typescript
// 预设确认类型
type ConfirmType =
  | 'delete-task'
  | 'delete-category'
  | 'delete-session'
  | 'clear-all-data'
  | 'import-replace'
  | 'abandon-timer';

// 确认配置
interface ConfirmConfig {
  title: string;
  message: string;
  confirmLabel?: string;   // 默认「确定」
  cancelLabel?: string;    // 默认「取消」
  destructive?: boolean;   // 确认按钮是否用红色
}

// 通过 Hook 调用
function useConfirm(): {
  confirm: (type: ConfirmType, context?: Record<string, string>) => Promise<boolean>;
  // 返回 true = 用户确认，false = 用户取消
};
```

### 11.3 各操作对应的确认文案

```
delete-task:      "确定要删除任务「{name}」吗？该任务的所有专注记录将保留但失去关联。"
delete-category:  "确定要删除分类「{name}」吗？分类下的任务将移至「未分类」。"
delete-session:   "确定要删除这条专注记录吗？此操作不可撤销。"
clear-all-data:   "确定要清空所有数据吗？此操作不可撤销。建议先导出备份。"
import-replace:   "导入将覆盖现有数据，此操作不可撤销。确定继续吗？"
abandon-timer:    "确定要放弃当前专注计时吗？计时进度将丢失。"
```

---

## 12. 云同步模块 (CloudSync) — Phase 3

### 12.1 职责

- Firebase Anonymous Authentication 自动登录
- Google 账号升级绑定
- Firestore 数据双向同步
- 冲突解决（最后修改时间优先）

### 12.2 依赖

- `IDatabase` (storage)
- Firebase Auth SDK
- Firebase Firestore SDK

### 12.3 公开接口

```typescript
// src/modules/sync/types.ts

interface SyncStatus {
  enabled: boolean;
  lastSyncAt: number | null;
  isSyncing: boolean;
  pendingChanges: number;
  error: string | null;
}

// src/modules/sync/auth.service.ts
interface IAuthService {
  /** 匿名登录（首次使用自动触发） */
  signInAnonymously(): Promise<User>;
  /** 升级为 Google 账号 */
  upgradeToGoogle(): Promise<User>;
  /** 登出 */
  signOut(): Promise<void>;
  /** 获取当前用户 */
  getCurrentUser(): User | null;
  /** 监听用户状态变化 */
  onAuthStateChanged(callback: (user: User | null) => void): () => void;
}

// src/modules/sync/sync.service.ts
interface ISyncService {
  /** 启用云同步 */
  enable(): Promise<void>;
  /** 禁用云同步 */
  disable(): Promise<void>;
  /** 手动触发同步 */
  sync(): Promise<void>;
  /** 获取当前同步状态 */
  getStatus(): SyncStatus;
  /** 监听同步状态 */
  onStatusChange(callback: (status: SyncStatus) => void): () => void;
}
```

### 12.4 数据同步设计

**每个实体表增加同步元数据字段**：

```sql
ALTER TABLE categories ADD COLUMN updated_at INTEGER;
ALTER TABLE categories ADD COLUMN sync_status TEXT DEFAULT 'pending';

ALTER TABLE tasks ADD COLUMN updated_at INTEGER;
ALTER TABLE tasks ADD COLUMN sync_status TEXT DEFAULT 'pending';
-- ... 其他表类似
```

**Firestore 数据模型**：
```
/users/{uid}/
  categories/{id}    → { name, color, icon, sortOrder, updatedAt }
  tasks/{id}         → { categoryId, name, ..., updatedAt }
  focusSessions/{id} → { taskId, duration, ..., updatedAt }
  queues/{id}        → { name, isLoop, updatedAt, items: [...] }
  encouragements/{id}→ { text, isBuiltin, updatedAt }
  settings/{key}     → { value, updatedAt }
```

**同步策略（双向同步）**：
```
function sync():
  lastSync = getSetting('last_sync_time')

  // 1. PUSH: 上传本地修改
  localChanges = getLocalChanges(since: lastSync)
  for change in localChanges:
    remote = firestore.get(change.id)
    if remote and remote.updatedAt > change.updatedAt:
      continue  // 远端更新，本地变更被丢弃（最后修改优先）
    firestore.set(change.id, change.data)

  // 2. PULL: 拉取远端修改
  remoteChanges = firestore.getChanges(since: lastSync)
  for change in remoteChanges:
    local = db.get(change.id)
    if local and local.updatedAt > change.updatedAt:
      continue  // 本地更新，保留本地
    db.upsert(change.id, change.data)

  // 3. 更新同步时间戳
  setSetting('last_sync_time', Date.now())
```

### 12.5 认证设计

```
首次使用:
  App 启动 → 检测无用户 → 自动匿名登录 → 本地使用

用户选择升级:
  设置页 → 点击"绑定 Google" → Google Sign-In →
  匿名账号 linkWithCredential(Google credential) → 成功

用户在新设备恢复:
  安装 App → 匿名登录 → 点击"绑定 Google" → 提示已有数据 →
  选择"恢复云端数据"或"覆盖云端数据"
```

### 12.6 测试策略

- AuthService：Mock Firebase Auth SDK
- SyncService：Mock Firestore SDK，验证 push/pull 逻辑和冲突解决

---

## 13. 横切关注点

### 13.1 状态管理

不引入 Zustand/Redux 等全局状态库。采用分层管理：

| 层级 | 管理方式 | 范围 |
|------|---------|------|
| 计时器状态 | React Context + useReducer | 全局（跨页面） |
| 每个页面数据 | React useState + useEffect | 页面内 |
| 服务实例 | 单例模式，模块级初始化 | 全局 |

```
// 计时器 Context（唯一需要全局共享的状态）
<TimerProvider>
  {children}
</TimerProvider>

// TimerContext 提供:
{
  timerState: TimerState,
  remaining: number,
  currentTask: Task | null,
  currentPhase: 'focus' | 'rest',
}
```

### 13.2 路由设计 (expo-router)

```
(tabs)/
  index.tsx          → 专注计时主页
  tasks.tsx          → 任务列表
  stats.tsx          → 统计视图
  settings.tsx       → 设置

task/
  [id].tsx           → 任务专注历史详情
  edit/[id].tsx      → 编辑任务
  edit/new.tsx       → 新建任务

category/
  manage.tsx         → 分类管理列表
  edit/[id].tsx      → 编辑分类
  edit/new.tsx       → 新建分类

queue/
  manage.tsx         → 队列管理列表
  edit.tsx           → 编辑队列
  execute.tsx        → 队列执行界面

poster/
  generate.tsx       → 海报参数配置
  preview.tsx        → 海报预览与分享

data/
  export.tsx         → 数据导出选项
  import.tsx         → 数据导入确认
```

### 13.3 主题系统 (Material Design 3)

```
src/theme/index.ts:
  - MD3 Light/Dark 色彩角色
  - 排版比例 (display, headline, title, body, label)
  - 形状比例 (corner radius)
  - 由 NativeWind 的 tailwind.config.ts 映射 MD3 Token
```

```typescript
// NativeWind 主题扩展
const md3Colors = {
  primary: '#6750A4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  surface: '#FFFBFE',
  surfaceVariant: '#E7E0EC',
  error: '#B3261E',
  // ...
};
```

### 13.4 依赖注入

使用工厂函数组装模块依赖：

```typescript
// src/modules/_bootstrap.ts
function createServices(db: IDatabase) {
  const categoryRepo = new CategoryRepository(db);
  const taskRepo = new TaskRepository(db);
  const sessionRepo = new FocusSessionRepository(db);
  const encouragementRepo = new EncouragementRepository(db);
  const queueRepo = new QueueRepository(db);
  const settingsRepo = new SettingsRepository(db);

  const notificationService = new NotificationService();
  const vibrationService = new VibrationService();
  const foregroundService = new ForegroundService();

  const categoryService = new CategoryService(categoryRepo);
  const taskService = new TaskService(taskRepo, categoryRepo);
  const encouragementService = new EncouragementService(encouragementRepo);
  const statsQueryService = new StatsQueryService(db);
  const focusSessionService = new FocusSessionService(sessionRepo);

  const timerEngine = new TimerEngine();
  const queueExecutor = new QueueExecutor(
    timerEngine, notificationService, vibrationService, encouragementService
  );

  const exportService = new ExportService(db, /* fileService */);
  const importService = new ImportService(db);

  return {
    categoryService,
    taskService,
    timerEngine,
    queueExecutor,
    focusSessionService,
    notificationService,
    vibrationService,
    foregroundService,
    encouragementService,
    statsQueryService,
    exportService,
    importService,
  };
}
```

---

## 14. Phase 阶段规划

### Phase 1 (MVP)

| 模块 | 内容 |
|------|------|
| Storage | 数据库初始化、Migrations v1、Category/Task/FocusSession/Encouragement/Settings Repository |
| TaskManager | Category CRUD 完整实现、Task CRUD 完整实现 |
| Timer | TimerEngine 完整实现、FocusSessionService 基础实现 |
| Notification | 基础本地通知 + 震动 |
| Encouragement | 内置 50+ 条语句 + 随机选取（不含自定义编辑） |
| Statistics | 日/周视图 + 基础图表（饼图 + 简单柱状图） |
| Confirmation | 5 种确认对话框 |

### Phase 2

| 模块 | 内容 |
|------|------|
| Storage | Migration v2 (queues, queue_items) |
| Timer | QueueExecutor 完整实现、队列拖拽排序 |
| Notification | ForegroundService 完整实现、通知 Channel 配置 |
| Encouragement | 用户自定义增删改 |
| Statistics | 月/年视图 + GitHub 热力图 + 趋势折线图 + 关键数字卡片、记录编辑/删除 |
| Poster | 海报生成与分享 |
| DataTransfer | JSON/CSV 导出、文件分享 |

### Phase 3

| 模块 | 内容 |
|------|------|
| Storage | Migration v3 (updated_at, sync_status 列) |
| CloudSync | Firebase 匿名认证、Google 升级绑定、Firestore 双向同步、冲突解决 |
| DataTransfer | JSON 导入（含冲突检测与合并/覆盖） |

---

## 15. 错误处理总体策略

```
层级              处理方式
─────────────────────────────────────
Repository 层    抛出 DatabaseError，包含原始信息和上下文
Service 层       捕获 Repository 异常，转换为业务异常（ValidationError, NotFoundError 等）
UI 层            通过 Error Boundary 捕获渲染异常，通过 try/catch 捕获操作异常并 toast 提示
```

业务异常类型：
- `ValidationError` — 输入校验失败（如名称过长）
- `NotFoundError` — 实体不存在
- `ConflictError` — 数据冲突（如导入冲突）
- `SyncError` (Phase 3) — 同步失败

---

## 16. 目录结构（完整）

```
syncTodo/
├── app/                          # expo-router 页面
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── tasks.tsx
│   │   ├── stats.tsx
│   │   └── settings.tsx
│   ├── task/
│   │   ├── [id].tsx
│   │   └── edit/
│   │       ├── [id].tsx
│   │       └── new.tsx
│   ├── category/
│   │   ├── manage.tsx
│   │   └── edit/
│   │       ├── [id].tsx
│   │       └── new.tsx
│   ├── queue/
│   │   ├── manage.tsx
│   │   ├── edit.tsx
│   │   └── execute.tsx
│   ├── poster/
│   │   ├── generate.tsx
│   │   └── preview.tsx
│   ├── data/
│   │   ├── export.tsx
│   │   └── import.tsx
│   └── _layout.tsx
├── src/
│   ├── storage/
│   │   ├── database.ts
│   │   ├── migrations/
│   │   │   ├── v1_initial.ts
│   │   │   ├── v2_queue.ts
│   │   │   └── v3_sync.ts
│   │   ├── repositories/
│   │   │   ├── category.repo.ts
│   │   │   ├── task.repo.ts
│   │   │   ├── focusSession.repo.ts
│   │   │   ├── queue.repo.ts
│   │   │   ├── encouragement.repo.ts
│   │   │   └── settings.repo.ts
│   │   └── types.ts
│   ├── modules/
│   │   ├── _bootstrap.ts
│   │   ├── task/
│   │   │   ├── category.service.ts
│   │   │   ├── task.service.ts
│   │   │   └── types.ts
│   │   ├── timer/
│   │   │   ├── timer-engine.ts
│   │   │   ├── queue-executor.ts
│   │   │   ├── focus-session.service.ts
│   │   │   └── types.ts
│   │   ├── notification/
│   │   │   ├── foreground-service.ts
│   │   │   ├── notification.service.ts
│   │   │   ├── vibration.service.ts
│   │   │   └── types.ts
│   │   ├── encouragement/
│   │   │   ├── encouragement.service.ts
│   │   │   ├── built-in-phrases.ts
│   │   │   └── types.ts
│   │   ├── statistics/
│   │   │   ├── stats-query.service.ts
│   │   │   ├── chart-transformers.ts
│   │   │   ├── key-metrics.ts
│   │   │   └── types.ts
│   │   ├── data-transfer/
│   │   │   ├── export.service.ts
│   │   │   ├── import.service.ts
│   │   │   ├── file.service.ts
│   │   │   └── types.ts
│   │   ├── poster/
│   │   │   ├── poster-generator.ts
│   │   │   ├── poster-charts.ts
│   │   │   ├── poster-themes.ts
│   │   │   └── types.ts
│   │   └── sync/
│   │       ├── auth.service.ts
│   │       ├── sync.service.ts
│   │       ├── sync-monitor.ts
│   │       └── types.ts
│   ├── components/
│   │   ├── confirmation/
│   │   │   ├── ConfirmDialog.tsx
│   │   │   └── ConfirmProvider.tsx
│   │   ├── charts/
│   │   │   ├── PieChart.tsx
│   │   │   ├── HeatmapChart.tsx
│   │   │   ├── LineChart.tsx
│   │   │   └── KeyMetricsCards.tsx
│   │   └── ui/
│   ├── hooks/
│   │   ├── useTimer.ts
│   │   ├── useDatabase.ts
│   │   └── useConfirm.ts
│   ├── utils/
│   │   ├── time.ts
│   │   ├── format.ts
│   │   └── id.ts
│   └── theme/
│       └── index.ts
└── doc/
    ├── REQUIREMENTS.md
    └── DETAILED_DESIGN.md
```
