# 番茄专注计时器 — 概要设计文档

## 1. 概述

本文档描述番茄专注计时器的概要设计，包括模块划分、模块职责、模块间关系及核心数据流。

### 1.1 关键设计决策

| 决策项 | 选择 |
|--------|------|
| 导航结构 | 抽屉导航（Drawer）+ Stack |
| 状态管理 | Zustand |
| 队列休息后下一任务 | 用户可在设置中选择自动开始或手动开始 |
| 放弃计时 | 保存为 `abandoned` 状态记录 |
| 本地数据加密 | 不加密（明文存储） |
| 「未分类」分类 | 系统在首次需要时自动创建普通分类，用户可改名或删除 |

---

## 2. 架构总览

采用**分层架构**，自上而下分为三层：表现层、业务层、基础层。

```
┌─────────────────────────────────────────────────────────────┐
│                      表现层 (Presentation)                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐   │
│  │ 计时器页  │ │ 任务管理页 │ │  统计页   │ │ 设置/海报/…  │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘   │
│                        ▲                                     │
│                        │ 读取 / 调用                          │
├────────────────────────┼─────────────────────────────────────┤
│                      业务层 (Business)                        │
│  ┌────────┐ ┌────────┐ ┌──────┐ ┌──────┐ ┌──────────┐     │
│  │  Task  │ │ Timer  │ │Queue │ │ Stats│ │Encourage │     │
│  │Category│ │  Rest  │ │      │ │Record│ │Confirm   │     │
│  └────────┘ └────────┘ └──────┘ └──────┘ └──────────┘     │
│  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌────────┐          │
│  │Notificat.│ │ DataIO   │ │Poster  │ │Settings│          │
│  └──────────┘ └──────────┘ └────────┘ └────────┘          │
│                        ▲                                     │
│                        │ 读写                                 │
├────────────────────────┼─────────────────────────────────────┤
│                      基础层 (Infrastructure)                  │
│  ┌─────────────────┐  ┌──────────────────────┐               │
│  │  Storage (SQLite)│  │  Foreground Service   │               │
│  └─────────────────┘  └──────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

### 2.1 层级约束

- **表现层**只能调用业务层暴露的接口（Zustand store actions / selectors），不得直接访问 Storage。
- **业务层**模块之间通过 Zustand store 或直接函数调用通信，不产生环形依赖。
- **基础层**不依赖业务层和表现层。

---

## 3. 模块划分

### 3.1 模块总览

| 模块 | 所属层 | 核心职责 |
|------|--------|----------|
| **Storage** | 基础层 | 数据库初始化、迁移、CRUD 封装 |
| **ForegroundService** | 基础层 | Android 前台服务生命周期管理 |
| **Category** | 业务层 | 分类增删改查、排序 |
| **Task** | 业务层 | 任务增删改查、归档、关联分类 |
| **Timer** | 业务层 | 专注计时核心状态机、暂停/继续/放弃 |
| **Rest** | 业务层 | 休息计时、跳过休息、休息结束提醒 |
| **Queue** | 业务层 | 队列 CRUD、拖拽排序、循环开关、队列执行引擎 |
| **Encouragement** | 业务层 | 预设 + 自定义鼓励语句管理、随机抽取 |
| **Statistics** | 业务层 | 多维度数据聚合、图表数据计算 |
| **Record** | 业务层 | 专注记录查看、编辑、删除 |
| **Notification** | 业务层 | 系统通知发送、震动控制 |
| **DataIO** | 业务层 | JSON/CSV 导出、JSON 导入与冲突处理 |
| **Poster** | 业务层 | 海报内容生成、截图、分享 |
| **Confirm** | 业务层 | 危险操作确认对话框 |
| **Settings** | 业务层 | 用户偏好读写（自动开始、配色等） |
| **Navigation** | 表现层 | 抽屉 + Stack 导航结构 |
| **Screens** | 表现层 | 各页面 UI 组件 |

### 3.2 模块依赖关系

```
Timer ──────► Task ──────► Category ──────► Storage
  │              │
  ├──► Rest      └──► Statistics ◄── Record
  ├──► Queue                       ◄── Poster
  ├──► Encouragement
  ├──► Notification
  └──► Record

Queue ──────► Task ──────► Storage
  └──► Timer (启动队列时调用)

DataIO ──────► Storage (全量读写)
Poster ──────► Statistics (图表数据)

Settings ────► Storage (偏好键值存储)
Confirm ───── (独立模块，被各业务模块调用)
```

**规则**：所有模块通过 Storage 访问数据库，模块间不直接查询对方的表。

---

## 4. 核心模块详细设计

### 4.1 Timer 状态机

计时器是应用的核心，使用有限状态机管理。

```
                    ┌─────────┐
                    │  IDLE   │◄──────────────────────────┐
                    └────┬────┘                           │
                         │ start(task)                     │
                    ┌────▼────┐        pause()       ┌────┴────┐
                    │ FOCUS_  │ ─────────────────►  │ FOCUS_  │
                    │ RUNNING │ ◄─────────────────  │ PAUSED  │
                    └────┬────┘      resume()       └────┬────┘
                         │                               │
                         │ onTimerEnd / abandon()        │ abandon()
          ┌──────────────┼──────────────┐                │
     ┌────▼────┐   ┌────▼────┐   ┌─────▼─────┐          │
     │  FOCUS_ │   │  REST_  │   │ ABANDONED │◄─────────┘
     │COMPLETED│   │ RUNNING │   └───────────┘
     └────┬────┘   └────┬────┘      (保存已用时间,
          │             │           标记abandoned)
     skipRest()    onTimerEnd
          │             │
     ┌────▼────┐   ┌────▼────┐
     │  IDLE   │   │  REST_  │
     │ (无队列  │   │COMPLETED│
     │ 或队列  │   └────┬────┘
     │ 结束)   │        │
     └─────────┘   ┌────▼────┐
                   │  队列   │
                   │ 下一任务 │
                   └─────────┘
```

**状态说明**：

| 状态 | 含义 |
|------|------|
| `IDLE` | 无计时器运行 |
| `FOCUS_RUNNING` | 专注计时进行中 |
| `FOCUS_PAUSED` | 专注计时已暂停 |
| `FOCUS_COMPLETED` | 专注计时结束，等待用户选择休息或跳过 |
| `REST_RUNNING` | 休息计时进行中 |
| `REST_COMPLETED` | 休息计时结束 |
| `ABANDONED` | 用户主动放弃（终端状态，保存已用时间后转 IDLE） |

**伴随数据**（每次状态迁移时更新）：

```
{
  currentTaskId: string | null,     // 当前任务
  currentQueueId: string | null,    // 所在队列（可为 null）
  currentQueueIndex: number | null, // 队列当前位置
  focusDuration: number,            // 本次专注时长（秒）
  restDuration: number,             // 本次休息时长（秒）
  remainingMs: number,              // 倒计时剩余毫秒
  startedAt: number | null,         // 本次计时开始时间戳
  elapsedMs: number,                // 已用毫秒（用于放弃时记录）
}
```

### 4.2 Queue 执行引擎

#### 4.2.1 数据结构

```
Queue {
  id: string
  name: string
  isLoop: boolean
  items: QueueItem[]
}

QueueItem {
  taskId: string
  focusDuration: number   // 秒，覆盖任务的默认值
  restDuration: number    // 秒，覆盖任务的默认值
  sortOrder: number
}
```

#### 4.2.2 执行流程

```
startQueue(queueId)
  │
  ├─► 读取 Queue，取 sortOrder 最小的 QueueItem
  ├─► 根据 QueueItem.focusDuration 启动 FOCUS_RUNNING
  │
  ├─► FOCUS_COMPLETED → 用户选「进入休息」
  │     └─► 根据 QueueItem.restDuration 启动 REST_RUNNING
  │
  ├─► FOCUS_COMPLETED → 用户选「跳过休息」
  │     └─► 当前 index++
  │           ├─► index < items.length → 启动下一个 FOCUS_RUNNING
  │           └─► index >= items.length
  │                 ├─► isLoop=true → index=0，重新开始
  │                 └─► isLoop=false → IDLE
  │
  └─► REST_COMPLETED
        └─► 当前 index++
              ├─► index < items.length → 自动/手动 启动下一个 FOCUS_RUNNING
              └─► index >= items.length
                    ├─► isLoop=true → index=0，重新开始
                    └─► isLoop=false → IDLE
```

#### 4.2.3 自动开始 vs 手动开始

用户可在设置中切换 `autoStartNextTask`。仅影响队列模式下休息结束后的行为：
- `true`：REST_COMPLETED 后自动进入下一个任务的 FOCUS_RUNNING
- `false`：REST_COMPLETED 后弹出提示，用户手动确认后开始

### 4.3 统计模块

#### 4.3.1 聚合维度

| 维度 | 数据来源 | 产出 |
|------|----------|------|
| 日视图 | FocusSession (当日) | 各分类/任务时长分布 |
| 周视图 | FocusSession (近7日) | 每日时长趋势 |
| 月视图 | FocusSession (近30日) | 每日专注汇总 |
| 年视图 | FocusSession (近365日) | 全年活跃度概览 |

#### 4.3.2 图表类型与数据

| 图表 | 计算方式 |
|------|----------|
| **饼状图** | 按 Category 聚合 FocusSession.duration (status='completed')，计算占比 |
| **热力图** | 按日期聚合每日总专注时长，映射到颜色梯度（0/浅→深） |
| **趋势折线图** | 按日期聚合每日专注时长，生成 (date, duration) 序列 |
| **关键数字卡片** | 总时长=SUM(duration)、完成次数=COUNT(status='completed')、连续打卡=最长连续有记录天数、日均=总时长/有记录天数 |

#### 4.3.3 无关联任务的处理

删除任务后，FocusSession.taskId 保留但对应 Task 已不存在。统计时：
- 这些记录的时长仍纳入总计
- 饼状图中归入「已删除任务」分类
- 明细列表中以灰色展示，标注「已删除」

### 4.4 「未分类」分类管理

- 系统不预置「未分类」
- 首次删除分类时，自动创建一个名为「未分类」的普通 Category
- 用户可对其改名、改颜色图标、甚至删除（删除后如再次需要会重新创建）
- 创建任务时，分类默认为可选，不强制选择

### 4.5 数据导入导出

#### 4.5.1 导出

```
导出流程:
  1. 用户选择格式 (JSON/CSV) + 时间范围
  2. 从 Storage 读取: Category, Task, FocusSession (按时间范围过滤),
     Encouragement, Settings
  3. 序列化为目标格式
  4. 写入临时文件
  5. 调用 expo-sharing 系统分享
```

- JSON 导出：全量结构化数据
- CSV 导出：仅输出 FocusSession 记录（每行一条：任务名、分类名、开始时间、结束时间、时长、状态）

#### 4.5.2 导入

```
导入流程:
  1. 用户选择 JSON 文件
  2. 解析 JSON，校验结构
  3. 读取现有数据，对比冲突 (同名任务、重复记录等)
  4. 弹出选择: 合并 / 覆盖
     合并: 导入数据追加到现有数据，id 冲突时跳过
     覆盖: 二次确认 → 清空所有表 → 写入导入数据 → 重新初始化
```

---

## 5. 导航设计

### 5.1 导航结构

```
Drawer Navigator (抽屉导航)
├── 计时器 (首页)
├── 任务管理
├── 队列管理
├── 统计
├── 海报生成
└── 设置

Stack Navigator (叠加在 Drawer 之上)
├── 任务专注历史详情页
├── 任务编辑页
├── 分类编辑页
├── 队列编辑页
├── 记录编辑页
└── 数据导入导出页
```

### 5.2 页面路由表

| 路由名 | 页面 | 入口 |
|--------|------|------|
| `Timer` | 计时器主界面 | Drawer 首页 |
| `TaskList` | 任务列表（含分类筛选） | Drawer |
| `TaskDetail` | 任务专注历史详情（图表） | 点击任务 |
| `TaskEdit` | 创建/编辑任务 | TaskList 浮动按钮 |
| `CategoryEdit` | 创建/编辑分类 | TaskList |
| `QueueList` | 队列列表 | Drawer |
| `QueueEdit` | 创建/编辑队列（含拖拽排序） | QueueList |
| `Statistics` | 统计视图（日/周/月/年） | Drawer |
| `RecordEdit` | 编辑专注记录 | Statistics 记录明细 |
| `Poster` | 海报生成与预览 | Drawer |
| `Settings` | 应用设置 | Drawer |
| `DataIO` | 数据导入导出 | Settings |

---

## 6. 状态管理设计

### 6.1 Zustand Store 划分

| Store | 职责 | 持久化 |
|-------|------|--------|
| `useTimerStore` | 计时器状态机、当前任务、剩余时间、队列位置 | 否（内存） |
| `useTaskStore` | 任务与分类列表、选中项 | 否（通过 Storage 读写） |
| `useQueueStore` | 队列列表、当前执行队列 | 否（通过 Storage 读写） |
| `useSettingsStore` | 用户偏好：自动开始、主题配色等 | 是（MMKV / AsyncStorage） |
| `useStatsStore` | 统计数据缓存、当前维度 | 否（按需计算） |

### 6.2 跨 Store 通信

- Timer 启动任务时：`useTimerStore.start()` 内部调用 `useTaskStore` 读取任务信息
- Timer 状态变更时：通知 `useNotificationStore` 触发通知/震动
- 统计页面刷新时：`useStatsStore` 通过 Storage 直接查询，不依赖其他 store

### 6.3 持久化策略

- **计时器状态**不持久化（应用重启后恢复为 IDLE，前台服务独立维护计时）
- **用户设置**通过 MMKV 持久化（读写快，适合键值对）
- **业务数据**通过 SQLite 持久化（见 Storage 模块）

---

## 7. 数据库设计

### 7.1 表结构

基于需求文档数据模型，补充实际字段：

```sql
-- 分类表
CREATE TABLE category (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT '#6750A4',
  icon        TEXT NOT NULL DEFAULT 'folder',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

-- 任务表
CREATE TABLE task (
  id                      TEXT PRIMARY KEY,
  category_id             TEXT,
  name                    TEXT NOT NULL,
  default_focus_duration  INTEGER NOT NULL DEFAULT 1500,  -- 秒
  default_rest_duration   INTEGER NOT NULL DEFAULT 300,
  is_archived             INTEGER NOT NULL DEFAULT 0,
  sort_order              INTEGER NOT NULL DEFAULT 0,
  created_at              INTEGER NOT NULL,
  FOREIGN KEY (category_id) REFERENCES category(id) ON DELETE SET NULL
);

-- 专注记录表
CREATE TABLE focus_session (
  id          TEXT PRIMARY KEY,
  task_id     TEXT,
  task_name   TEXT NOT NULL,         -- 冗余存储，任务删除后仍可显示
  category_id TEXT,                   -- 冗余存储，分类删除后仍可显示
  start_time  INTEGER NOT NULL,
  end_time    INTEGER,
  duration    INTEGER NOT NULL,      -- 秒
  type        TEXT NOT NULL CHECK(type IN ('focus','rest')),
  status      TEXT NOT NULL CHECK(status IN ('completed','abandoned','interrupted')),
  created_at  INTEGER NOT NULL,
  FOREIGN KEY (task_id) REFERENCES task(id) ON DELETE SET NULL
);

-- 队列表
CREATE TABLE queue (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  is_loop    INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- 队列项表
CREATE TABLE queue_item (
  id              TEXT PRIMARY KEY,
  queue_id        TEXT NOT NULL,
  task_id         TEXT NOT NULL,
  focus_duration  INTEGER NOT NULL,   -- 秒
  rest_duration   INTEGER NOT NULL,   -- 秒
  sort_order      INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (queue_id) REFERENCES queue(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES task(id) ON DELETE CASCADE
);

-- 鼓励语句表
CREATE TABLE encouragement (
  id          TEXT PRIMARY KEY,
  text        TEXT NOT NULL,
  is_built_in INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

-- 设置表（键值对）
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

### 7.2 数据库选型理由

选用 **expo-sqlite**（配合 drizzle-orm 或原始 SQL）：
- WatermelonDB 的 LokiJS 适配层在 Android 上有性能问题
- expo-sqlite 是 Expo 官方维护，与 Bare Workflow 兼容好
- 数据量不大（单用户，记录 < 10万条），原始 SQL 足够
- 不加密，直接用明文

---

## 8. 前台服务设计

### 8.1 职责

通过 Android Foreground Service 实现应用后台时计时器继续运行：

```
┌─────────────────────────────────────┐
│         React Native (JS)           │
│  ┌─────────┐  ┌──────────────────┐  │
│  │Timer    │  │Notification     │  │
│  │Store    │◄─┤Module            │  │
│  └────┬────┘  └────────┬─────────┘  │
│       │                │            │
├───────┼────────────────┼────────────┤
│       │    Native      │            │
│  ┌────▼────┐  ┌────────▼─────────┐  │
│  │expo-    │  │expo-notifications│  │
│  │task-    │  │expo-haptics      │  │
│  │manager  │  └──────────────────┘  │
│  └────┬────┘                        │
│       │                             │
│  ┌────▼────────────────────────┐    │
│  │ Foreground Service          │    │
│  │  - 通知栏显示剩余时间        │    │
│  │  - 计时器倒计时             │    │
│  │  - 到点时通知 JS 层         │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

### 8.2 生命周期

- **进入后台**：JS 计时器移交前台服务，服务启动通知栏显示
- **回到前台**：JS 计时器从服务读取当前剩余时间，接管 UI 更新
- **应用被杀死**：前台服务继续运行，计时到期后发送系统通知
- **设备重启**：服务不自动恢复，计时状态丢失（IDLE），之前未完成记录保存为 `interrupted`

---

## 9. 核心数据流

### 9.1 单任务专注流程

```
用户                  UI                    Timer Store         Storage         Notification
 │                     │                        │                  │                │
 │ 选择任务并开始       │                        │                  │                │
 │────────────────────►│                        │                  │                │
 │                     │ start(taskId, dur)      │                  │                │
 │                     │───────────────────────►│                  │                │
 │                     │                        │ 创建 FocusSession│                │
 │                     │                        │─────────────────►│                │
 │                     │                        │ state=FOCUS_RUNNING               │
 │                     │◄─ 倒计时 UI 更新 ──────│                  │                │
 │                     │                        │                  │                │
 │ 点击暂停             │                        │                  │                │
 │────────────────────►│ pause()                │                  │                │
 │                     │───────────────────────►│                  │                │
 │                     │                        │ state=FOCUS_PAUSED                │
 │                     │                        │                  │                │
 │ 点击继续 / 放弃      │                        │                  │                │
 │  (略)               │                        │                  │                │
 │                     │                        │                  │                │
 │ [计时器到期]         │                        │                  │                │
 │                     │                        │ state=FOCUS_COMPLETED            │
 │                     │                        │──────────────────────────────────►│
 │                     │                        │                  │  震动 + 通知    │
 │                     │◄─ 鼓励语句 ────────────│                  │                │
 │                     │◄─ 休息确认弹窗 ────────│                  │                │
 │                     │                        │                  │                │
 │ 选择「进入休息」     │                        │                  │                │
 │────────────────────►│ startRest(dur)         │                  │                │
 │                     │───────────────────────►│                  │                │
 │                     │                        │ state=REST_RUNNING               │
 │                     │                        │                  │                │
 │ [休息结束]           │                        │                  │                │
 │                     │                        │ state=REST_COMPLETED             │
 │                     │                        │──────────────────────────────────►│
 │                     │                        │                  │  震动 + 通知    │
 │                     │◄─ 休息结束提示 ────────│                  │                │
```

### 9.2 队列执行流程

```
startQueue(queueId)
  │
  ▼
读取 Queue + QueueItem (按 sortOrder 排序)
  │
  ▼
index = 0
  │
  ▼
┌───────────────────────────────────┐
│ items[index].focusDuration       │──► FOCUS_RUNNING
│ 计时结束                          │
│ FOCUS_COMPLETED                   │
│ 弹出鼓励语句 + 休息确认            │
│                                   │
│  ┌── 用户选「进入休息」            │
│  │   items[index].restDuration   │──► REST_RUNNING
│  │   休息结束                      │
│  │   REST_COMPLETED               │
│  │   震动 + 通知                   │
│  └── 用户选「跳过休息」            │
│                                   │
│ index++                           │
│                                   │
│ index < items.length? ──Yes──► 循环
│   │
│   No
│   │
│   isLoop? ──Yes──► index=0, 循环
│     │
│     No
│     │
│   IDLE (队列完成)
└───────────────────────────────────┘
```

---

## 10. 接口设计（模块对外接口概要）

### 10.1 Timer Store

```typescript
interface TimerStore {
  // 状态
  state: TimerState;
  currentTaskId: string | null;
  remainingMs: number;
  totalDurationMs: number;
  progress: number; // 0-1

  // 操作
  startFocus: (taskId: string, focusDuration: number, restDuration: number, queueContext?: QueueContext) => void;
  pause: () => void;
  resume: () => void;
  abandon: () => Promise<void>;        // 保存 abandoned 记录
  startRest: (duration: number) => void;
  skipRest: () => void;                // 跳过休息，推进队列或回到 IDLE
}
```

### 10.2 Queue Store

```typescript
interface QueueStore {
  queues: Queue[];
  loadQueues: () => Promise<void>;
  createQueue: (name: string) => Promise<string>;
  deleteQueue: (id: string) => Promise<void>;
  updateQueue: (id: string, data: Partial<Queue>) => Promise<void>;
  addItem: (queueId: string, taskId: string, focusDur: number, restDur: number) => Promise<void>;
  removeItem: (queueId: string, itemId: string) => Promise<void>;
  reorderItems: (queueId: string, fromIndex: number, toIndex: number) => Promise<void>;
  startQueue: (queueId: string) => Promise<void>;
}
```

### 10.3 Storage 模块

```typescript
// 所有数据访问通过统一的 database 实例
interface Storage {
  // Category
  categories: {
    list: () => Promise<Category[]>;
    get: (id: string) => Promise<Category | null>;
    create: (data: CreateCategory) => Promise<Category>;
    update: (id: string, data: Partial<Category>) => Promise<void>;
    delete: (id: string) => Promise<void>;   // 自动创建「未分类」并迁移任务
  };
  // Task, FocusSession, Queue, Encouragement, Settings ... (类似模式)
}
```

### 10.4 Statistics 模块

```typescript
interface StatisticsService {
  getSummary: (range: DateRange) => Promise<SummaryStats>;
  getCategoryDistribution: (range: DateRange) => Promise<PieChartData[]>;
  getHeatmapData: (range: DateRange) => Promise<HeatmapCell[]>;
  getTrendData: (range: DateRange) => Promise<TrendPoint[]>;
  getDailyRecords: (date: string) => Promise<FocusSession[]>;
  getStreakDays: () => Promise<number>;
}
```

---

## 11. 错误处理策略

| 场景 | 策略 |
|------|------|
| 数据库读写失败 | Toast 提示用户，不阻塞 UI |
| 前台服务启动失败 | 降级为纯 JS 计时（仅前台有效），通知用户开启权限 |
| 通知权限未授权 | 首次启动时请求，拒绝后仅震动不弹通知 |
| 导入文件格式错误 | 解析失败后提示「文件格式不正确」 |
| 导入数据冲突 | 弹出合并/覆盖选择，不做静默处理 |
| 分享失败 | 提示用户重试 |

---

## 12. Phase 2 / Phase 3 预留

### 12.1 CloudSync 模块（Phase 2-3）

```
┌──────────┐    ┌──────────────┐    ┌───────────┐
│  App     │◄──►│ CloudSync    │◄──►│ Firebase  │
│ (Storage)│    │ - Auth       │    │ - Firestore
│          │    │ - Sync Engine│    │ - Auth     │
└──────────┘    └──────────────┘    └───────────┘
```

- 在 Storage 层增加 SyncObserver，监听本地数据变更
- CloudSync 模块独立于现有模块，通过 Storage 接口读写
- 冲突策略：`updated_at` 字段，最后修改时间优先
- 匿名账号本地的数据在升级绑定前不同步到云端

### 12.2 预留扩展点

- `Encouragement` 模块预留自定义语句字段（`is_built_in` 已设计）
- `Poster` 模块预留配色主题参数（`colorTheme`）
- `Settings` 表为键值对设计，随时扩展新配置项

---

## 13. 目录结构（建议）

```
src/
├── app/                    # 导航配置
│   ├── _layout.tsx         # Drawer + Stack
│   └── (drawer)/
│       ├── index.tsx       # 计时器页
│       ├── tasks.tsx       # 任务管理
│       ├── queues.tsx      # 队列管理
│       ├── stats.tsx       # 统计
│       ├── poster.tsx      # 海报
│       └── settings.tsx    # 设置
├── features/               # 业务模块
│   ├── timer/
│   │   ├── store.ts        # useTimerStore
│   │   ├── stateMachine.ts # 状态机逻辑
│   │   └── components/     # Timer UI 组件
│   ├── tasks/
│   │   ├── store.ts
│   │   └── components/
│   ├── queue/
│   │   ├── store.ts
│   │   └── components/
│   ├── stats/
│   │   ├── service.ts      # 统计计算
│   │   └── components/
│   ├── encouragement/
│   ├── records/
│   ├── notifications/
│   ├── data-io/
│   ├── poster/
│   └── confirm/
├── services/               # 基础设施
│   ├── database.ts         # SQLite 初始化 + 迁移
│   ├── foreground-service.ts
│   └── haptics.ts
├── hooks/                  # 通用 hooks
├── components/             # 通用 UI 组件
└── constants/              # 常量、预设数据
```

---

## 14. 风险与待定项

| 项目 | 说明 |
|------|------|
| expo-sqlite 性能 | 大量 FocusSession 记录时聚合查询性能需实测，必要时对统计查询做索引优化或预聚合表 |
| 前台服务兼容性 | Android 各厂商对前台服务限制不同（小米、OPPO 等），需真机验证 |
| 海报渲染性能 | react-native-skia + view-shot 生成复杂海报的性能需验证 |
| WatermelonDB 移除 | 需求中列为选项，设计选择了 expo-sqlite。如有强烈理由可切换 |
