# 专注计时模块任务列表

## Phase 1

### 类型定义

- [ ] 1.1 实现 `src/modules/timer/types.ts`（TimerState 枚举, FocusSession, Queue, QueueItem, QueueProgress, CreateSessionDTO, UpdateSessionDTO 接口）

### TimerEngine 计时引擎

- [ ] 1.2 实现 TimerEngine 状态机（IDLE → RUNNING → PAUSED / COMPLETED，abandon 从任意非 IDLE 状态回到 IDLE）
- [ ] 1.3 实现高精度倒计时（基于 Date.now() 差值计算 remaining，200ms setInterval 刷新率，消除漂移）
- [ ] 1.4 实现 `start(duration)`（记录 startTime/endTime，启动 setInterval，触发 onTick 回调）
- [ ] 1.5 实现 `pause()`（清除定时器，保存当前 remaining）
- [ ] 1.6 实现 `resume()`（用 remaining 重新调用 start）
- [ ] 1.7 实现 `abandon()`（清除定时器，状态回 IDLE）
- [ ] 1.8 实现 `getRemaining()` / `getState()` 查询方法
- [ ] 1.9 实现 `onTick(callback)` / `onComplete(callback)` 事件订阅（返回取消订阅函数）
- [ ] 1.10 实现 `recoverFromBackground()`（应用从后台恢复时根据 elapsed 恢复或完成计时）

### FocusSession 服务

- [ ] 1.11 实现 `src/modules/timer/focus-session.service.ts`（create: 创建专注记录，complete: 标记完成并记录 endTime，abandon: 标记放弃，getById, getByTask, getByDateRange, update, delete）
- [ ] 1.12 实现应用启动时的 session 恢复逻辑（检测 status !== 'completed' 的 session，标记为 'interrupted'，提示用户）

### 测试

- [ ] 1.13 编写 TimerEngine 单元测试（jest.useFakeTimers() 模拟时间推进，验证 tick 回调频率、remaining 递减、complete 触发、状态转换合法性）
- [ ] 1.14 编写 TimerEngine 边界测试（pause→resume 后 remaining 正确，abandon 后状态回 IDLE，recoverFromBackground 各分支）
- [ ] 1.15 编写 FocusSessionService 单元测试（内存 SQLite，验证 CRUD）

---

## Phase 2

### QueueExecutor 队列执行器

- [ ] 2.1 实现 QueueExecutor 核心流程（start: 加载队列从第一个 item 开始执行 focus 阶段）
- [ ] 2.2 实现 `executeCurrentItem()`（根据 currentPhase 启动 focus/rest 计时）
- [ ] 2.3 实现 focus 完成回调（emit ItemComplete → 如有 restDuration > 0 等待用户确认 → enterRest() 或 skipRest()）
- [ ] 2.4 实现 rest 完成回调（emit ItemComplete → vibration.double → notification → moveToNext()）
- [ ] 2.5 实现 `skipRest()`（跳过休息直接 moveToNext）
- [ ] 2.6 实现 `moveToNext()`（index+1 < length → 下一项；isLoop → index=0 重新开始；否则 stop → emit QueueComplete）
- [ ] 2.7 实现 `stop()`（停止计时，重置状态）
- [ ] 2.8 实现 `getCurrentItem()` / `getProgress()` 查询方法
- [ ] 2.9 实现 `onItemComplete(callback)` / `onQueueComplete(callback)` 事件订阅

### UI 页面 - 队列

- [ ] 2.10 实现 `app/queue/manage.tsx`（队列管理列表页：展示所有队列，创建/删除队列，点击进入编辑）
- [ ] 2.11 实现 `app/queue/edit.tsx`（编辑队列页：命名队列、从任务列表添加队列项、每个队列项独立设置 focusDuration/restDuration、拖拽排序、循环开关）
- [ ] 2.12 实现 `app/queue/execute.tsx`（队列执行页：显示当前任务名、倒计时环形进度条、当前阶段 focus/rest、队列进度 N/M、暂停/继续/放弃按钮、休息确认弹窗、跳过休息按钮）

### 测试

- [ ] 2.13 编写 QueueExecutor 单元测试（Mock TimerEngine + Notification + Vibration + Encouragement，验证顺序执行、循环、skipRest、stop 各路径）
