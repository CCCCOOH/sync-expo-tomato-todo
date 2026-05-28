# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

SyncTodo is an Expo (React Native) focus-timer app with task management, built with expo-router, NativeWind (Tailwind), and expo-sqlite. It uses Material Design 3 with a dark-only theme.

## Commands

```bash
npm start              # Expo dev server
npm run android        # Android
npm run ios            # iOS
npm test               # Jest (jest-expo preset)
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
```

### Android native build

```bash
cd android && ./gradlew assembleDebug       # Full debug APK
cd android && ./gradlew :app:compileDebugKotlin  # Kotlin compilation only (faster)
```

`android/local.properties` must contain `sdk.dir=/path/to/Android/sdk`.

## Architecture

### Routing (expo-router, file-based)

- `app/_layout.tsx` — Root layout: `GestureHandlerRootView` → `ThemeProvider` → `TimerProvider` → `TimerEngineBridge` → `ConfirmProvider` → Stack navigator. Also registers `Notifications.setNotificationHandler` and requests notification permissions.
- `app/(tabs)/_layout.tsx` — Bottom tab navigator: 专注 (index), 任务 (tasks), 统计 (stats), 设置 (settings)
- Stack screens (pushed from tabs): `category/manage`, `category/edit/[id]` / `new`, `task/[id]`, `task/edit/[id]` / `new`, `poster/*`, `data/*`, `settings/*`, `queue/*`, `about`

### Storage layer (Repository pattern over expo-sqlite)

- `src/storage/database.ts` — `initDatabase(name)` opens a DB, runs migrations (versioned via `PRAGMA user_version`), exposes `IDatabase` / `ITransaction` abstractions. Uses manual `BEGIN/COMMIT/ROLLBACK` for transactions.
- `src/storage/types.ts` — `IDatabase`, `ITransaction`, error classes (`DatabaseError`, `ValidationError`, `NotFoundError`, `ConflictError`)
- `src/storage/repositories/*.repo.ts` — One repo per table: `categories`, `tasks`, `focus_sessions`, `queue_items`, `settings`, `encouragements`. Each repo maps snake_case DB rows → camelCase entity objects.
- `src/storage/migrations/` — Schema migrations keyed by version number (`v1_initial.ts`, `v2_queue.ts`)

### Service layer (business logic)

- `src/modules/task/task.service.ts` — CRUD + archive/unarchive. Validates category existence and **duplicate task names** (case-insensitive) on create/update. Throws `ValidationError`.
- `src/modules/task/category.service.ts` — CRUD + delete-with-task-migration (moves orphaned tasks to "未分类")
- `src/modules/timer/timer-engine.ts` — Pure JS countdown engine (no framework deps): state machine (IDLE→RUNNING→PAUSED/COMPLETED), drift-free via `Date.now()` diffs, 200ms tick interval, event-based `onTick`/`onComplete`, background recovery
- `src/modules/timer/focus-session.service.ts` — Session lifecycle: create, complete (auto-calculates duration), abandon, recover interrupted sessions
- `src/modules/queue/queue.service.ts` — Queue CRUD: add (validates task exists), list ordered by `sort_order`, listEnriched (joins task/category names), reorder (bulkUpdateOrder)
- `src/modules/queue/queue-executor.ts` — Pure state machine traverses queue items: focus → (rest) → next task. Emits events for UI updates. No React dependencies.
- `src/modules/notification/notification.service.ts` — Local notification scheduling (TIME_INTERVAL trigger), immediate display (trigger: null), cancellation, Android channel setup (timer-focus: silent MAX, timer-reminder: DEFAULT with vibration, rest-reminder: DEFAULT with vibration)
- `src/modules/notification/foreground.service.ts` — Single persistent foreground notification with real-time countdown. Updates by dismiss+recreate (expo-notifications doesn't support in-place update). Throttled to 1s.
- `src/modules/statistics/`, `src/modules/encouragement/` — Stats queries, encouragement phrases

### Native Android modules

- `android/app/src/main/java/com/synctodo/app/FloatingWindowModule.kt` — Native floating window overlay. Runs its own countdown on Android main thread via `Handler.postDelayed`, independent of JS thread. Solves vivo/Chinese ROM background-kill problem. Shows task name, phase (专注中/休息中), monospace countdown, close button. Emits `floatingTimerComplete` and `floatingTimerDismissed` events to JS.
- `android/app/src/main/java/com/synctodo/app/FloatingWindowPackage.kt` — RN package registration
- `android/app/src/main/java/com/synctodo/app/MainApplication.kt` — Registers `FloatingWindowPackage()` in `getPackages()`
- `src/modules/floating/FloatingTimer.ts` — TypeScript bridge: wraps `NativeModules.FloatingWindowModule` + `NativeEventEmitter`. No-op on iOS. Exposes `show`, `update`, `pause`, `resume`, `hide`, `hasPermission`, `openSettings`, `onComplete`, `onDismissed`.

### State management

- **Timer state**: The only global state — `TimerProvider` (React Context + `useReducer`) in `src/hooks/useTimer.tsx`. Exposes `useTimer()` hook.
- **TimerEngineBridge** (`src/components/TimerEngineBridge.tsx`): Renders nothing; mounts `useTimerEngine` to bridge the pure-JS engine to React context and notification/floating-window lifecycle.
- **Confirmation dialogs**: `ConfirmProvider` + `useConfirm()` — global modal-based confirm dialog. Confirm types: `delete-task`, `batch-delete-tasks`, `delete-category`, `delete-session`, `clear-all-data`, `import-replace`, `abandon-timer`.
- **Page-local state**: Each screen manages its own data via `useTaskServices()` and local `useState`

### Hook: useTaskServices (how pages get data access)

`src/modules/task/hooks.ts` — `useTaskServices()` opens `syncodo.db`, runs migrations, creates repos + services (including `QueueService`), and returns `TaskServices | null`. Each page calls this hook independently (no global DB provider — each page opens its own connection). Returns `null` while initialising; pages show `<Loading />` until ready. DB is closed on component unmount.

### useTimerEngine (timer ↔ notification bridge)

`src/hooks/useTimerEngine.ts` orchestrates the timer lifecycle across three systems:
1. **TimerEngine** — pure JS countdown (ticks, completion)
2. **ForegroundService** — persistent notification when app is in background
3. **FloatingTimer** — native floating window for reliable background/lock-screen display on Chinese ROMs

Key behaviors:
- On background + RUNNING: starts foreground notification + native floating window (checks `SYSTEM_ALERT_WINDOW` permission first)
- On foreground: hides floating window, recovers JS timer from background drift
- On timer complete (JS): dismisses all notifications, shows completion notification + vibration
- On native floating complete (native→JS event): completes JS timer via `timer.complete()`
- On native floating dismissed: abandons JS timer via `timer.abandonTimer()`
- Schedules a TIME_INTERVAL backup notification at timer start — OS delivers this even if JS is frozen

### Queue system

- `queue_items` table (v2_queue migration): `id`, `task_id` (FK→tasks), `focus_duration`, `rest_duration`, `sort_order`, `created_at`
- `QueueService` — add, remove, list (enriched with task/category names), reorder, clear
- `QueueExecutor` — state machine that steps through queue items: start focus → focus complete → start rest (if duration>0) → rest complete → next item → queue complete
- Queue preview on focus page (`app/(tabs)/index.tsx`): shows up to 3 items with category color dots, "执行队列" button
- `app/queue/manage.tsx` — timeline-style list with reorder (up/down), delete, clear-all
- `app/queue/edit.tsx` — add-item form: task selector + custom durations
- `app/queue/execute.tsx` — execution UI: current/next item display, skip-rest, skip-next, stop

### Component library

`src/components/ui/` — Button, TextInput, Card, Modal, BottomSheet, EmptyState, Loading, Toast, ColorPicker, IconPicker. All re-exported via barrel file at `index.ts`. Import as: `import { Button, Card } from '@/components/ui'`.

`src/components/charts/` — SVG-based PieChart, BarChart (via `react-native-svg`). Used on the Stats tab.

### Theme and styling

- NativeWind (TailwindCSS for RN) with a custom MD3 dark theme defined in `tailwind.config.ts`
- Key color tokens: `surface` = `#1C1B1F`, `primary` = `#D0BCFF`, `on-surface` = `#E6E1E5`, `outline-variant` = `#49454F`
- Programmatic theme tokens in `src/theme/index.ts` (MD3 light + dark palettes, typography scale, elevation shadows)
- All pages use `className="flex-1 bg-surface"` — content background must always be the dark surface color

## Key patterns

- **Path alias**: `@/` → `src/` (configured in `tsconfig.json`)
- **IDs**: UUID v4 via `generateId()` in `src/utils/id.ts` — uses `crypto.randomUUID()` when available, falls back to `Math.random()` polyfill
- **Time**: Epoch milliseconds in DB, seconds for durations displayed in UI
- **DB ↔ JS mapping**: Repositories handle `snake_case` ↔ `camelCase` conversion. Service and UI layers only see camelCase entities.
- **Repositories return `null`** for not-found lookups (idempotent). **Services throw** on validation errors (e.g., duplicate name, non-existent category).
- **Form validation**: Each page validates locally before calling services, shows inline error messages via `TextInput.error` prop
- **Navigation**: `router.push()` for new screens, `router.back()` after saves/deletes
- **Data reload**: Pages use `useFocusEffect` (from expo-router) to reload data when the screen gains focus — not just on mount. This prevents stale data after navigation (e.g., clearing queue on manage page then returning to focus page).
- **Delete confirmations**: Use `confirm()` from `useConfirm()` for destructive actions. Never use `Alert.alert` for confirmations — only for error messages.
- **Swipe gestures**: `GestureHandlerRootView` wraps the root layout. Use `Swipeable` from `react-native-gesture-handler` for swipe-to-reveal actions.
- **Empty states**: Use `<EmptyState>` component, not inline Text. Icons are passed as `<Ionicons>` children, not string props.
- **Asking questions**: When needing clarification, confirmation, or a decision from the user, ALWAYS use the `AskUserQuestion` tool. NEVER ask questions in plain text — not even simple yes/no confirmations like "可以开始吗？" or "要我做X吗？". Any question to the user MUST go through AskUserQuestion.
