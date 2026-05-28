/**
 * Tests for the v1 migration.
 *
 * Validates that all tables, columns, indices, and constraints
 * are created correctly.
 */

import { createTestDatabase } from '../test-helpers';
import type { IDatabase } from '@/storage/types';

describe('Migration v1', () => {
  let db: IDatabase;

  beforeEach(async () => {
    db = await createTestDatabase();
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- categories table -------------------------------------------------

  describe('categories table', () => {
    it('should have all expected columns', async () => {
      const cols = await db.query<{ name: string; type: string; notnull: number; pk: number; dflt_value: string | null }>(
        'PRAGMA table_info(categories);',
      );

      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));

      expect(byName.id?.type).toBe('TEXT');
      expect(byName.id?.pk).toBe(1); // PRIMARY KEY

      expect(byName.name?.type).toBe('TEXT');
      expect(byName.name?.notnull).toBe(1);

      expect(byName.color?.type).toBe('TEXT');
      expect(byName.color?.notnull).toBe(1);
      expect(byName.color?.dflt_value).toBe("'#6750A4'");

      expect(byName.icon?.type).toBe('TEXT');
      expect(byName.icon?.notnull).toBe(1);
      expect(byName.icon?.dflt_value).toBe("'folder'");

      expect(byName.sort_order?.type).toBe('INTEGER');
      expect(byName.sort_order?.notnull).toBe(1);
      expect(byName.sort_order?.dflt_value).toBe('0');

      expect(byName.created_at?.type).toBe('INTEGER');
      expect(byName.created_at?.notnull).toBe(1);
    });
  });

  // ---- tasks table -------------------------------------------------------

  describe('tasks table', () => {
    it('should have all expected columns', async () => {
      const cols = await db.query<{ name: string }>('PRAGMA table_info(tasks);');
      const names = cols.map((c) => c.name).sort();

      expect(names).toEqual(
        [
          'category_id',
          'created_at',
          'default_focus_duration',
          'default_rest_duration',
          'id',
          'is_archived',
          'name',
        ].sort(),
      );
    });

    it('should have idx_tasks_category index', async () => {
      const idxs = await db.query<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'tasks';",
      );
      const names = idxs.map((i) => i.name);
      expect(names).toContain('idx_tasks_category');
    });

    it('should default is_archived to 0', async () => {
      // Insert a task with just required fields
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('cat1', 'Test', '#000', 'icon', 0, 1000000);",
      );
      await db.execute(
        "INSERT INTO tasks (id, category_id, name, created_at) VALUES ('t1', 'cat1', 'Task', 1000000);",
      );

      const rows = await db.query<{ is_archived: number }>('SELECT is_archived FROM tasks WHERE id = ?;', ['t1']);
      expect(rows[0].is_archived).toBe(0);
    });
  });

  // ---- focus_sessions table ----------------------------------------------

  describe('focus_sessions table', () => {
    it('should have all expected columns', async () => {
      const cols = await db.query<{ name: string }>('PRAGMA table_info(focus_sessions);');
      const names = cols.map((c) => c.name).sort();

      expect(names).toEqual(
        [
          'created_at',
          'duration',
          'end_time',
          'id',
          'start_time',
          'status',
          'task_id',
          'type',
        ].sort(),
      );
    });

    it('should have idx_sessions_task index', async () => {
      const idxs = await db.query<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'focus_sessions';",
      );
      const names = idxs.map((i) => i.name);
      expect(names).toContain('idx_sessions_task');
    });

    it('should have idx_sessions_start index', async () => {
      const idxs = await db.query<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'focus_sessions';",
      );
      const names = idxs.map((i) => i.name);
      expect(names).toContain('idx_sessions_start');
    });

    it('should reject invalid type values', async () => {
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('cat1', 'Test', '#000', 'icon', 0, 1000000);",
      );
      await db.execute(
        "INSERT INTO tasks (id, category_id, name, created_at) VALUES ('t1', 'cat1', 'Task', 1000000);",
      );

      await expect(
        db.execute(
          "INSERT INTO focus_sessions (id, task_id, start_time, duration, type, status, created_at) VALUES ('s1', 't1', 1000000, 600, 'invalid', 'completed', 1000000);",
        ),
      ).rejects.toThrow();
    });
  });

  // ---- encouragements table ----------------------------------------------

  describe('encouragements table', () => {
    it('should have all expected columns', async () => {
      const cols = await db.query<{ name: string }>(
        'PRAGMA table_info(encouragements);',
      );
      const names = cols.map((c) => c.name).sort();

      expect(names).toEqual(
        ['created_at', 'id', 'is_builtin', 'text'].sort(),
      );
    });

    it('should default is_builtin to 0', async () => {
      await db.execute(
        "INSERT INTO encouragements (id, text, created_at) VALUES ('e1', 'Good job!', 1000000);",
      );

      const rows = await db.query<{ is_builtin: number }>(
        'SELECT is_builtin FROM encouragements WHERE id = ?;',
        ['e1'],
      );
      expect(rows[0].is_builtin).toBe(0);
    });
  });

  // ---- settings table ----------------------------------------------------

  describe('settings table', () => {
    it('should have key as PRIMARY KEY', async () => {
      const cols = await db.query<{ name: string; pk: number }>(
        'PRAGMA table_info(settings);',
      );
      const keyCol = cols.find((c) => c.name === 'key');
      expect(keyCol?.pk).toBe(1);
    });

    it('should support INSERT OR REPLACE (upsert)', async () => {
      await db.execute(
        "INSERT INTO settings (key, value) VALUES ('theme', 'dark');",
      );
      await db.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('theme', 'light');",
      );

      const rows = await db.query<{ value: string }>(
        'SELECT value FROM settings WHERE key = ?;',
        ['theme'],
      );
      expect(rows[0].value).toBe('light');
    });
  });
});
