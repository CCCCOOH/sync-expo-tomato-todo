/**
 * Task module hooks for UI pages.
 *
 * Provides a convenient way for pages to obtain service instances
 * backed by the application database. Each hook initialises the
 * database and repositories on first use and tears them down when
 * the component unmounts.
 *
 * This file will be refactored once the DatabaseProvider is wired
 * into the root layout (Phase 1 bootstrapping).
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import { initDatabase } from '@/storage/database';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { QueueRepository } from '@/storage/repositories/queue.repo';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import { CategoryService } from './category.service';
import { TaskService } from './task.service';
import { QueueService } from '@/modules/queue/queue.service';
import { FocusSessionService } from '@/modules/timer/focus-session.service';

// ============================================================================
// Result types
// ============================================================================

export interface TaskServicesResult {
  services: TaskServices | null;
  error: Error | null;
}

// ============================================================================
// useTaskServices
// ============================================================================

export interface TaskServices {
  categoryService: CategoryService;
  taskService: TaskService;
  queueService: QueueService;
  focusSessionService: FocusSessionService;
}

/**
 * Initialise the database, repositories, and services for task module pages.
 *
 * Uses a module-level singleton (see database.ts) so that concurrent calls
 * from multiple tabs / screens share one connection. The database is never
 * closed per-component — it lives for the app lifetime.
 *
 * Returns null while initialisation is in progress.
 */
export function useTaskServices(): TaskServices | null {
  const [services, setServices] = useState<TaskServices | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const db = await initDatabase('syncodo.db');
        if (cancelled) return;

        const categoryRepo = new CategoryRepository(db);
        const taskRepo = new TaskRepository(db);
        const queueRepo = new QueueRepository(db);
        const focusSessionRepo = new FocusSessionRepository(db);
        const categoryService = new CategoryService(categoryRepo, taskRepo);
        const taskService = new TaskService(taskRepo, categoryRepo);
        const queueService = new QueueService(queueRepo, taskRepo, categoryRepo);
        const focusSessionService = new FocusSessionService(focusSessionRepo);

        if (!cancelled) {
          setServices({ categoryService, taskService, queueService, focusSessionService });
        }
      } catch (e) {
        if (!cancelled) {
          const err = e instanceof Error ? e : new Error(String(e));
          console.error('Failed to initialise database:', err);
          setError(err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return services;
}

/**
 * Convenience hook that returns only the CategoryService.
 */
export function useCategoryService(): CategoryService | null {
  const services = useTaskServices();
  return services?.categoryService ?? null;
}

/**
 * Convenience hook that returns only the TaskService.
 */
export function useTaskService(): TaskService | null {
  const services = useTaskServices();
  return services?.taskService ?? null;
}

/**
 * Memoised version of useTaskServices that does not reinitialise on re-renders.
 */
export function useTaskServicesStable(): TaskServices | null {
  const [services, setServices] = useState<TaskServices | null>(null);
  const initialisedRef = useRef(false);

  const init = useCallback(async () => {
    if (initialisedRef.current) return;
    initialisedRef.current = true;

    const db = await initDatabase('syncodo.db');
    const categoryRepo = new CategoryRepository(db);
    const taskRepo = new TaskRepository(db);
    const queueRepo = new QueueRepository(db);
    const focusSessionRepo = new FocusSessionRepository(db);
    const categoryService = new CategoryService(categoryRepo, taskRepo);
    const taskService = new TaskService(taskRepo, categoryRepo);
    const queueService = new QueueService(queueRepo, taskRepo, categoryRepo);
    const focusSessionService = new FocusSessionService(focusSessionRepo);

    setServices({ categoryService, taskService, queueService, focusSessionService });
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  return services;
}
