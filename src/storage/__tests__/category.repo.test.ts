/**
 * Tests for CategoryRepository.
 */

import { createTestDatabase } from '../test-helpers';
import { CategoryRepository, type Category } from '@/storage/repositories/category.repo';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('CategoryRepository', () => {
  let db: IDatabase;
  let repo: CategoryRepository;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new CategoryRepository(db);
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- create ------------------------------------------------------------

  describe('create', () => {
    it('should create a category with full data', async () => {
      const now = Date.now();
      const cat = await repo.create({
        id: generateId(),
        name: 'Work',
        color: '#FF5722',
        icon: 'briefcase',
        sortOrder: 1,
        createdAt: now,
      });

      expect(cat.id).toBeTruthy();
      expect(cat.name).toBe('Work');
      expect(cat.color).toBe('#FF5722');
      expect(cat.icon).toBe('briefcase');
      expect(cat.sortOrder).toBe(1);
      expect(cat.createdAt).toBe(now);
    });

    it('should use default values when optional fields are omitted', async () => {
      const cat = await repo.create({
        id: generateId(),
        name: 'Default',
        createdAt: Date.now(),
      });

      expect(cat.color).toBe('#6750A4');
      expect(cat.icon).toBe('folder');
      expect(cat.sortOrder).toBe(0);
    });
  });

  // ---- findById ----------------------------------------------------------

  describe('findById', () => {
    it('should return the category when found', async () => {
      const created = await repo.create({
        id: generateId(),
        name: 'Study',
        createdAt: Date.now(),
      });

      const found = await repo.findById(created.id);
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Study');
    });

    it('should return null when not found', async () => {
      const found = await repo.findById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  // ---- findByName --------------------------------------------------------

  describe('findByName', () => {
    it('should return the category by name', async () => {
      await repo.create({
        id: generateId(),
        name: 'Exercise',
        createdAt: Date.now(),
      });

      const found = await repo.findByName('Exercise');
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Exercise');
    });

    it('should return null when name does not exist', async () => {
      const found = await repo.findByName('Unknown');
      expect(found).toBeNull();
    });
  });

  // ---- list --------------------------------------------------------------

  describe('list', () => {
    it('should return categories ordered by sort_order', async () => {
      const now = Date.now();
      await repo.create({ id: generateId(), name: 'C', sortOrder: 2, createdAt: now });
      await repo.create({ id: generateId(), name: 'A', sortOrder: 0, createdAt: now });
      await repo.create({ id: generateId(), name: 'B', sortOrder: 1, createdAt: now });

      const list = await repo.list();
      const names = list.map((c) => c.name);
      expect(names).toEqual(['A', 'B', 'C']);
    });

    it('should return empty array when no categories exist', async () => {
      const list = await repo.list();
      expect(list).toEqual([]);
    });
  });

  // ---- update ------------------------------------------------------------

  describe('update', () => {
    it('should update specified fields only', async () => {
      const cat = await repo.create({
        id: generateId(),
        name: 'Old',
        color: '#111111',
        icon: 'old-icon',
        createdAt: Date.now(),
      });

      const updated = await repo.update(cat.id, { name: 'New', color: '#222222' });
      expect(updated!.name).toBe('New');
      expect(updated!.color).toBe('#222222');
      expect(updated!.icon).toBe('old-icon'); // unchanged
      expect(updated!.sortOrder).toBe(0); // unchanged
    });

    it('should return null when updating nonexistent category', async () => {
      const result = await repo.update('nonexistent', { name: 'Nope' });
      expect(result).toBeNull();
    });

    it('should return current state when no fields provided', async () => {
      const cat = await repo.create({
        id: generateId(),
        name: 'Keep',
        createdAt: Date.now(),
      });

      const result = await repo.update(cat.id, {});
      expect(result).not.toBeNull();
      expect(result!.name).toBe('Keep');
    });
  });

  // ---- delete ------------------------------------------------------------

  describe('delete', () => {
    it('should remove the category', async () => {
      const cat = await repo.create({
        id: generateId(),
        name: 'Temp',
        createdAt: Date.now(),
      });

      await repo.delete(cat.id);
      const found = await repo.findById(cat.id);
      expect(found).toBeNull();
    });

    it('should not throw when deleting nonexistent category', async () => {
      await expect(repo.delete('nonexistent')).resolves.toBeUndefined();
    });
  });

  // ---- reorder -----------------------------------------------------------

  describe('reorder', () => {
    it('should update sort_order based on array index', async () => {
      const now = Date.now();
      const a = await repo.create({ id: generateId(), name: 'A', sortOrder: 10, createdAt: now });
      const b = await repo.create({ id: generateId(), name: 'B', sortOrder: 20, createdAt: now });
      const c = await repo.create({ id: generateId(), name: 'C', sortOrder: 30, createdAt: now });

      await repo.reorder([c.id, a.id, b.id]);

      const list = await repo.list();
      const names = list.map((c) => c.name);
      expect(names).toEqual(['C', 'A', 'B']);

      expect(list[0].sortOrder).toBe(0);
      expect(list[1].sortOrder).toBe(1);
      expect(list[2].sortOrder).toBe(2);
    });

    it('should handle empty array', async () => {
      await expect(repo.reorder([])).resolves.toBeUndefined();
    });
  });
});
