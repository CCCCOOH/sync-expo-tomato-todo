# SyncTodo

基于 Expo (React Native) 的番茄钟专注计时应用，支持任务管理、队列执行、统计分析和海报生成。采用 Material Design 3 暗色主题，通过原生 Android 悬浮窗和 WakeLock 机制实现可靠的息屏后台计时。

## 目录

- [快速开始](#快速开始)
- [应用使用指南](#应用使用指南)
- [技术架构总览](#技术架构总览)
- [模块详解](#模块详解)
  - [路由与页面](#路由与页面)
  - [存储层](#存储层)
  - [仓储层](#仓储层)
  - [服务层](#服务层)
  - [计时引擎](#计时引擎)
  - [通知系统](#通知系统)
  - [Android 原生模块](#android-原生模块)
  - [状态管理](#状态管理)
  - [主题系统](#主题系统)
  - [统计模块](#统计模块)
  - [队列系统](#队列系统)
- [数据流](#数据流)
- [开发指南](#开发指南)

---

## 快速开始

### 环境要求

- Node.js 18+
- Expo CLI
- Android Studio (用于 Android 构建)
- Xcode (用于 iOS 构建，可选)

### 安装与运行

```bash
# 安装依赖
npm install

# 启动 Expo 开发服务器
npm start

# 在 Android 设备/模拟器上运行
npm run android

# 在 iOS 设备/模拟器上运行
npm run ios

# 运行测试
npm test

# 类型检查
npm run typecheck

# 代码检查
npm run lint
```

### Android 原生构建

```bash
cd android && ./gradlew assembleDebug
```

`android/local.properties` 需配置 `sdk.dir=/path/to/Android/sdk`。

---

## 应用使用指南

### 基础专注流程

1. **创建任务** — 在「任务」标签页点击 + 按钮，输入任务名称、选择分类、设置默认专注/休息时长
2. **开始专注** — 在「专注」标签页点击「选择要专注的任务」，从列表中选择一个任务。计时器开始倒计时
3. **暂停/恢复** — 点击中央按钮暂停或恢复计时
4. **提前结束** — 点击左侧停止按钮：
   - **不足 30 秒**：不会记录专注时长，弹出警告确认
   - **超过 30 秒**：记录已用时长，可选择进入休息或跳过休息
5. **专注完成** — 倒计时归零后，自动弹出对话框询问是否进入休息模式
6. **休息模式** — 圆圈变为绿色，倒计时结束后提示「休息完成」

### 队列模式

队列模式允许按顺序执行多个专注任务：

1. 在「专注」页打开任务选择器，点击任务右侧的 ⊕ 按钮将任务加入队列
2. 或进入「队列管理」页面手动添加、排序任务
3. 点击「执行队列」开始按顺序执行
4. 执行界面显示当前进度、下一任务预览和完整时间轴
5. 可跳过休息、跳过下一个任务或停止整个队列

### 任务管理

- **分类管理** — 在「设置 → 分类管理」中创建、编辑、删除分类。删除分类时，其下的任务会自动移至「未分类」
- **任务编辑** — 点击任务进入详情页，再点击右上角编辑按钮
- **批量操作** — 在任务页长按进入管理模式，可批量选择、归档或删除
- **专注历史** — 任务详情页显示该任务的所有专注记录和历史统计

### 统计查看

「统计」标签页提供：
- **关键指标卡片**：总专注时长、完成次数、连续打卡天数、日均专注
- **时间范围饼图**：今日、本周、本月、本年的任务时间占比
- **7 天趋势柱状图**：近一周每日专注时长变化
- **最佳表现日**：历史中专注时长最多的一天

### 数据导出/导入

- **导出** — 支持 JSON 和 CSV 格式，可按时间范围筛选
- **导入** — 支持 JSON 文件导入，自动检测冲突并提示覆盖确认

### 通知与权限

- 首次启动会请求通知权限（Android 13+）
- 「设置」页面可查看和管理通知权限、悬浮窗权限的状态
- 通知设置中可单独开关：专注完成提醒、休息提醒、一分钟预警、振动反馈

---

## 技术架构总览

```
┌──────────────────────────────────────────────────────┐
│                    UI 层 (app/ + components/)          │
│  expo-router 页面  │  React Context  │  UI 组件库      │
├──────────────────────────────────────────────────────┤
│                  服务层 (src/modules/)                  │
│  业务逻辑验证  │  跨实体协调  │  纯函数引擎              │
├──────────────────────────────────────────────────────┤
│                 仓储层 (src/storage/repositories/)      │
│  CRUD 封装  │  snake_case → camelCase 映射             │
├──────────────────────────────────────────────────────┤
│                存储层 (src/storage/database.ts)         │
│  IDatabase 抽象  │  单例缓存  │  迁移引擎               │
├──────────────────────────────────────────────────────┤
│              SQLite (expo-sqlite)                      │
└──────────────────────────────────────────────────────┘
```

**核心设计原则：**
- 每层只与下一层通信，UI 不直接访问数据库
- 仓储返回 `null` 表示未找到（幂等），服务抛出异常表示验证失败
- 所有时间值：数据库用毫秒时间戳，业务层用秒（duration）
- ID 使用 UUID v4 生成

---

## 模块详解

### 路由与页面

项目使用 expo-router v6 文件系统路由，所有页面在 `app/` 目录下。

**根布局 (`app/_layout.tsx`)**

```
GestureHandlerRootView
  └── ThemeProvider (主题上下文)
       └── View (背景色防白闪)
            └── TimerProvider (全局计时状态)
                 └── TimerEngineBridge (计时引擎桥接)
                      └── ConfirmProvider (确认弹窗上下文)
                           └── Stack (路由导航)
                                └── ConfirmDialog (确认弹窗 UI)
```

`_layout.tsx` 还负责：
- 配置 `expo-notifications` 的前台通知处理器（始终显示弹窗、声音、振动）
- 在组件挂载时请求通知权限（Android 13+）

**标签页 (`app/(tabs)/_layout.tsx`)**

四个底部标签：

| 标签 | 路由 | 功能 |
|------|------|------|
| 专注 | `index` | 计时器主页，任务选择，队列预览 |
| 任务 | `tasks` | 任务列表，分组显示，搜索，批量操作 |
| 统计 | `stats` | 统计数据，饼图，趋势图 |
| 设置 | `settings` | 分类管理，数据导入导出，通知设置，权限管理 |

**堆栈页面（从标签页推入）**

```
task/[id]          — 任务详情 + 专注历史 + 时间占比图
task/edit/[id]     — 编辑任务
task/edit/new      — 新建任务
category/manage    — 分类管理列表
category/edit/[id] — 编辑分类
category/edit/new  — 新建分类
queue/manage       — 队列管理（排序、删除）
queue/edit         — 添加队列项
queue/execute      — 队列执行界面
poster/generate    — 海报生成
poster/preview     — 海报预览
data/export        — 数据导出
data/import        — 数据导入
settings/notifications — 通知设置
settings/encouragement — 鼓励语管理
about              — 关于页面
```

### 存储层

**核心文件：** `src/storage/database.ts`

```
┌─────────────────────────────────────────────────────┐
│                  initDatabase(name)                   │
│                   单例缓存 Map                         │
│         ┌─────────────────────────────┐              │
│         │        Database              │              │
│         │  - query<T>(sql, params)     │              │
│         │  - execute(sql, params)      │              │
│         │  - transaction<T>(fn)        │              │
│         │  - close()                   │              │
│         └──────────┬──────────────────┘              │
│                    │ 初始化时                          │
│         ┌──────────▼──────────────────┐              │
│         │      迁移引擎                │              │
│         │  PRAGMA user_version        │              │
│         │  按版本号顺序应用迁移         │              │
│         └─────────────────────────────┘              │
└─────────────────────────────────────────────────────┘
```

**设计要点：**

1. **单例缓存** — `Map<dbName, Promise<IDatabase>>` 缓存已打开的数据库连接，防止 Android 上重复打开同一数据库导致崩溃

2. **手动事务** — 通过 `BEGIN/COMMIT/ROLLBACK` 实现，不依赖 expo-sqlite 的事务 API：
   ```typescript
   async transaction<T>(fn: (tx: ITransaction) => Promise<T>): Promise<T> {
     await this.execute('BEGIN;');
     try {
       const result = await fn(tx);
       await this.execute('COMMIT;');
       return result;
     } catch (e) {
       await this.execute('ROLLBACK;');
       throw e;
     }
   }
   ```

3. **迁移引擎** — 通过 SQLite `PRAGMA user_version` 追踪当前数据库版本。迁移文件按版本号排序，只执行比当前版本高的迁移：

   ```
   src/storage/migrations/
   ├── v1_initial.ts  — 创建 categories, tasks, focus_sessions, encouragements, settings
   └── v2_queue.ts    — 创建 queue_items 表
   ```

   每个迁移函数签名为 `(db: IDatabase) => Promise<void>`，在同一个事务中执行。

4. **错误体系** (`src/storage/types.ts`)：
   - `DatabaseError` — 数据库操作失败
   - `ValidationError` — 数据验证失败（如重复名称）
   - `NotFoundError` — 资源不存在
   - `ConflictError` — 并发冲突

### 仓储层

**位置：** `src/storage/repositories/`

每个仓储遵循统一模式：

```
┌────────────────────────────────────────────────┐
│              XxxRepository                      │
│                                                 │
│  Row 接口 (snake_case DB 列)                     │
│     ↓ mapRow() 转换函数                          │
│  Entity 接口 (camelCase JS 对象)                  │
│                                                 │
│  constructor(db: IDatabase)                     │
│                                                 │
│  CRUD 方法:                                     │
│  - findById(id)       → Entity | null           │
│  - create(data)        → Entity                 │
│  - update(id, data)    → Entity                 │
│  - delete(id)          → void                   │
│                                                 │
│  专用查询方法（各仓储不同）                         │
└────────────────────────────────────────────────┘
```

**各仓储职责：**

| 仓储 | 表 | 特殊方法 |
|------|-----|---------|
| `CategoryRepository` | `categories` | `reorder(ids[])` 批量更新排序 |
| `TaskRepository` | `tasks` | `findByName()` 唯一性校验，`archive()`/`unarchive()` |
| `FocusSessionRepository` | `focus_sessions` | `findByTask()`, `findByDateRange()` 时间范围查询 |
| `QueueRepository` | `queue_items` | `listOrdered()` 按 sort_order 排序，`bulkUpdateOrder()` |
| `SettingsRepository` | `settings` | `get(key)` / `set(key, value)` 键值对模式 |
| `EncouragementRepository` | `encouragements` | `listBuiltin()`, `listCustom()` |

**命名转换示例（FocusSession）：**

```typescript
// DB Row (snake_case)
interface FocusSessionRow {
  id: string;
  task_id: string;
  start_time: number;
  end_time: number | null;
  duration: number;
  type: string;
  status: string;
  created_at: number;
}

// JS Entity (camelCase)
interface FocusSession {
  id: string;
  taskId: string;
  startTime: number;
  endTime: number | null;
  duration: number;
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  createdAt: number;
}
```

### 服务层

服务层封装业务逻辑，调用仓储层执行操作。每个服务通过构造函数注入仓储实例。

#### TaskService (`src/modules/task/task.service.ts`)

```
┌─────────────────────────────────────────────────┐
│                  TaskService                      │
│                                                   │
│  构造函数(taskRepo, categoryRepo)                   │
│                                                   │
│  create(dto) ──► 验证分类存在                      │
│                ──► 检查名称唯一（不区分大小写）        │
│                ──► taskRepo.create()               │
│                                                   │
│  update(id, dto) ──► 验证分类存在（如果更换）        │
│                  ──► 检查名称唯一（排除自身）          │
│                  ──► taskRepo.update()             │
│                                                   │
│  listAll() ──► 按分类分组返回 Map<categoryId,       │
│               CategoryWithTasks>                   │
│                                                   │
│  验证失败 ──► throw ValidationError                │
└─────────────────────────────────────────────────┘
```

**名称唯一性校验机制：** `create` 和 `update` 在操作前调用 `taskRepo.findByName(name)` 检查是否已存在同名任务。`update` 时通过 `excludeId` 参数排除自身。

#### CategoryService (`src/modules/task/category.service.ts`)

```
┌─────────────────────────────────────────────────┐
│               CategoryService                     │
│                                                   │
│  delete(id) ──► 在事务中执行：                      │
│    1. 查找或创建 "未分类" 分类                      │
│    2. 将该分类下所有任务的 category_id 迁移          │
│    3. 删除该分类                                   │
│                                                   │
│  reorder(ids[]) ──► 批量更新 sort_order            │
│    ids 数组的索引即为新的 sort_order 值              │
└─────────────────────────────────────────────────┘
```

**删除分类的级联处理：**
1. `findByName('未分类')` 查找默认分类
2. 若不存在，`create({ name: '未分类' })` 创建之
3. 批量更新所有引用该分类的任务的 `category_id`
4. 删除分类记录
5. 整个过程包裹在一个 `db.transaction()` 中

#### FocusSessionService (`src/modules/timer/focus-session.service.ts`)

```
┌─────────────────────────────────────────────────┐
│             FocusSessionService                   │
│                                                   │
│  create(dto) ──► 创建会话记录                      │
│    { taskId, startTime, type, status? }           │
│    status 默认为 'completed'                       │
│    duration 初始为 0                               │
│                                                   │
│  complete(id, endTime?) ──► 完成会话               │
│    endTime 默认为 Date.now()                      │
│    计算 duration = endTime - startTime            │
│    更新 status = 'completed'                      │
│                                                   │
│  abandon(id) ──► 放弃会话                         │
│    status = 'abandoned'                           │
│                                                   │
│  recoverInterruptedSessions() ──► 恢复异常会话     │
│    查找所有非 completed/abandoned 状态的会话        │
│    标记为 'interrupted'                           │
└─────────────────────────────────────────────────┘
```

#### 其他服务

| 服务 | 文件 | 职责 |
|------|------|------|
| `QueueService` | `modules/queue/queue.service.ts` | 队列 CRUD，含 task/category 联表查询的 `listEnriched()` |
| `NotificationService` | `modules/notification/notification.service.ts` | 本地通知调度、显示、取消；Android 通知渠道创建 |
| `ForegroundService` | `modules/notification/foreground.service.ts` | Android 前台服务通知，实时倒计时更新 |
| `VibrationService` | `modules/notification/vibration.service.ts` | 振动反馈（短、长、双次） |
| `EncouragementService` | `modules/encouragement/encouragement.service.ts` | 鼓励语管理，随机抽取（滑动窗口去重） |
| `StatsQueryService` | `modules/statistics/stats-query.service.ts` | 统计分析只读查询 |

### 计时引擎

计时系统是应用的核心，由三层组件协同工作：

```
┌─────────────────────────────────────────────────────┐
│                   TimerEngineBridge                  │
│              (src/components/TimerEngineBridge.tsx)   │
│         挂载 useTimerEngine，渲染 null                 │
├─────────────────────────────────────────────────────┤
│                   useTimerEngine                     │
│               (src/hooks/useTimerEngine.ts)           │
│   协调 TimerEngine ↔ TimerContext ↔ 通知/悬浮窗        │
├──────────────┬──────────────────┬───────────────────┤
│  TimerEngine │  ForegroundService│  FloatingTimer    │
│  (纯JS引擎)   │  (前台服务通知)    │  (原生悬浮窗)      │
└──────────────┴──────────────────┴───────────────────┘
```

#### TimerEngine (纯 JS 引擎, `src/modules/timer/timer-engine.ts`)

**设计思想：** 纯 JavaScript 状态机，零框架依赖，可独立测试。

```
状态转换图:

     start()        pause()
  IDLE ──► RUNNING ──► PAUSED
   ▲         │           │
   │         │ tick()    │ resume()
   │         ▼           ▼
   │      COMPLETED ◄── RUNNING
   │         │
   └─────────┘ abandon()
```

**核心机制：**

1. **漂移补偿** — 不依赖 `setInterval` 的累计次数，而是通过 `Date.now()` 差值计算实际经过的时间：
   ```typescript
   // 每次 tick 重新计算剩余时间
   const elapsed = (Date.now() - startTime) / 1000;
   remaining = Math.max(0, totalDuration - elapsed);
   ```

2. **200ms 刷新率** — `setInterval(fn, 200)` 作为 tick 间隔，兼顾精度和性能

3. **事件系统** — 基于回调的发布/订阅模式：
   - `onTick(({ remaining }) => void)` — 每次 tick 触发
   - `onComplete(() => void)` — 倒计时结束触发
   - 返回取消订阅函数

4. **后台恢复** — `recoverFromBackground()` 方法：
   ```typescript
   recoverFromBackground(): void {
     if (this.state !== TimerState.RUNNING) return;
     const elapsed = (Date.now() - this.startTime) / 1000;
     if (elapsed >= this.totalDuration) {
       // 计时已过期，直接触发完成
       this.abandon();
       this.notifyComplete();
     }
     // 否则继续运行（剩余时间已由 elapsed 自动修正）
   }
   ```

#### useTimerEngine (桥接层, `src/hooks/useTimerEngine.ts`)

负责协调纯 JS 引擎与 React Context、通知系统、原生悬浮窗之间的关系。

**后台通知策略（五层防护）：**

```
第 1 层：前台服务通知 (ForegroundService)
  └── 应用进入后台时启动，每 1 秒更新倒计时
  └── 保持进程优先级，防止被系统杀死

第 2 层：原生悬浮窗 (FloatingTimer)
  └── 在 Android 主线程独立倒计时
  └── 不受 JS 线程冻结影响
  └── 计时结束时直接从原生层发送通知 + 振动

第 3 层：TIME_INTERVAL 备份通知
  └── 计时开始时调度，OS 保证送达
  └── 计时正常结束时取消

第 4 层：WakeLock (PARTIAL_WAKE_LOCK)
  └── 保持 CPU 在息屏状态下运行
  └── 悬浮窗显示期间持续持有

第 5 层：AlarmManager 精确闹钟
  └── 使用 setExactAndAllowWhileIdle
  └── 即使进程被杀死也能触发
  └── 触发时直接发送通知 + 振动
```

**AppState 处理流程：**

```
应用进入后台 + timer 运行中:
  1. 启动 ForegroundService (前台通知)
  2. 检查悬浮窗权限
  3. 有权限 → 启动原生悬浮窗 (含 WakeLock + AlarmManager)

应用回到前台:
  1. 停止 ForegroundService
  2. 隐藏悬浮窗 (释放 WakeLock + 取消 AlarmManager)
  3. TimerEngine.recoverFromBackground() 修正漂移

计时完成 (JS 存活):
  1. 取消 TIME_INTERVAL 备份
  2. 停止 ForegroundService
  3. 隐藏悬浮窗
  4. 显示完成通知 + 振动

计时完成 (原生悬浮窗):
  1. 原生层已发送通知 + 振动
  2. 发送 floatingTimerComplete 事件到 JS
  3. JS 标记 floatingCompletedRef = true
  4. JS engine.onComplete 检测到标记，跳过重复通知
```

#### 确认弹窗系统 (`src/components/confirmation/` + `src/hooks/useConfirm.tsx`)

**使用示例：**

```typescript
import { useConfirm } from '@/hooks/useConfirm';

function MyComponent() {
  const { confirm } = useConfirm();

  const handleDelete = async () => {
    const result = await confirm('delete-task', { name: '我的任务' });
    if (result !== 'confirm') return;
    // 用户确认后执行删除...
  };
}
```

**支持的确认类型（14 种）：**

| 类型 | 标题 | 用途 |
|------|------|------|
| `delete-task` | 删除任务 | 删除单个任务 |
| `batch-delete-tasks` | 批量删除任务 | 批量删除选中任务 |
| `delete-category` | 删除分类 | 删除分类（级联迁移任务） |
| `delete-session` | 删除记录 | 删除单条专注记录 |
| `clear-all-data` | 清空数据 | 清空所有数据 |
| `import-replace` | 覆盖数据 | 导入数据覆盖确认 |
| `abandon-timer` | 放弃计时 | 放弃当前计时 |
| `end-focus-early` | 提前结束专注 | 单任务提前结束（≥30s） |
| `end-focus-too-short` | 专注时间过短 | 单任务提前结束（<30s） |
| `end-queue-focus-early` | 提前结束专注 | 队列任务提前结束（≥30s） |
| `end-queue-focus-too-short` | 专注时间过短 | 队列任务提前结束（<30s） |
| `focus-complete-rest` | 专注完成 | 专注自然完成后提示休息 |
| `rest-complete` | 休息完成 | 休息计时结束 |

**三按钮模式：** 支持 `secondaryLabel` 配置，提供第三个操作按钮。例如「提前结束专注」弹窗提供：
- 「继续专注」(取消) — 继续计时
- 「跳过休息」(次要操作) — 结束并跳过休息
- 「进入休息」(确认) — 结束并进入休息模式

**性能优化：**
- `React.memo` 包裹 `ConfirmDialog` 避免不必要重渲染
- `animationType="none"` 消除 Modal 动画延迟
- `useRef` 持有 Promise resolver，避免 callback 依赖导致的重建

### Android 原生模块

**文件：** `android/app/src/main/java/com/synctodo/app/FloatingWindowModule.kt`

#### 悬浮窗 (Floating Window)

悬浮窗是一个由原生 Android `WindowManager` 管理的覆盖层视图，在应用切换到后台或息屏时显示实时倒计时。

**创建流程 (`createOverlay`)：**

```
1. 获取 WindowManager 服务
2. 构建 LinearLayout 根视图:
   ├── Header Row: 任务名称 + 关闭按钮 (✕)
   ├── Phase Text: "专注中" / "休息中"
   └── Timer Text: MM:SS 等宽字体
3. 设置 WindowManager.LayoutParams:
   - type: TYPE_APPLICATION_OVERLAY (Android 8+)
   - flags: FLAG_NOT_FOCUSABLE | FLAG_WATCH_OUTSIDE_TOUCH
   - 初始位置: 左上角 (8dp, 80dp)
4. 注册触摸监听器: Header Row 可拖拽移动
5. windowManager.addView(overlayView, params)
```

**拖拽机制：**

```
ACTION_DOWN: 记录初始触摸位置和窗口位置
ACTION_MOVE: 计算偏移量，更新窗口位置
  └── 偏移 > 10px 时判定为拖拽（防止误触）
  └── windowManager.updateViewLayout() 实时更新
```

**关闭按钮行为：**
- 停止 Handler 倒计时
- 释放 WakeLock
- 取消 AlarmManager
- 移除浮窗视图
- 发送 `floatingTimerDismissed` 事件到 JS
- JS 收到事件后调用 `timer.abandonTimer()`

#### 原生倒计时

倒计时在 Android 主线程通过 `Handler.postDelayed` 实现：

```kotlin
private val tickRunnable = object : Runnable {
    override fun run() {
        if (isPaused || !isShowing) return
        remainingSeconds--
        if (remainingSeconds <= 0) {
            remainingSeconds = 0
            updateDisplay()
            onTimerComplete()  // 通知 + 振动 + 移除浮窗
            return
        }
        updateDisplay()
        handler.postDelayed(this, 1000)
    }
}
```

**与 JS 倒计时的关系：**
- JS `TimerEngine` 和原生倒计时**独立并行运行**
- 原生倒计时在后台/息屏时更可靠（不受 JS 线程冻结影响）
- 原生倒计时先完成 → 发送 `floatingTimerComplete` 事件，JS 引擎收到后调用 `timer.complete()`
- JS 倒计时先完成 → 调用 `FloatingTimer.hide()` 清除原生浮窗
- 通过 `floatingCompletedRef` 标记防止重复通知

#### WakeLock (CPU 唤醒锁)

```kotlin
private fun acquireWakeLock() {
    val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = pm.newWakeLock(
        PowerManager.PARTIAL_WAKE_LOCK,
        "syncodo:timer-wakelock"
    ).apply {
        setReferenceCounted(false)  // 单次 release 即释放
        acquire()
    }
}
```

- **类型：** `PARTIAL_WAKE_LOCK` — 保持 CPU 运行但允许屏幕关闭
- **生命周期：** `show()` 时获取 → `hideOverlay()` / `onTimerComplete()` / 用户关闭时释放
- **权限：** PARTIAL_WAKE_LOCK 不需要额外声明 Android 权限

#### AlarmManager (精确闹钟备份)

```kotlin
private fun scheduleAlarm(remainingSeconds: Int, taskName: String, phase: String) {
    val triggerTime = System.currentTimeMillis() + remainingSeconds * 1000L
    alarmManager?.setExactAndAllowWhileIdle(
        AlarmManager.RTC_WAKEUP,
        triggerTime,
        alarmIntent
    )
}
```

- **API 选择：** Android 6+ 使用 `setExactAndAllowWhileIdle`，确保在 Doze 模式下也能准时触发
- **BroadcastReceiver：** 动态注册 `com.synctodo.app.TIMER_ALARM` 广播，触发时直接发送通知 + 振动
- **权限：** `SCHEDULE_EXACT_ALARM` 已在 AndroidManifest.xml 声明
- **注册策略：** Android 13+ 使用 `RECEIVER_NOT_EXPORTED` 标志，防止其他应用发送伪造广播

**流程：**

```
show() → scheduleAlarm(180s)
  │
  ├── 正常完成: onTimerComplete() → cancelAlarm()
  │
  ├── 用户关闭: closeBtn → cancelAlarm()
  │
  └── 进程被杀: AlarmManager 仍会触发
       └── BroadcastReceiver.onReceive()
            ├── postNotification()  (原生通知)
            └── vibrate()           (原生振动)
```

#### TypeScript 桥接 (`src/modules/floating/FloatingTimer.ts`)

```typescript
// 方法调用（通过 NativeModules）
FloatingTimer.show(taskName, remaining, phase)  → Promise<void>
FloatingTimer.update(remaining, phase)           → void
FloatingTimer.pause()                            → void
FloatingTimer.resume(remaining)                  → void
FloatingTimer.hide()                             → Promise<void>
FloatingTimer.hasPermission()                    → Promise<boolean>
FloatingTimer.openSettings()                     → Promise<void>

// 事件监听（通过 NativeEventEmitter）
FloatingTimer.onComplete(callback)    → EmitterSubscription
FloatingTimer.onDismissed(callback)   → EmitterSubscription
```

iOS 上所有方法为 no-op，`FloatingTimer` 检测到 `NativeModules.FloatingWindowModule === undefined` 时静默忽略。

### 状态管理

**全局状态：** 仅计时器使用 React Context + useReducer：

```
TimerProvider (src/hooks/useTimer.tsx)
├── timerState:    TimerState (IDLE | RUNNING | PAUSED | COMPLETED)
├── remaining:     number (秒)
├── totalDuration: number (秒)
├── currentTaskId: string | null
├── currentTaskName: string | null
├── currentPhase:  'focus' | 'rest'
├── startTimer(taskId, taskName, duration)
├── startRest(duration)
├── pauseTimer()
├── resumeTimer()
├── abandonTimer()
├── tick(remainingSeconds)
└── complete()
```

**Reducer 关键转换：**

```
TICK(remaining <= 0):
  → remaining = 0
  → timerState = COMPLETED
  (自动转换，无需额外 dispatch)

ABANDON:
  → 完全重置为 initialState

START_REST:
  → 保留 currentTaskId/currentTaskName
  → timerState = RUNNING
  → currentPhase = 'rest'
```

**页面级状态：** 各页面通过 `useTaskServices()` 自行管理数据加载：

```typescript
function useTaskServices(): TaskServices | null {
  // 每个页面调用时创建独立的 DB 连接
  const db = await initDatabase('syncodo.db');
  // 创建 repo → service 实例
  // 组件卸载时 db.close()
}
```

**数据刷新：** 使用 `useFocusEffect`（来自 expo-router）而非 `useEffect`，确保每次页面获得焦点时重新加载数据：

```typescript
useFocusEffect(
  useCallback(() => {
    loadData();
  }, [])
);
```

### 主题系统

**文件：** `src/theme/ThemeContext.tsx` + `src/theme/index.ts`

```
┌──────────────────────────────────────────────┐
│               ThemeProvider                    │
│                                                │
│  mode: 'light' | 'dark' | 'system'            │
│  setMode(mode) → 持久化到 DB + 更新 context     │
│                                                │
│  useTheme() → { mode, setMode, isDark, colors }│
└──────────────────────────────────────────────┘
```

**颜色系统：** 完全遵循 Material Design 3 Token 体系：

```
surface           = #1C1B1F  (页面背景)
surfaceContainer  = #211F26  (卡片背景)
primary           = #D0BCFF  (主色调 浅紫)
onSurface         = #E6E1E5  (主文字色)
onSurfaceVariant  = #CAC4D0  (副文字色)
outlineVariant    = #49454F  (边框色)
error             = #F2B8B5  (错误/危险操作)
```

**NativeWind 集成：** 通过 `tailwind.config.ts` 将 MD3 颜色映射到 Tailwind 类名，如 `bg-surface`、`text-primary`、`border-outline-variant`。

### 统计模块

**文件：** `src/modules/statistics/`

#### StatsQueryService (只读分析查询)

所有统计查询使用原始 SQL（不经过 ORM），连接 `focus_sessions` ↔ `tasks` ↔ `categories` 三表：

```sql
-- 每日统计联表查询
SELECT fs.*, c.id AS category_id, c.name AS category_name, c.color AS category_color
FROM focus_sessions fs
LEFT JOIN tasks t ON fs.task_id = t.id
LEFT JOIN categories c ON t.category_id = c.id
WHERE fs.start_time >= ? AND fs.start_time < ?
ORDER BY fs.start_time DESC;
```

**关键方法：**

| 方法 | 用途 | SQL 特点 |
|------|------|---------|
| `getDailyStats(date)` | 单日统计（含分类分布） | LEFT JOIN 三表，内存聚合 |
| `getDailyTaskBreakdown(date)` | 单日任务分布 | GROUP BY task_id |
| `getWeeklyStats(weekStart)` | 一周统计 | 循环调用 getDailyStats × 7 |
| `getTaskBreakdownInRange(start, end)` | 任意时间范围任务分布 | 按任务聚合 SUM(duration) |
| `getTaskTimeInRange(taskId, start, end)` | 单任务时间占比 | 单次查询返回 task/total 双值 |
| `getFocusHistory(taskId, limit?)` | 任务专注历史 | 按 start_time DESC 排序 |
| `getKeyMetrics(range?)` | 关键指标（含连续打卡） | 聚合 + 按天分组 |

#### 连续打卡算法 (`key-metrics.ts`)

```
calculateStreak(dailyStats):
  1. 收集所有有专注记录的日期到 Set
  2. 获取今天日期（当地时间 YYYY-MM-DD）
  3. 如果今天没有记录 → 从昨天开始检查
  4. 如果今天或昨天有记录 → 向前数连续天数
  5. 如果今天和昨天都没有记录 → streak = 0
```

#### 图表渲染

统计页面在 `app/(tabs)/stats.tsx` 中直接使用 `react-native-svg` 渲染图表：

**饼图 (PieChart)：**
- 使用 SVG `<Circle>` 的 `strokeDasharray` 属性绘制扇形
- 每个扇形的起始角度由前面扇形的累计角度计算
- 中心覆盖一个实心圆形成环形图效果

**柱状图 (BarChart)：**
- 使用 SVG `<Rect>` 绘制柱形
- 高度与最大值成比例
- 底部显示标签文字

**任务详情页饼图：**
- 两片（当前任务 vs 其他任务）
- 中心显示百分比文字
- 下方显示时长对比

### 队列系统

队列系统允许用户按顺序执行多个专注任务，每个任务可自定义专注和休息时长。

#### 数据模型

```sql
CREATE TABLE queue_items (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id),
  focus_duration INTEGER NOT NULL,  -- 秒
  rest_duration INTEGER NOT NULL,   -- 秒
  sort_order INTEGER NOT NULL,
  created_at INTEGER NOT NULL       -- 毫秒时间戳
);
```

#### QueueService (`src/modules/queue/queue.service.ts`)

```
add(dto):
  1. 验证 task_id 对应的任务存在
  2. 自动分配 sort_order = max(sort_order) + 1
  3. 插入记录

listEnriched():
  联表查询:
    queue_items ∪ tasks ∪ categories
  返回 EnrichedQueueItem[] (含 taskName, categoryName, categoryColor)

reorder(ids[]):
  ids 数组顺序即为新的 sort_order
  批量 UPDATE 所有受影响的行
```

#### QueueExecutor (`src/modules/queue/queue-executor.ts`)

纯状态机，管理队列的顺序执行：

```
状态转换:
  idle → focus(task1) → rest → focus(task2) → rest → ... → completed

核心逻辑:
  loadQueue(items):
    初始化队列，重置状态

  start():
    返回第一个任务 { taskId, taskName, focusDuration }

  onFocusComplete():
    if 当前任务需要休息 (restDuration > 0):
      return null  (进入休息)
    else:
      return nextTask  (跳过休息)

  onRestComplete():
    return nextTask  (进入下一个任务)

  skipRest():
    跳过当前休息，直接返回下一个任务

  skipToNext():
    跳过当前任务（含休息），返回下一个任务

  getCurrentRestDuration():
    返回当前任务的休息时长

  progress (getter):
    返回 QueueProgress {
      currentIndex, totalItems,
      currentPhase, currentItem, nextItem
    }
```

**在 `app/queue/execute.tsx` 中的使用流程：**

```
1. 页面加载 → loadQueue(items)
2. 用户点击开始 → executor.start() → timer.startTimer()
3. 专注完成 (timer COMPLETED):
   - 记录 FocusSession
   - executor.onFocusComplete()
   - 有休息 → timer.startRest()
   - 无休息 → 下一个任务 → timer.startTimer()
4. 休息完成 (timer COMPLETED):
   - executor.onRestComplete()
   - 下一个任务 → timer.startTimer()
5. 队列完成 → executor progress.currentPhase = 'completed'
```

### 通知系统

**文件：** `src/modules/notification/`

#### 三层通知架构

```
┌─────────────────────────────────────────────────────┐
│  第 1 层: 前台服务通知 (ForegroundService)             │
│  - 应用在后台时显示                                     │
│  - 每 1 秒更新倒计时显示                                │
│  - 保持进程优先级                                       │
│  - Android 前台服务类型: specialUse                    │
├─────────────────────────────────────────────────────┤
│  第 2 层: TIME_INTERVAL 调度通知                       │
│  - 计时开始时调度                                       │
│  - OS 保证送达（即使 JS 冻结）                           │
│  - 计时正常结束时取消                                    │
├─────────────────────────────────────────────────────┤
│  第 3 层: 原生 AlarmManager + 通知                     │
│  - setExactAndAllowWhileIdle                         │
│  - 进程被杀后仍能触发                                    │
│  - BroadcastReceiver 中直接发送通知                    │
└─────────────────────────────────────────────────────┘
```

#### Android 通知渠道

| 渠道 ID | 名称 | 重要性 | 振动 | 用途 |
|---------|------|--------|------|------|
| `timer-focus` | 专注计时 | MAX (静音) | 无 | 前台服务通知（实时倒计时） |
| `timer-reminder` | 计时提醒 | DEFAULT | 有 | 专注完成通知 |
| `rest-reminder` | 休息提醒 | DEFAULT | 有 | 休息完成通知 |
| `timer-complete` | 计时完成 | HIGH | 有 | 原生悬浮窗完成通知 |

#### ForegroundService 定时更新机制

由于 expo-notifications 不支持原地更新通知内容，采用「取消 + 重新创建」策略：

```typescript
async update(data: TimerNotificationData): Promise<void> {
  const now = Date.now();
  // 节流：距上次更新不足 1 秒则跳过
  if (now - this.lastUpdate < 1000) return;
  this.lastUpdate = now;

  await this.stop();       // 取消旧通知
  await this.start(data);  // 创建新通知
}
```

---

## 数据流

### 创建专注记录（完整流程）

```
用户选择任务
  │
  ▼
handleTaskSelect(task)
  ├── focusSessionService.create({ taskId, startTime, type: 'focus' })
  │   └── FocusSessionRepository.create() → INSERT INTO focus_sessions
  │
  └── timer.startTimer(taskId, taskName, duration)
      └── dispatch({ type: 'START_FOCUS', ... })
          └── timerState = RUNNING

TimerEngineBridge (useTimerEngine)
  ├── engine.start(duration)
  ├── notif.schedule(...)  // TIME_INTERVAL 备份
  └── (AppState='background' 时)
      ├── ForegroundService.start()
      └── FloatingTimer.show()
          ├── acquireWakeLock()
          └── scheduleAlarm()
```

### 专注完成（自然完成）

```
TimerEngine tick → remaining = 0
  │
  ├── dispatch TICK(0) → timerState = COMPLETED
  │
  └── engine.onComplete 回调
      ├── timer.complete()
      ├── 取消 TIME_INTERVAL 备份通知
      ├── ForegroundService.stop()
      └── FloatingTimer.hide()
          ├── releaseWakeLock()
          └── cancelAlarm()

UI (useEffect, COMPLETED 检测)
  ├── phase='focus':
  │   ├── focusSessionService.complete(sessionId)
  │   │   └── 计算 duration = endTime - startTime
  │   │   └── UPDATE focus_sessions SET status='completed', duration=...
  │   └── confirm('focus-complete-rest')
  │       ├── confirm → timer.startRest(duration)
  │       └── cancel → 保持完成状态
  │
  └── phase='rest':
      └── confirm('rest-complete')
```

### 提前结束（≥30 秒）

```
用户点击停止
  │
  ▼
handleStop()
  ├── elapsed = totalDuration - remaining  // 已用时
  ├── elapsed < 30:
  │   ├── confirm('end-focus-too-short')
  │   ├── confirm → focusSessionService.abandon(sessionId)
  │   └── timer.abandonTimer()
  │
  └── elapsed >= 30:
      ├── confirm('end-focus-early')  // 三按钮
      ├── confirm → focusSessionService.complete(sessionId)
      │             + timer.startRest(restDuration)
      ├── secondary → focusSessionService.complete(sessionId)
      │               + timer.abandonTimer()
      └── cancel → 继续计时
```

### 页面数据加载

```
页面挂载
  │
  ▼
useTaskServices()
  ├── initDatabase('syncodo.db')        // 单例缓存
  │   ├── 检查缓存 Map
  │   ├── 打开 expo-sqlite 数据库
  │   └── 按 user_version 应用迁移
  │
  ├── new CategoryRepository(db)
  ├── new TaskRepository(db)
  ├── new QueueRepository(db)
  ├── new FocusSessionRepository(db)
  │
  ├── new CategoryService(categoryRepo)
  ├── new TaskService(taskRepo, categoryRepo)
  ├── new QueueService(queueRepo, taskRepo)
  ├── new FocusSessionService(sessionRepo)
  │
  └── return { categoryService, taskService, queueService, focusSessionService }

useFocusEffect → loadData()
  └── service.listAll() / service.listEnriched()
      └── repo 查询 SQLite → mapRow → Entity[]
          └── setState(data) → 组件渲染

组件卸载
  └── db.close()
```

---

## 开发指南

### 项目命令

```bash
npm start              # 启动 Expo 开发服务器
npm run android        # 在 Android 上运行
npm run ios            # 在 iOS 上运行
npm test               # 运行 Jest 测试 (jest-expo preset)
npm run lint           # ESLint 代码检查
npm run typecheck      # TypeScript 类型检查 (tsc --noEmit)
```

### Android 原生模块开发

```bash
# 仅编译 Kotlin（比完整构建快）
cd android && ./gradlew :app:compileDebugKotlin

# 完整 Debug APK
cd android && ./gradlew assembleDebug
```

修改 `FloatingWindowModule.kt` 后只需运行 Kotlin 编译即可验证语法和类型正确性。

### 关键约定

- **路径别名：** `@/` → `src/`（在 `tsconfig.json` 中配置）
- **ID 生成：** 使用 `generateId()` from `@/utils/id`，优先 `crypto.randomUUID()`
- **时间单位：** 数据库用毫秒时间戳，UI 和业务逻辑用秒（duration）
- **命名字段映射：** 仓储层负责 `snake_case` ↔ `camelCase` 转换，上层只看到 camelCase
- **确认弹窗：** 所有删除/破坏性操作必须使用 `confirm()` 而非 `Alert.alert`
- **数据刷新：** 使用 `useFocusEffect` 而非 `useEffect` 加载数据，确保页面每次获得焦点时刷新
- **空状态：** 使用 `<EmptyState>` 组件，图标作为 `<Ionicons>` 子元素传入
- **表单验证：** 各页面本地验证后调用服务，通过 `TextInput.error` prop 显示错误

### 目录结构

```
syncTodo/
├── app/                          # expo-router 页面
│   ├── _layout.tsx               # 根布局（Provider 嵌套）
│   ├── (tabs)/                   # 底部标签页
│   │   ├── _layout.tsx           # 标签栏配置
│   │   ├── index.tsx             # 专注计时主页
│   │   ├── tasks.tsx             # 任务列表
│   │   ├── stats.tsx             # 统计页面
│   │   └── settings.tsx          # 设置页面
│   ├── task/                     # 任务相关页面
│   ├── category/                 # 分类相关页面
│   ├── queue/                    # 队列相关页面
│   ├── poster/                   # 海报生成
│   ├── data/                     # 数据导入导出
│   ├── settings/                 # 设置子页面
│   └── about.tsx                 # 关于页面
├── src/
│   ├── modules/                  # 业务逻辑模块
│   │   ├── task/                 # 任务 & 分类服务
│   │   ├── timer/                # 计时引擎 & 会话服务
│   │   ├── queue/                # 队列服务 & 执行器
│   │   ├── notification/         # 通知/前台服务/振动
│   │   ├── statistics/           # 统计查询 & 图表数据
│   │   ├── encouragement/        # 鼓励语
│   │   ├── floating/             # 原生悬浮窗 TS 桥接
│   │   └── permission/           # 权限检查
│   ├── hooks/                    # React Hooks
│   │   ├── useTimer.tsx          # 计时器状态 Context
│   │   ├── useTimerEngine.ts     # 计时器→通知桥接
│   │   ├── useConfirm.tsx        # 确认弹窗
│   │   └── useDatabase.tsx       # 数据库 Context
│   ├── components/               # UI 组件
│   │   ├── ui/                   # 基础组件库
│   │   ├── confirmation/         # 确认弹窗
│   │   ├── charts/               # 图表组件
│   │   └── TimerEngineBridge.tsx # 计时引擎桥接组件
│   ├── storage/                  # 数据持久化
│   │   ├── database.ts           # 数据库初始化 & 迁移
│   │   ├── types.ts              # 抽象接口 & 错误类型
│   │   ├── repositories/         # 数据仓储
│   │   ├── migrations/           # 数据库迁移
│   │   └── seed.ts               # 示例数据
│   └── theme/                    # 主题系统
│       ├── index.ts              # MD3 Token 定义
│       └── ThemeContext.tsx       # 主题 Context
├── android/                      # Android 原生代码
│   └── app/src/main/java/com/synctodo/app/
│       ├── FloatingWindowModule.kt  # 悬浮窗原生模块
│       ├── FloatingWindowPackage.kt # RN 包注册
│       ├── MainApplication.kt      # Application
│       └── MainActivity.kt         # Activity
├── global.css                    # NativeWind 全局样式
├── tailwind.config.ts            # Tailwind/MD3 主题配置
├── tsconfig.json                 # TypeScript 配置
└── package.json                  # 依赖管理
```
