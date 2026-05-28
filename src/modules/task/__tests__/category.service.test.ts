/**
 * Tests for CategoryService.
 *
 * Uses an in-memory SQLite database (better-sqlite3) for integration tests.
 * Covers full CRUD including the delete-with-task-migration flow.
 */

import { createTestDatabase } from '@/storage/test-helpers';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryService } from '../category.service';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('CategoryService', () => {
  let db: IDatabase;
  let categoryRepo: CategoryRepository;
  let taskRepo: TaskRepository;
  let service: CategoryService;

  beforeEach(async () => {
    db = await createTestDatabase();
    categoryRepo = new CategoryRepository(db);
    taskRepo = new TaskRepository(db);
    service = new CategoryService(categoryRepo, taskRepo);
  });

  afterEach(async () => {
    await db.close();
  });

  // ==========================================================================
  // create
  // ==========================================================================

  describe('create', () => {
    it('should create a category with name only (defaults applied)', async () => {
      const cat = await service.create({ name: 'Work' });

      expect(cat.id).toBeTruthy();
      expect(cat.name).toBe('Work');
      expect(cat.color).toBe('#6750A4');
      expect(cat.icon).toBe('folder');
      expect(cat.sortOrder).toBe(0);
      expect(cat.createdAt).toBeGreaterThan(0);
    });

    it('should create a category with custom color and icon', async () => {
      const cat = await service.create({
        name: 'Study',
        color: '#FF0000',
        icon: 'book',
      });

      expect(cat.name).toBe('Study');
      expect(cat.color).toBe('#FF0000');
      expect(cat.icon).toBe('book');
    });

    it('should generate unique IDs for each category', async () => {
      const a = await service.create({ name: 'A' });
      const b = await service.create({ name: 'B' });

      expect(a.id).not.toBe(b.id);
    });
  });

  // ==========================================================================
  // update
  // ==========================================================================

  describe('update', () => {
    it('should update specified fields only', async () => {
      const cat = await service.create({ name: 'Old', color: '#111' });

      const updated = await service.update(cat.id, { name: 'New', color: '#222' });
      expect(updated).not.toBeNull();
      expect(updated!.name).toBe('New');
      expect(updated!.color).toBe('#222');
      expect(updated!.icon).toBe('folder'); // unchanged
    });

    it('should return null for nonexistent category (idempotent)', async () => {
      const result = await service.update('nonexistent-id', { name: 'Nope' });
      expect(result).toBeNull();
    });

    it('should return the unchanged category when no fields are provided', async () => {
      const cat = await service.create({ name: 'Keep' });
      const result = await service.update(cat.id, {});
      expect(result).not.toBeNull();
      expect(result!.name).toBe('Keep');
    });
  });

  // ==========================================================================
  // delete
  // ==========================================================================

  describe('delete', () => {
    it('should delete a category with no tasks', async () => {
      const cat = await service.create({ name: 'Empty' });
      await service.delete(cat.id);

      const found = await categoryRepo.findById(cat.id);
      expect(found).toBeNull();
    });

    it('should migrate tasks to "未分类" when deleting a category', async () => {
      // Create the category
      const cat = await service.create({ name: 'Work' });

      // Create tasks under this category
      const task1 = await taskRepo.create({
        id: generateId(),
        categoryId: cat.id,
        name: 'Task 1',
        createdAt: Date.now(),
      });
      const task2 = await taskRepo.create({
        id: generateId(),
        categoryId: cat.id,
        name: 'Task 2',
        createdAt: Date.now(),
      });

      // Delete the category
      await service.delete(cat.id);

      // Category should be gone
      const deletedCat = await categoryRepo.findById(cat.id);
      expect(deletedCat).toBeNull();

      // "未分类" should now exist
      const uncategorized = await categoryRepo.findByName('未分类');
      expect(uncategorized).not.toBeNull();

      // Tasks should now belong to "未分类"
      const t1 = await taskRepo.findById(task1.id);
      expect(t1).not.toBeNull();
      expect(t1!.categoryId).toBe(uncategorized!.id);

      const t2 = await taskRepo.findById(task2.id);
      expect(t2).not.toBeNull();
      expect(t2!.categoryId).toBe(uncategorized!.id);
    });

    it('should create "未分类" if it does not already exist', async () => {
      const cat = await service.create({ name: 'Temp' });

      const task = await taskRepo.create({
        id: generateId(),
        categoryId: cat.id,
        name: 'Migrate Me',
        createdAt: Date.now(),
      });

      // Verify "未分类" does not exist yet
      let uncat = await categoryRepo.findByName('未分类');
      expect(uncat).toBeNull();

      await service.delete(cat.id);

      // "未分类" should be created automatically
      uncat = await categoryRepo.findByName('未分类');
      expect(uncat).not.toBeNull();

      // Task should be migrated
      const t = await taskRepo.findById(task.id);
      expect(t!.categoryId).toBe(uncat!.id);
    });

    it('should reuse existing "未分类" if it already exists', async () => {
      // Pre-create "未分类"
      const existingUncat = await categoryRepo.create({
        id: generateId(),
        name: '未分类',
        color: '#AAAAAA',
        icon: 'star',
        sortOrder: 50,
        createdAt: Date.now(),
      });

      const cat = await service.create({ name: 'ToDelete' });
      const task = await taskRepo.create({
        id: generateId(),
        categoryId: cat.id,
        name: 'Task',
        createdAt: Date.now(),
      });

      await service.delete(cat.id);

      // Task should migrate to the existing "未分类", not a new one
      const t = await taskRepo.findById(task.id);
      expect(t!.categoryId).toBe(existingUncat.id);

      // There should be exactly one "未分类"
      const list = await categoryRepo.list();
      const uncatCount = list.filter((c) => c.name === '未分类').length;
      expect(uncatCount).toBe(1);
    });

    it('should not throw when deleting a nonexistent category', async () => {
      await expect(service.delete('does-not-exist')).resolves.toBeUndefined();
    });

    it('should delete the category without migrating when no taskRepo provided', async () => {
      // Create service without taskRepo
      const svc = new CategoryService(categoryRepo);
      const cat = await svc.create({ name: 'Solo' });

      // This should not throw
      await svc.delete(cat.id);

      const found = await categoryRepo.findById(cat.id);
      expect(found).toBeNull();
    });
  });

  // ==========================================================================
  // list
  // ==========================================================================

  describe('list', () => {
    it('should return categories ordered by sortOrder', async () => {
      const c = await Promise.all([
        service.create({ name: 'C' }),
        service.create({ name: 'A' }),
        service.create({ name: 'B' }),
      ]);

      // Manually set sort orders via repository for test control
      await categoryRepo.update(c[0].id, { sortOrder: 2 });
      await categoryRepo.update(c[1].id, { sortOrder: 0 });
      await categoryRepo.update(c[2].id, { sortOrder: 1 });

      const list = await service.list();
      expect(list[0].name).toBe('A');
      expect(list[1].name).toBe('B');
      expect(list[2].name).toBe('C');
    });

    it('should return an empty array when no categories exist', async () => {
      const list = await service.list();
      expect(list).toEqual([]);
    });
  });

  // ==========================================================================
  // reorder
  // ==========================================================================

  describe('reorder', () => {
    it('should update sortOrder based on array index', async () => {
      const a = await service.create({ name: 'A' });
      const b = await service.create({ name: 'B' });
      const c = await service.create({ name: 'C' });

      // Reorder: C, A, B
      await service.reorder([c.id, a.id, b.id]);

      const list = await service.list();
      expect(list[0].name).toBe('C');
      expect(list[0].sortOrder).toBe(0);
      expect(list[1].name).toBe('A');
      expect(list[1].sortOrder).toBe(1);
      expect(list[2].name).toBe('B');
      expect(list[2].sortOrder).toBe(2);
    });

    it('should handle an empty array', async () => {
      await expect(service.reorder([])).resolves.toBeUndefined();
    });

    it('should handle a single-element array', async () => {
      const a = await service.create({ name: 'Only' });
      await service.reorder([a.id]);

      const list = await service.list();
      expect(list[0].name).toBe('Only');
      expect(list[0].sortOrder).toBe(0);
    });
  });
});
