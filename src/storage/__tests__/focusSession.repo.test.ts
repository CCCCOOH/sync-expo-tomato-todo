/**
 * Tests for FocusSessionRepository.
 */

import { createTestDatabase } from '../test-helpers';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('FocusSessionRepository', () => {
  let db: IDatabase;
  let repo: FocusSessionRepository;
  let taskRepo: TaskRepository;
  let taskId: string;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new FocusSessionRepository(db);
    taskRepo = new TaskRepository(db);
    const catRepo = new CategoryRepository(db);

    const cat = await catRepo.create({
      id: generateId(),
      name: 'Test Category',
      createdAt: Date.now(),
    });

    const task = await taskRepo.create({
      id: generateId(),
      categoryId: cat.id,
      name: 'Test Task',
      createdAt: Date.now(),
    });
    taskId = task.id;
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- create ------------------------------------------------------------

  describe('create', () => {
    it('should create a completed focus session', async () => {
      const now = Date.now();
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: now - 1500000,
        endTime: now,
        duration: 1500,
        type: 'focus',
        status: 'completed',
        createdAt: now,
      });

      expect(session.id).toBeTruthy();
      expect(session.taskId).toBe(taskId);
      expect(session.duration).toBe(1500);
      expect(session.type).toBe('focus');
      expect(session.status).toBe('completed');
      expect(session.endTime).toBe(now);
    });

    it('should create an in-progress session (null endTime)', async () => {
      const now = Date.now();
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: now,
        endTime: null,
        duration: 0,
        type: 'focus',
        status: 'completed',
        createdAt: now,
      });

      expect(session.endTime).toBeNull();
    });

    it('should create a rest session', async () => {
      const now = Date.now();
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: now,
        duration: 300,
        type: 'rest',
        status: 'completed',
        createdAt: now,
      });

      expect(session.type).toBe('rest');
    });

    it('should support all status values', async () => {
      const now = Date.now();
      for (const status of ['completed', 'abandoned', 'interrupted'] as const) {
        const session = await repo.create({
          id: generateId(),
          taskId,
          startTime: now,
          duration: 600,
          type: 'focus',
          status,
          createdAt: now,
        });
        expect(session.status).toBe(status);
      }
    });
  });

  // ---- findById ----------------------------------------------------------

  describe('findById', () => {
    it('should return the session when found', async () => {
      const created = await repo.create({
        id: generateId(),
        taskId,
        startTime: Date.now(),
        duration: 900,
        type: 'focus',
        status: 'completed',
        createdAt: Date.now(),
      });

      const found = await repo.findById(created.id);
      expect(found).not.toBeNull();
      expect(found!.duration).toBe(900);
    });

    it('should return null when not found', async () => {
      const found = await repo.findById('nonexistent');
      expect(found).toBeNull();
    });
  });

  // ---- findByTask --------------------------------------------------------

  describe('findByTask', () => {
    it('should return sessions for a task ordered by start_time DESC', async () => {
      const now = Date.now();
      const s1 = await repo.create({
        id: generateId(),
        taskId,
        startTime: now - 2000000,
        duration: 600,
        type: 'focus',
        status: 'completed',
        createdAt: now,
      });
      const s2 = await repo.create({
        id: generateId(),
        taskId,
        startTime: now - 1000000,
        duration: 1200,
        type: 'focus',
        status: 'completed',
        createdAt: now,
      });

      const sessions = await repo.findByTask(taskId);
      expect(sessions).toHaveLength(2);
      // Most recent first
      expect(sessions[0].id).toBe(s2.id);
      expect(sessions[1].id).toBe(s1.id);
    });

    it('should return empty array when task has no sessions', async () => {
      const sessions = await repo.findByTask(taskId);
      expect(sessions).toEqual([]);
    });
  });

  // ---- findByDateRange ---------------------------------------------------

  describe('findByDateRange', () => {
    it('should return sessions within the date range', async () => {
      const base = new Date('2026-01-15T12:00:00Z').getTime();

      await repo.create({
        id: generateId(),
        taskId,
        startTime: base - 100000,
        duration: 600,
        type: 'focus',
        status: 'completed',
        createdAt: base,
      });
      await repo.create({
        id: generateId(),
        taskId,
        startTime: base + 3600000,
        duration: 900,
        type: 'focus',
        status: 'completed',
        createdAt: base,
      });
      await repo.create({
        id: generateId(),
        taskId,
        startTime: base + 7200000,
        duration: 1200,
        type: 'focus',
        status: 'completed',
        createdAt: base,
      });

      // Range that only includes the middle session
      const sessions = await repo.findByDateRange(
        base + 1800000,
        base + 5400000,
      );
      expect(sessions).toHaveLength(1);
      expect(sessions[0].duration).toBe(900);
    });

    it('should return empty array when no sessions in range', async () => {
      const sessions = await repo.findByDateRange(0, 1000);
      expect(sessions).toEqual([]);
    });
  });

  // ---- listAll -----------------------------------------------------------

  describe('listAll', () => {
    it('should return all sessions ordered by start_time DESC', async () => {
      const now = Date.now();
      await repo.create({
        id: generateId(),
        taskId,
        startTime: now - 3000000,
        duration: 600,
        type: 'focus',
        status: 'completed',
        createdAt: now,
      });
      await repo.create({
        id: generateId(),
        taskId,
        startTime: now,
        duration: 300,
        type: 'rest',
        status: 'completed',
        createdAt: now,
      });

      const sessions = await repo.listAll();
      expect(sessions).toHaveLength(2);
      expect(sessions[0].startTime).toBeGreaterThanOrEqual(sessions[1].startTime);
    });
  });

  // ---- update ------------------------------------------------------------

  describe('update', () => {
    it('should update duration and status', async () => {
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: Date.now(),
        duration: 0,
        type: 'focus',
        status: 'completed',
        createdAt: Date.now(),
      });

      const updated = await repo.update(session.id, {
        duration: 1500,
        status: 'abandoned',
      });

      expect(updated!.duration).toBe(1500);
      expect(updated!.status).toBe('abandoned');
    });

    it('should update endTime to a value', async () => {
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: Date.now(),
        endTime: null,
        duration: 0,
        type: 'focus',
        status: 'completed',
        createdAt: Date.now(),
      });

      const endTime = Date.now();
      const updated = await repo.update(session.id, { endTime });
      expect(updated!.endTime).toBe(endTime);
    });

    it('should return null for nonexistent session', async () => {
      const result = await repo.update('nonexistent', { duration: 100 });
      expect(result).toBeNull();
    });
  });

  // ---- delete ------------------------------------------------------------

  describe('delete', () => {
    it('should remove the session', async () => {
      const session = await repo.create({
        id: generateId(),
        taskId,
        startTime: Date.now(),
        duration: 600,
        type: 'focus',
        status: 'completed',
        createdAt: Date.now(),
      });

      await repo.delete(session.id);
      const found = await repo.findById(session.id);
      expect(found).toBeNull();
    });
  });
});
