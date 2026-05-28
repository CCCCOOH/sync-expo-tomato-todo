# Queue Module Design

**Date:** 2026-05-28
**Status:** Approved

## Overview

Add a queue execution module that allows users to plan an ordered sequence of focus sessions — each with a task, custom focus duration, and custom rest duration. The queue executes sequentially with post-focus notifications, skip capability, and drag-to-reorder management.

## Data Model

### queue_items table

```sql
CREATE TABLE queue_items (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  focus_duration INTEGER NOT NULL,  -- seconds
  rest_duration INTEGER NOT NULL,   -- seconds
  sort_order INTEGER NOT NULL,
  created_at INTEGER NOT NULL,      -- epoch ms
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);
```

### TypeScript entity

```ts
interface QueueItem {
  id: string;
  taskId: string;
  focusDuration: number;  // seconds
  restDuration: number;   // seconds
  sortOrder: number;
  createdAt: number;      // epoch ms
}
```

## Architecture

Follows existing Repository → Service → Hook → Page pattern:

```
src/modules/queue/
├── types.ts              # QueueItem entity, CreateQueueItemDTO, UpdateQueueItemDTO
├── queue.service.ts      # CRUD, reorder(beforeId, itemId), getOrderedList()
src/storage/
├── repositories/queue.repo.ts    # SQLite CRUD, getMaxSortOrder(), bulkUpdateOrder()
├── migrations/v2_queue.ts        # CREATE TABLE queue_items

app/queue/
├── manage.tsx            # Queue list with drag-to-reorder, add/delete items
├── edit.tsx              # Edit single item (pick task, set durations)
```

## Queue Execution Flow

```
[User builds queue in manage.tsx] → [Timer page: pick "队列专注" from BottomSheet]
→ [Execute Item 1 focus] → [Notification: rest or skip?]
→ [Rest countdown or skip] → [Execute Item 2 focus] → ... → [Queue complete]
```

### Key behaviors:

1. **Starting**: BottomSheet on timer page presents "单任务专注" or "队列专注". Selecting queue starts from the first item.
2. **During focus**: Show current task + time, next item preview, and "下一个" button.
3. **Post-focus notification**: System notification asks "进入休息时间?" with rest/skip choices.
4. **Skip**: "下一个" button shows themed confirmation dialog, then advances to next queue item.
5. **Queue completion**: All items done → show completion message.

## Timer Page Changes

- Replace task picker plain list with BottomSheet containing:
  - Queue timeline display (if queue has items)
  - Single task list for ad-hoc focus
- During focus with active queue:
  - Next item preview: "接下来：XXX（25分专注 + 5分休息）"
  - "下一个" skip button with confirmation

## Drag-to-Reorder

Use `react-native-draggable-flatlist` in queue manage page. On reorder, update `sort_order` values via `queueService.reorder(orderedIds)`.

## Confirmation Dialogs

All confirmations (skip, abandon, delete queue item) must use the themed `useConfirm()` hook, never `Alert.alert()`.

## Migration

New migration v2 adds the `queue_items` table. The `user_version` pragma advances from 1 to 2.

## Dependencies

- `react-native-draggable-flatlist` — new dependency for drag-to-reorder
- `react-native-gesture-handler` — already in project (expo SDK dependency)
- `react-native-reanimated` — already in project (expo SDK dependency)
