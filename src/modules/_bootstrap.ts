/**
 * Bootstrap / Dependency Injection
 *
 * Factory function that assembles all service and repository instances.
 * This is the single point of dependency wiring for the entire app.
 *
 * Currently this is a skeleton — individual service and repository
 * constructors will be filled in as their modules are implemented.
 *
 * See DETAILED_DESIGN.md section 13.4.
 */

import type { IDatabase } from '../hooks/useDatabase';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import type { FocusSession } from '@/storage/repositories/focusSession.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { EncouragementRepository } from '@/storage/repositories/encouragement.repo';
import { TimerEngine } from '@/modules/timer/timer-engine';
import { FocusSessionService } from '@/modules/timer/focus-session.service';
import { CategoryService } from './task/category.service';
import { TaskService } from './task/task.service';
import { NotificationService } from './notification/notification.service';
import { VibrationService } from './notification/vibration.service';
import { EncouragementService } from './encouragement/encouragement.service';
import { StatsQueryService } from './statistics/stats-query.service';
import type { DailyStats, WeeklyStats, KeyMetrics } from './statistics/types';

// ============================================================================
// Service interfaces (forward declarations for Phase 1)
// ============================================================================

export interface ICategoryService {
  create(data: CreateCategoryDTO): Promise<unknown>;
  update(id: string, data: UpdateCategoryDTO): Promise<unknown>;
  delete(id: string): Promise<void>;
  list(): Promise<unknown[]>;
  reorder(ids: string[]): Promise<void>;
}

export interface ITaskService {
  create(data: CreateTaskDTO): Promise<unknown>;
  update(id: string, data: UpdateTaskDTO): Promise<unknown>;
  delete(id: string): Promise<void>;
  getById(id: string): Promise<unknown | null>;
  listByCategory(categoryId: string): Promise<unknown[]>;
  listAll(): Promise<unknown[]>;
  listArchived(): Promise<unknown[]>;
  archive(id: string): Promise<void>;
  unarchive(id: string): Promise<void>;
}

export interface ITimerEngine {
  start(duration: number): void;
  pause(): void;
  resume(): void;
  abandon(): void;
  getRemaining(): number;
  getState(): string;
  onTick(callback: (remaining: number) => void): () => void;
  onComplete(callback: () => void): () => void;
}

export interface IQueueExecutor {
  start(queue: unknown): void;
  skipRest(): void;
  stop(): void;
  getCurrentItem(): unknown | null;
  getProgress(): unknown;
  onItemComplete(callback: (item: unknown, type: string) => void): () => void;
  onQueueComplete(callback: () => void): () => void;
}

export interface IFocusSessionService {
  create(data: unknown): Promise<unknown>;
  complete(id: string, endTime?: number): Promise<unknown>;
  abandon(id: string): Promise<unknown>;
  getById(id: string): Promise<unknown | null>;
  getByTask(taskId: string, range?: unknown): Promise<unknown[]>;
  getByDateRange(start: number, end: number): Promise<unknown[]>;
  update(id: string, data: unknown): Promise<unknown>;
  delete(id: string): Promise<void>;
}

export interface INotificationService {
  schedule(title: string, body: string, delayMs: number): Promise<string>;
  showNow(title: string, body: string): Promise<string>;
  cancel(notificationId: string): Promise<void>;
  cancelAll(): Promise<void>;
  setupChannels(): Promise<void>;
}

export interface IForegroundService {
  start(data: unknown): Promise<string>;
  update(notificationId: string, data: unknown): Promise<void>;
  stop(notificationId: string): Promise<void>;
}

export interface IVibrationService {
  vibrate(pattern: 'short' | 'long' | 'double'): Promise<void>;
}

export interface IEncouragementService {
  getRandom(): Promise<unknown>;
  add(text: string): Promise<unknown>;
  update(id: string, text: string): Promise<void>;
  delete(id: string): Promise<void>;
  listAll(): Promise<unknown[]>;
}

export interface IStatsQueryService {
  getDailyStats(date: string): Promise<DailyStats>;
  getWeeklyStats(weekStart: string): Promise<WeeklyStats>;
  getKeyMetrics(range?: { start: number; end: number }): Promise<KeyMetrics>;
  getFocusHistory(taskId: string, limit?: number): Promise<FocusSession[]>;
}

export interface IExportService {
  exportToJSON(
    range: string,
    customStart?: Date,
    customEnd?: Date,
  ): Promise<string>;
  exportToCSV(
    range: string,
    customStart?: Date,
    customEnd?: Date,
  ): Promise<string>;
  shareFile(filePath: string): Promise<void>;
}

export interface IImportService {
  parseFile(fileUri: string): Promise<unknown>;
  detectConflicts(data: unknown): Promise<unknown>;
  merge(data: unknown): Promise<void>;
  replace(data: unknown): Promise<void>;
}

export interface IFileService {
  writeTemp(filename: string, content: string): Promise<string>;
  readFile(fileUri: string): Promise<string>;
  deleteTemp(fileUri: string): Promise<void>;
}

// ============================================================================
// DTO types
// ============================================================================

export interface CreateCategoryDTO {
  name: string;
  color?: string;
  icon?: string;
}

export interface UpdateCategoryDTO {
  name?: string;
  color?: string;
  icon?: string;
}

export interface CreateTaskDTO {
  categoryId: string;
  name: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

export interface UpdateTaskDTO {
  name?: string;
  categoryId?: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

// ============================================================================
// TimeRange type
// ============================================================================

export interface TimeRange {
  start: number;
  end: number;
}

// ============================================================================
// Service factory result
// ============================================================================

export interface AllServices {
  categoryService: ICategoryService;
  taskService: ITaskService;
  timerEngine: ITimerEngine;
  queueExecutor: IQueueExecutor;
  focusSessionService: IFocusSessionService;
  notificationService: INotificationService;
  vibrationService: IVibrationService;
  foregroundService: IForegroundService;
  encouragementService: IEncouragementService;
  statsQueryService: IStatsQueryService;
  exportService: IExportService;
  importService: IImportService;
  fileService: IFileService;
}

// ============================================================================
// Factory function (skeleton — filled as modules are implemented)
// ============================================================================

/**
 * Create all service instances with their dependencies wired up.
 *
 * Usage:
 *   const db = await initDatabase();
 *   const services = createServices(db);
 *   <DatabaseProvider db={db}>
 *     <ServiceContext.Provider value={services}>
 *       {children}
 *     </ServiceContext.Provider>
 *   </DatabaseProvider>
 */
export function createServices(db: IDatabase): AllServices {
  // --------------------------------------------------------------------------
  // Repositories
  // --------------------------------------------------------------------------
  const categoryRepo = new CategoryRepository(db);
  const taskRepo = new TaskRepository(db);
  const focusSessionRepo = new FocusSessionRepository(db);
  const encouragementRepo = new EncouragementRepository(db);

  // --------------------------------------------------------------------------
  // Engines (pure logic, no dependencies)
  // --------------------------------------------------------------------------
  const timerEngine = new TimerEngine();

  // --------------------------------------------------------------------------
  // Services
  // --------------------------------------------------------------------------
  const categoryService = new CategoryService(categoryRepo, taskRepo);
  const taskService = new TaskService(taskRepo, categoryRepo);
  const focusSessionService = new FocusSessionService(focusSessionRepo);
  const notificationService = new NotificationService();
  const vibrationService = new VibrationService();
  const encouragementService = new EncouragementService(encouragementRepo);
  const statsQueryService = new StatsQueryService(db);

  const placeholderService = {
    create: async () => {
      throw new Error('Not implemented');
    },
    update: async () => {
      throw new Error('Not implemented');
    },
    delete: async () => {
      throw new Error('Not implemented');
    },
    list: async () => {
      throw new Error('Not implemented');
    },
    getById: async () => {
      throw new Error('Not implemented');
    },
    reorder: async () => {
      throw new Error('Not implemented');
    },
    listByCategory: async () => {
      throw new Error('Not implemented');
    },
    listAll: async () => {
      throw new Error('Not implemented');
    },
    listArchived: async () => {
      throw new Error('Not implemented');
    },
    archive: async () => {
      throw new Error('Not implemented');
    },
    unarchive: async () => {
      throw new Error('Not implemented');
    },
    start: () => {
      throw new Error('Not implemented');
    },
    pause: () => {
      throw new Error('Not implemented');
    },
    resume: () => {
      throw new Error('Not implemented');
    },
    abandon: () => {
      throw new Error('Not implemented');
    },
    getRemaining: () => 0,
    getState: () => 'idle',
    onTick: () => () => {},
    onComplete: () => () => {},
    skipRest: () => {
      throw new Error('Not implemented');
    },
    stop: () => {
      throw new Error('Not implemented');
    },
    getCurrentItem: () => null,
    getProgress: () => ({ currentIndex: 0, totalItems: 0, currentPhase: 'idle' }),
    onItemComplete: () => () => {},
    onQueueComplete: () => () => {},
    complete: async () => {
      throw new Error('Not implemented');
    },
    getByTask: async () => {
      throw new Error('Not implemented');
    },
    getByDateRange: async () => {
      throw new Error('Not implemented');
    },
    schedule: async () => {
      throw new Error('Not implemented');
    },
    showNow: async () => {
      throw new Error('Not implemented');
    },
    cancel: async () => {
      throw new Error('Not implemented');
    },
    cancelAll: async () => {
      throw new Error('Not implemented');
    },
    setupChannels: async () => {
      throw new Error('Not implemented');
    },
    vibrate: async () => {
      throw new Error('Not implemented');
    },
    getRandom: async () => {
      throw new Error('Not implemented');
    },
    add: async () => {
      throw new Error('Not implemented');
    },
    getDailyStats: async () => {
      throw new Error('Not implemented');
    },
    getWeeklyStats: async () => {
      throw new Error('Not implemented');
    },
    getMonthlyStats: async () => {
      throw new Error('Not implemented');
    },
    getYearlyStats: async () => {
      throw new Error('Not implemented');
    },
    getHeatmapData: async () => {
      throw new Error('Not implemented');
    },
    getKeyMetrics: async () => {
      throw new Error('Not implemented');
    },
    getFocusHistory: async () => {
      throw new Error('Not implemented');
    },
    exportToJSON: async () => {
      throw new Error('Not implemented');
    },
    exportToCSV: async () => {
      throw new Error('Not implemented');
    },
    shareFile: async () => {
      throw new Error('Not implemented');
    },
    parseFile: async () => {
      throw new Error('Not implemented');
    },
    detectConflicts: async () => {
      throw new Error('Not implemented');
    },
    merge: async () => {
      throw new Error('Not implemented');
    },
    replace: async () => {
      throw new Error('Not implemented');
    },
    writeTemp: async () => {
      throw new Error('Not implemented');
    },
    readFile: async () => {
      throw new Error('Not implemented');
    },
    deleteTemp: async () => {
      throw new Error('Not implemented');
    },
  };

  // All services are wired to the same placeholder for now.
  // Each will be replaced with its real implementation as modules are built.
  return {
    categoryService: categoryService as unknown as ICategoryService,
    taskService: taskService as unknown as ITaskService,
    timerEngine: timerEngine as unknown as ITimerEngine,
    queueExecutor: placeholderService as unknown as IQueueExecutor,
    focusSessionService: focusSessionService as unknown as IFocusSessionService,
    notificationService: notificationService as unknown as INotificationService,
    vibrationService: vibrationService as unknown as IVibrationService,
    foregroundService: placeholderService as unknown as IForegroundService,
    encouragementService: encouragementService as unknown as IEncouragementService,
    statsQueryService: statsQueryService as unknown as IStatsQueryService,
    exportService: placeholderService as unknown as IExportService,
    importService: placeholderService as unknown as IImportService,
    fileService: placeholderService as unknown as IFileService,
  };
}
