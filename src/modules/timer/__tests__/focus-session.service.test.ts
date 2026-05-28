/**
 * Tests for FocusSessionService.
 *
 * Uses an in-memory SQLite database (better-sqlite3 via createTestDatabase)
 * for integration tests. Covers full CRUD, complete with duration calculation,
 * abandon, and recoverInterruptedSessions.
 */

import { createTestDatabase } from '@/storage/test-helpers';
import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { FocusSessionService } from '../focus-session.service';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('FocusSessionService', () => {
  let db: IDatabase;
  let repo: FocusSessionRepository;
  let service: FocusSessionService;
  let taskId: string;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new FocusSessionRepository(db);
    service = new FocusSessionService(repo);

    // Create prerequisite category and task for FK constraints
    const categoryRepo = new CategoryRepository(db);
    const taskRepo = new TaskRepository(db);
    const catId = generateId();
    await categoryRepo.create({ id: catId, name: 'Test', createdAt: Date.now() });
    const task = await taskRepo.create({ id: generateId(), categoryId: catId, name: 'Test Task', createdAt: Date.now() });
    taskId = task.id;
  });

  afterEach(async () => {
    await db.close();
  });

  // ==========================================================================
  // create
  // ==========================================================================

  describe('create', () => {
    it('should create a focus session with required fields', async () => {
      const startTime = Date.now();
      const session = await service.create({
        taskId: taskId,
        startTime,
        type: 'focus',
      });

      expect(session.id).toBeTruthy();
      expect(session.taskId).toBe(taskId);
      expect(session.startTime).toBe(startTime);
      expect(session.type).toBe('focus');
      expect(session.status).toBe('completed');
      expect(session.duration).toBe(0);
      expect(session.endTime).toBeNull();
      expect(session.createdAt).toBeGreaterThan(0);
    });

    it('should create a rest session', async () => {
      const session = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'rest',
      });

      expect(session.type).toBe('rest');
    });

    it('should generate unique IDs for each session', async () => {
      const a = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      const b = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      expect(a.id).not.toBe(b.id);
    });
  });

  // ==========================================================================
  // getById
  // ==========================================================================

  describe('getById', () => {
    it('should return the session when found', async () => {
      const created = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      const found = await service.getById(created.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.taskId).toBe(taskId);
    });

    it('should return null when not found', async () => {
      const found = await service.getById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  // ==========================================================================
  // getByTask
  // ==========================================================================

  describe('getByTask', () => {
    it('should return sessions for a specific task', async () => {
      // Create a second task for cross-task filtering
      const catRepo = new CategoryRepository(db);
      const taskRepo = new TaskRepository(db);
      const catId2 = generateId();
      await catRepo.create({ id: catId2, name: 'Test2', createdAt: Date.now() });
      const task2 = await taskRepo.create({ id: generateId(), categoryId: catId2, name: 'Task2', createdAt: Date.now() });

      await service.create({ taskId: taskId, startTime: Date.now(), type: 'focus' });
      await service.create({ taskId: taskId, startTime: Date.now() + 1000, type: 'focus' });
      await service.create({ taskId: task2.id, startTime: Date.now(), type: 'rest' });

      const sessions = await service.getByTask(taskId);
      expect(sessions).toHaveLength(2);
      sessions.forEach((s) => expect(s.taskId).toBe(taskId));
    });

    it('should return an empty array for a task with no sessions', async () => {
      const sessions = await service.getByTask('00000000-0000-4000-8000-000000000099');
      expect(sessions).toEqual([]);
    });

    it('should return sessions ordered by startTime descending', async () => {
      const now = Date.now();
      const s1 = await service.create({ taskId: taskId, startTime: now, type: 'focus' });
      const s2 = await service.create({ taskId: taskId, startTime: now + 5000, type: 'focus' });

      const sessions = await service.getByTask(taskId);
      expect(sessions).toHaveLength(2);
      expect(sessions[0].id).toBe(s2.id); // newest first
      expect(sessions[1].id).toBe(s1.id);
    });
  });

  // ==========================================================================
  // getByDateRange
  // ==========================================================================

  describe('getByDateRange', () => {
    it('should return sessions within a date range', async () => {
      const base = 1700000000000; // a fixed epoch
      await service.create({ taskId: taskId, startTime: base, type: 'focus' });
      await service.create({ taskId: taskId, startTime: base + 10000, type: 'focus' });
      await service.create({ taskId: taskId, startTime: base + 20000, type: 'focus' });

      const sessions = await service.getByDateRange(base, base + 15000);
      expect(sessions).toHaveLength(2);
    });

    it('should return empty array when no sessions match range', async () => {
      const sessions = await service.getByDateRange(0, 1000);
      expect(sessions).toEqual([]);
    });
  });

  // ==========================================================================
  // complete
  // ==========================================================================

  describe('complete', () => {
    it('should set endTime and calculate duration', async () => {
      const startTime = Date.now();
      const session = await service.create({
        taskId: taskId,
        startTime,
        type: 'focus',
      });

      // Simulate 25 minutes later
      const endTime = startTime + 25 * 60 * 1000;
      const completed = await service.complete(session.id, endTime);

      expect(completed.endTime).toBe(endTime);
      expect(completed.duration).toBe(1500); // 25 * 60 = 1500 seconds
      expect(completed.status).toBe('completed');
    });

    it('should use Date.now() if endTime is not provided', async () => {
      const startTime = Date.now();
      const session = await service.create({
        taskId: taskId,
        startTime,
        type: 'focus',
      });

      const completed = await service.complete(session.id);
      expect(completed.endTime).toBeGreaterThanOrEqual(startTime);
      expect(completed.duration).toBeGreaterThanOrEqual(0);
    });

    it('should throw when completing a nonexistent session', async () => {
      await expect(service.complete('nonexistent')).rejects.toThrow(/not found/);
    });

    it('should round duration to nearest second', async () => {
      const startTime = Date.now();
      const session = await service.create({
        taskId: taskId,
        startTime,
        type: 'focus',
      });

      const endTime = startTime + 5500; // 5.5 seconds
      const completed = await service.complete(session.id, endTime);
      expect(completed.duration).toBe(6); // Math.round(5.5) = 6
    });
  });

  // ==========================================================================
  // abandon
  // ==========================================================================

  describe('abandon', () => {
    it('should mark session as abandoned', async () => {
      const session = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      const abandoned = await service.abandon(session.id);
      expect(abandoned.status).toBe('abandoned');
    });

    it('should throw when abandoning a nonexistent session', async () => {
      await expect(service.abandon('nonexistent')).rejects.toThrow(/not found/);
    });
  });

  // ==========================================================================
  // update
  // ==========================================================================

  describe('update', () => {
    it('should update specified fields', async () => {
      const session = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      const updated = await service.update(session.id, {
        duration: 1800,
        status: 'abandoned',
      });

      expect(updated).not.toBeNull();
      expect(updated!.duration).toBe(1800);
      expect(updated!.status).toBe('abandoned');
      expect(updated!.type).toBe('focus'); // unchanged
    });

    it('should return null for nonexistent session', async () => {
      const result = await service.update('nonexistent', { duration: 100 });
      expect(result).toBeNull();
    });
  });

  // ==========================================================================
  // delete
  // ==========================================================================

  describe('delete', () => {
    it('should delete a session', async () => {
      const session = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      await service.delete(session.id);

      const found = await service.getById(session.id);
      expect(found).toBeNull();
    });

    it('should be idempotent (no throw for nonexistent session)', async () => {
      await expect(service.delete('does-not-exist')).resolves.toBeUndefined();
    });
  });

  // ==========================================================================
  // recoverInterruptedSessions
  // ==========================================================================

  describe('recoverInterruptedSessions', () => {
    it('should mark non-completed sessions as interrupted', async () => {
      // Create sessions with different statuses
      const s1 = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      // s1 is 'completed' by default

      const s2 = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      await service.abandon(s2.id); // s2 is 'abandoned'

      const recovered = await service.recoverInterruptedSessions();

      // s1 (completed) should be untouched
      const s1After = await service.getById(s1.id);
      expect(s1After!.status).toBe('completed');

      // s2 (abandoned) should now be 'interrupted'
      const s2After = await service.getById(s2.id);
      expect(s2After!.status).toBe('interrupted');

      expect(recovered).toHaveLength(1);
      expect(recovered[0].id).toBe(s2.id);
    });

    it('should return empty array when all sessions are completed', async () => {
      await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });

      const recovered = await service.recoverInterruptedSessions();
      expect(recovered).toEqual([]);
    });

    it('should return empty array when no sessions exist', async () => {
      const recovered = await service.recoverInterruptedSessions();
      expect(recovered).toEqual([]);
    });

    it('should not re-interrupt already interrupted sessions', async () => {
      const session = await service.create({
        taskId: taskId,
        startTime: Date.now(),
        type: 'focus',
      });
      await service.update(session.id, { status: 'interrupted' });

      const recovered = await service.recoverInterruptedSessions();
      expect(recovered).toHaveLength(1);
      expect(recovered[0].status).toBe('interrupted');
    });
  });
});
