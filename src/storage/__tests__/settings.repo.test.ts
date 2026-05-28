/**
 * Tests for SettingsRepository.
 */

import { createTestDatabase } from '../test-helpers';
import { SettingsRepository } from '@/storage/repositories/settings.repo';
import type { IDatabase } from '@/storage/types';

describe('SettingsRepository', () => {
  let db: IDatabase;
  let repo: SettingsRepository;

  beforeEach(async () => {
    db = await createTestDatabase();
    repo = new SettingsRepository(db);
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- set ---------------------------------------------------------------

  describe('set', () => {
    it('should insert a new key-value pair', async () => {
      await repo.set('theme', 'dark');
      const value = await repo.get('theme');
      expect(value).toBe('dark');
    });

    it('should overwrite an existing key (upsert)', async () => {
      await repo.set('theme', 'dark');
      await repo.set('theme', 'light');
      const value = await repo.get('theme');
      expect(value).toBe('light');
    });

    it('should store empty string values', async () => {
      await repo.set('empty', '');
      const value = await repo.get('empty');
      expect(value).toBe('');
    });
  });

  // ---- get ---------------------------------------------------------------

  describe('get', () => {
    it('should return the value for an existing key', async () => {
      await repo.set('language', 'zh-CN');
      const value = await repo.get('language');
      expect(value).toBe('zh-CN');
    });

    it('should return null for a nonexistent key', async () => {
      const value = await repo.get('nonexistent');
      expect(value).toBeNull();
    });
  });

  // ---- delete ------------------------------------------------------------

  describe('delete', () => {
    it('should remove an existing key', async () => {
      await repo.set('temp', 'value');
      await repo.delete('temp');
      const value = await repo.get('temp');
      expect(value).toBeNull();
    });

    it('should not throw when deleting nonexistent key', async () => {
      await expect(repo.delete('nonexistent')).resolves.toBeUndefined();
    });
  });

  // ---- getAll ------------------------------------------------------------

  describe('getAll', () => {
    it('should return all settings as an object', async () => {
      await repo.set('theme', 'dark');
      await repo.set('language', 'en');
      await repo.set('notifications', 'true');

      const all = await repo.getAll();
      expect(all).toEqual({
        theme: 'dark',
        language: 'en',
        notifications: 'true',
      });
    });

    it('should return empty object when no settings exist', async () => {
      const all = await repo.getAll();
      expect(all).toEqual({});
    });
  });
});
