/**
 * Tests for TaskRepository.
 */

import { createTestDatabase } from '../test-helpers';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('TaskRepository', () => {
  let db: IDatabase;
  let repo: TaskRepository;
  let catRepo: CategoryRepository;
  let categoryId: string;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new TaskRepository(db);
    catRepo = new CategoryRepository(db);

    const cat = await catRepo.create({
      id: generateId(),
      name: 'Test Category',
      createdAt: Date.now(),
    });
    categoryId = cat.id;
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- create ------------------------------------------------------------

  describe('create', () => {
    it('should create a task with full data', async () => {
      const now = Date.now();
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Review PR',
        defaultFocusDuration: 1800,
        defaultRestDuration: 600,
        createdAt: now,
      });

      expect(task.id).toBeTruthy();
      expect(task.categoryId).toBe(categoryId);
      expect(task.name).toBe('Review PR');
      expect(task.defaultFocusDuration).toBe(1800);
      expect(task.defaultRestDuration).toBe(600);
      expect(task.isArchived).toBe(false);
      expect(task.createdAt).toBe(now);
    });

    it('should use default durations when not provided', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Minimal',
        createdAt: Date.now(),
      });

      expect(task.defaultFocusDuration).toBe(1500);
      expect(task.defaultRestDuration).toBe(300);
    });

    it('should store isArchived as false (0) by default', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Fresh',
        createdAt: Date.now(),
      });

      expect(task.isArchived).toBe(false);
    });
  });

  // ---- findById ----------------------------------------------------------

  describe('findById', () => {
    it('should return the task when found', async () => {
      const created = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Find me',
        createdAt: Date.now(),
      });

      const found = await repo.findById(created.id);
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Find me');
    });

    it('should return null when not found', async () => {
      const found = await repo.findById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  // ---- findByCategory ----------------------------------------------------

  describe('findByCategory', () => {
    it('should return unarchived tasks for a category', async () => {
      await repo.create({
        id: generateId(),
        categoryId,
        name: 'Task A',
        createdAt: Date.now(),
      });
      await repo.create({
        id: generateId(),
        categoryId,
        name: 'Task B',
        createdAt: Date.now(),
      });

      const tasks = await repo.findByCategory(categoryId);
      expect(tasks).toHaveLength(2);
      expect(tasks.every((t) => !t.isArchived)).toBe(true);
    });

    it('should exclude archived tasks', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Will archive',
        createdAt: Date.now(),
      });
      await repo.archive(task.id);

      const tasks = await repo.findByCategory(categoryId);
      expect(tasks).toHaveLength(0);
    });

    it('should return empty array for category with no tasks', async () => {
      const tasks = await repo.findByCategory(categoryId);
      expect(tasks).toEqual([]);
    });
  });

  // ---- listAll -----------------------------------------------------------

  describe('listAll', () => {
    it('should return all unarchived tasks', async () => {
      const cat2 = await catRepo.create({
        id: generateId(),
        name: 'Second Category',
        createdAt: Date.now(),
      });

      await repo.create({ id: generateId(), categoryId, name: 'Task 1', createdAt: Date.now() });
      await repo.create({ id: generateId(), categoryId: cat2.id, name: 'Task 2', createdAt: Date.now() });

      const tasks = await repo.listAll();
      expect(tasks).toHaveLength(2);
    });

    it('should exclude archived tasks', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Archived',
        createdAt: Date.now(),
      });
      await repo.archive(task.id);

      const tasks = await repo.listAll();
      expect(tasks).toHaveLength(0);
    });
  });

  // ---- listArchived ------------------------------------------------------

  describe('listArchived', () => {
    it('should return only archived tasks', async () => {
      const active = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Active',
        createdAt: Date.now(),
      });
      const archived = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Archived',
        createdAt: Date.now(),
      });
      await repo.archive(archived.id);

      const tasks = await repo.listArchived();
      expect(tasks).toHaveLength(1);
      expect(tasks[0].name).toBe('Archived');
    });
  });

  // ---- update ------------------------------------------------------------

  describe('update', () => {
    it('should update specified fields', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Old Name',
        defaultFocusDuration: 1000,
        createdAt: Date.now(),
      });

      const updated = await repo.update(task.id, {
        name: 'New Name',
        defaultFocusDuration: 2000,
      });

      expect(updated!.name).toBe('New Name');
      expect(updated!.defaultFocusDuration).toBe(2000);
      expect(updated!.defaultRestDuration).toBe(300); // unchanged
      expect(updated!.categoryId).toBe(categoryId); // unchanged
    });

    it('should allow changing category', async () => {
      const newCat = await catRepo.create({
        id: generateId(),
        name: 'Other',
        createdAt: Date.now(),
      });

      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Move me',
        createdAt: Date.now(),
      });

      const updated = await repo.update(task.id, { categoryId: newCat.id });
      expect(updated!.categoryId).toBe(newCat.id);
    });

    it('should return null for nonexistent task', async () => {
      const result = await repo.update('nonexistent', { name: 'Nope' });
      expect(result).toBeNull();
    });
  });

  // ---- delete ------------------------------------------------------------

  describe('delete', () => {
    it('should remove the task', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Temp',
        createdAt: Date.now(),
      });

      await repo.delete(task.id);
      const found = await repo.findById(task.id);
      expect(found).toBeNull();
    });
  });

  // ---- archive / unarchive -----------------------------------------------

  describe('archive and unarchive', () => {
    it('should set isArchived to true', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Archive me',
        createdAt: Date.now(),
      });

      await repo.archive(task.id);
      const found = await repo.findById(task.id);
      expect(found!.isArchived).toBe(true);
    });

    it('should set isArchived to false on unarchive', async () => {
      const task = await repo.create({
        id: generateId(),
        categoryId,
        name: 'Restore me',
        createdAt: Date.now(),
      });

      await repo.archive(task.id);
      await repo.unarchive(task.id);

      const found = await repo.findById(task.id);
      expect(found!.isArchived).toBe(false);
    });

    it('should not throw when archiving nonexistent task', async () => {
      await expect(repo.archive('nonexistent')).resolves.toBeUndefined();
    });
  });
});
