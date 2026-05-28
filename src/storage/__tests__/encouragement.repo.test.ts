/**
 * Tests for EncouragementRepository.
 */

import { createTestDatabase } from '../test-helpers';
import { EncouragementRepository } from '@/storage/repositories/encouragement.repo';
import type { IDatabase } from '@/storage/types';
import { generateId } from '@/utils/id';

describe('EncouragementRepository', () => {
  let db: IDatabase;
  let repo: EncouragementRepository;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new EncouragementRepository(db);
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- create ------------------------------------------------------------

  describe('create', () => {
    it('should create a custom encouragement', async () => {
      const now = Date.now();
      const enc = await repo.create({
        id: generateId(),
        text: 'You are doing great!',
        isBuiltin: false,
        createdAt: now,
      });

      expect(enc.id).toBeTruthy();
      expect(enc.text).toBe('You are doing great!');
      expect(enc.isBuiltin).toBe(false);
      expect(enc.createdAt).toBe(now);
    });

    it('should create a builtin encouragement', async () => {
      const enc = await repo.create({
        id: generateId(),
        text: 'Keep focused!',
        isBuiltin: true,
        createdAt: Date.now(),
      });

      expect(enc.isBuiltin).toBe(true);
    });

    it('should default isBuiltin to false when omitted', async () => {
      const enc = await repo.create({
        id: generateId(),
        text: 'Default builtin flag',
        createdAt: Date.now(),
      });

      expect(enc.isBuiltin).toBe(false);
    });
  });

  // ---- findById ----------------------------------------------------------

  describe('findById', () => {
    it('should return the encouragement when found', async () => {
      const created = await repo.create({
        id: generateId(),
        text: 'Hello',
        createdAt: Date.now(),
      });

      const found = await repo.findById(created.id);
      expect(found).not.toBeNull();
      expect(found!.text).toBe('Hello');
    });

    it('should return null when not found', async () => {
      const found = await repo.findById('nonexistent');
      expect(found).toBeNull();
    });
  });

  // ---- listAll -----------------------------------------------------------

  describe('listAll', () => {
    it('should return all encouragements ordered by created_at', async () => {
      const now = Date.now();
      await repo.create({ id: generateId(), text: 'Second', createdAt: now + 1000 });
      await repo.create({ id: generateId(), text: 'First', createdAt: now });

      const all = await repo.listAll();
      expect(all).toHaveLength(2);
      expect(all[0].text).toBe('First');
      expect(all[1].text).toBe('Second');
    });

    it('should return empty array when no encouragements exist', async () => {
      const all = await repo.listAll();
      expect(all).toEqual([]);
    });
  });

  // ---- listBuiltin -------------------------------------------------------

  describe('listBuiltin', () => {
    it('should return only builtin encouragements', async () => {
      await repo.create({
        id: generateId(),
        text: 'Builtin 1',
        isBuiltin: true,
        createdAt: Date.now(),
      });
      await repo.create({
        id: generateId(),
        text: 'Custom 1',
        isBuiltin: false,
        createdAt: Date.now(),
      });
      await repo.create({
        id: generateId(),
        text: 'Builtin 2',
        isBuiltin: true,
        createdAt: Date.now(),
      });

      const builtins = await repo.listBuiltin();
      expect(builtins).toHaveLength(2);
      expect(builtins.every((e) => e.isBuiltin)).toBe(true);
    });
  });

  // ---- listCustom --------------------------------------------------------

  describe('listCustom', () => {
    it('should return only custom encouragements', async () => {
      await repo.create({
        id: generateId(),
        text: 'Builtin',
        isBuiltin: true,
        createdAt: Date.now(),
      });
      await repo.create({
        id: generateId(),
        text: 'Custom only',
        isBuiltin: false,
        createdAt: Date.now(),
      });

      const customs = await repo.listCustom();
      expect(customs).toHaveLength(1);
      expect(customs[0].text).toBe('Custom only');
    });
  });

  // ---- update ------------------------------------------------------------

  describe('update', () => {
    it('should update the text', async () => {
      const enc = await repo.create({
        id: generateId(),
        text: 'Old text',
        createdAt: Date.now(),
      });

      const updated = await repo.update(enc.id, { text: 'New text' });
      expect(updated!.text).toBe('New text');
    });

    it('should return null for nonexistent encouragement', async () => {
      const result = await repo.update('nonexistent', { text: 'Nope' });
      expect(result).toBeNull();
    });
  });

  // ---- delete ------------------------------------------------------------

  describe('delete', () => {
    it('should remove the encouragement', async () => {
      const enc = await repo.create({
        id: generateId(),
        text: 'Delete me',
        createdAt: Date.now(),
      });

      await repo.delete(enc.id);
      const found = await repo.findById(enc.id);
      expect(found).toBeNull();
    });
  });
});
