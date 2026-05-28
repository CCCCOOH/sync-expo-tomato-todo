/**
 * Tests for TaskService.
 *
 * Uses an in-memory SQLite database (better-sqlite3) for integration tests.
 * Covers full CRUD, archive/unarchive, category validation, and grouped listing.
 */

import { createTestDatabase } from '@/storage/test-helpers';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { TaskService } from '../task.service';
import { ValidationError } from '@/storage/types';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('TaskService', () => {
  let db: IDatabase;
  let categoryRepo: CategoryRepository;
  let taskRepo: TaskRepository;
  let service: TaskService;

  beforeEach(async () => {
    db = await createTestDatabase();
    categoryRepo = new CategoryRepository(db);
    taskRepo = new TaskRepository(db);
    service = new TaskService(taskRepo, categoryRepo);
  });

  afterEach(async () => {
    await db.close();
  });

  // Helper: create a category and return it
  async function createCategory(name = 'Default') {
    return categoryRepo.create({
      id: generateId(),
      name,
      createdAt: Date.now(),
    });
  }

  // ==========================================================================
  // create
  // ==========================================================================

  describe('create', () => {
    it('should create a task with required fields', async () => {
      const cat = await createCategory('Work');

      const task = await service.create({
        categoryId: cat.id,
        name: 'Learn TypeScript',
      });

      expect(task.id).toBeTruthy();
      expect(task.name).toBe('Learn TypeScript');
      expect(task.categoryId).toBe(cat.id);
      expect(task.defaultFocusDuration).toBe(1500); // default 25 min
      expect(task.defaultRestDuration).toBe(300); // default 5 min
      expect(task.isArchived).toBe(false);
      expect(task.createdAt).toBeGreaterThan(0);
    });

    it('should create a task with custom durations', async () => {
      const cat = await createCategory('Study');

      const task = await service.create({
        categoryId: cat.id,
        name: 'Deep Work',
        defaultFocusDuration: 2700, // 45 min
        defaultRestDuration: 600, // 10 min
      });

      expect(task.defaultFocusDuration).toBe(2700);
      expect(task.defaultRestDuration).toBe(600);
    });

    it('should throw ValidationError when category does not exist', async () => {
      await expect(
        service.create({
          categoryId: 'nonexistent-category-id',
          name: 'Ghost Task',
        }),
      ).rejects.toThrow(ValidationError);

      await expect(
        service.create({
          categoryId: 'nonexistent-category-id',
          name: 'Ghost Task',
        }),
      ).rejects.toThrow(/category/i);
    });

    it('should generate unique IDs for each task', async () => {
      const cat = await createCategory();

      const a = await service.create({ categoryId: cat.id, name: 'A' });
      const b = await service.create({ categoryId: cat.id, name: 'B' });

      expect(a.id).not.toBe(b.id);
    });
  });

  // ==========================================================================
  // update
  // ==========================================================================

  describe('update', () => {
    it('should update specified fields', async () => {
      const cat = await createCategory('Work');
      const task = await service.create({ categoryId: cat.id, name: 'Old Name' });

      const updated = await service.update(task.id, {
        name: 'New Name',
        defaultFocusDuration: 3600,
      });

      expect(updated).not.toBeNull();
      expect(updated!.name).toBe('New Name');
      expect(updated!.defaultFocusDuration).toBe(3600);
      expect(updated!.defaultRestDuration).toBe(300); // unchanged
    });

    it('should update categoryId when changing category', async () => {
      const cat1 = await createCategory('Work');
      const cat2 = await createCategory('Study');
      const task = await service.create({ categoryId: cat1.id, name: 'Task' });

      const updated = await service.update(task.id, { categoryId: cat2.id });
      expect(updated!.categoryId).toBe(cat2.id);
    });

    it('should return null for nonexistent task (idempotent)', async () => {
      const result = await service.update('nonexistent-id', { name: 'Nope' });
      expect(result).toBeNull();
    });

    it('should throw ValidationError when updating to a nonexistent category', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Task' });

      await expect(
        service.update(task.id, { categoryId: 'no-such-category' }),
      ).rejects.toThrow(ValidationError);
    });

    it('should return current state when no fields provided', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Keep' });

      const result = await service.update(task.id, {});
      expect(result).not.toBeNull();
      expect(result!.name).toBe('Keep');
    });
  });

  // ==========================================================================
  // delete
  // ==========================================================================

  describe('delete', () => {
    it('should delete a task', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Temp' });

      await service.delete(task.id);

      const found = await service.getById(task.id);
      expect(found).toBeNull();
    });

    it('should be idempotent (no throw for nonexistent task)', async () => {
      await expect(service.delete('does-not-exist')).resolves.toBeUndefined();
    });
  });

  // ==========================================================================
  // getById
  // ==========================================================================

  describe('getById', () => {
    it('should return the task when found', async () => {
      const cat = await createCategory();
      const created = await service.create({ categoryId: cat.id, name: 'Find Me' });

      const found = await service.getById(created.id);
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Find Me');
    });

    it('should return null when not found', async () => {
      const found = await service.getById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  // ==========================================================================
  // listByCategory
  // ==========================================================================

  describe('listByCategory', () => {
    it('should return only tasks from the specified category', async () => {
      const cat1 = await createCategory('Work');
      const cat2 = await createCategory('Study');

      await service.create({ categoryId: cat1.id, name: 'Task A' });
      await service.create({ categoryId: cat1.id, name: 'Task B' });
      await service.create({ categoryId: cat2.id, name: 'Task C' });

      const workTasks = await service.listByCategory(cat1.id);
      expect(workTasks).toHaveLength(2);
      expect(workTasks.map((t) => t.name).sort()).toEqual(['Task A', 'Task B']);

      const studyTasks = await service.listByCategory(cat2.id);
      expect(studyTasks).toHaveLength(1);
      expect(studyTasks[0].name).toBe('Task C');
    });

    it('should return an empty array for a category with no tasks', async () => {
      const cat = await createCategory('Empty');
      const tasks = await service.listByCategory(cat.id);
      expect(tasks).toEqual([]);
    });

    it('should not return archived tasks', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Archived' });
      await service.archive(task.id);

      const tasks = await service.listByCategory(cat.id);
      expect(tasks).toHaveLength(0);
    });
  });

  // ==========================================================================
  // listAll (grouped by category)
  // ==========================================================================

  describe('listAll', () => {
    it('should return tasks grouped by category', async () => {
      const cat1 = await createCategory('Work');
      const cat2 = await createCategory('Study');

      const t1 = await service.create({ categoryId: cat1.id, name: 'Task 1' });
      const t2 = await service.create({ categoryId: cat1.id, name: 'Task 2' });
      const t3 = await service.create({ categoryId: cat2.id, name: 'Task 3' });

      const grouped = await service.listAll();

      expect(grouped.size).toBe(2);

      const workGroup = grouped.get(cat1.id);
      expect(workGroup).toBeDefined();
      expect(workGroup!.category.name).toBe('Work');
      expect(workGroup!.tasks).toHaveLength(2);

      const studyGroup = grouped.get(cat2.id);
      expect(studyGroup).toBeDefined();
      expect(studyGroup!.category.name).toBe('Study');
      expect(studyGroup!.tasks).toHaveLength(1);
    });

    it('should not include categories with no active tasks', async () => {
      const cat = await createCategory('Empty');
      const grouped = await service.listAll();
      expect(grouped.has(cat.id)).toBe(false);
    });

    it('should not include archived tasks', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Archived' });
      await service.archive(task.id);

      const grouped = await service.listAll();
      expect(grouped.size).toBe(0);
    });

    it('should return an empty map when no tasks exist', async () => {
      const grouped = await service.listAll();
      expect(grouped.size).toBe(0);
    });
  });

  // ==========================================================================
  // listArchived
  // ==========================================================================

  describe('listArchived', () => {
    it('should return only archived tasks', async () => {
      const cat = await createCategory();

      const t1 = await service.create({ categoryId: cat.id, name: 'Active' });
      const t2 = await service.create({ categoryId: cat.id, name: 'Done' });

      await service.archive(t2.id);

      const archived = await service.listArchived();
      expect(archived).toHaveLength(1);
      expect(archived[0].name).toBe('Done');
    });

    it('should return an empty array when nothing is archived', async () => {
      const list = await service.listArchived();
      expect(list).toEqual([]);
    });
  });

  // ==========================================================================
  // archive / unarchive
  // ==========================================================================

  describe('archive and unarchive', () => {
    it('should archive a task', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'To Archive' });

      await service.archive(task.id);

      const archived = await service.getById(task.id);
      expect(archived!.isArchived).toBe(true);
    });

    it('should unarchive a task', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'To Restore' });

      await service.archive(task.id);
      await service.unarchive(task.id);

      const restored = await service.getById(task.id);
      expect(restored!.isArchived).toBe(false);
    });

    it('should not throw when archiving an already archived task', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Double' });

      await service.archive(task.id);
      await expect(service.archive(task.id)).resolves.toBeUndefined();
    });

    it('should not throw when unarchiving an already active task', async () => {
      const cat = await createCategory();
      const task = await service.create({ categoryId: cat.id, name: 'Active' });

      await expect(service.unarchive(task.id)).resolves.toBeUndefined();
    });
  });
});
