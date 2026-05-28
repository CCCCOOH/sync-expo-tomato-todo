/**
 * Tests for the database module.
 *
 * These tests exercise the Database class (IDatabase implementation)
 * using the in-memory test helper.
 */

import { createTestDatabase } from '../test-helpers';
import type { IDatabase } from '@/storage/types';

describe('Database', () => {
  let db: IDatabase;

  beforeEach(async () => {
    db = await createTestDatabase();
  });

  afterEach(async () => {
    await db.close();
  });

  // ---- query ---------------------------------------------------------

  describe('query', () => {
    it('should return rows from a SELECT statement', async () => {
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
      );

      const rows = await db.query<{ id: string; name: string }>(
        'SELECT id, name FROM categories;',
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe('c1');
      expect(rows[0].name).toBe('Work');
    });

    it('should return empty array when no rows match', async () => {
      const rows = await db.query<{ id: string }>(
        'SELECT id FROM categories WHERE id = ?;',
        ['nonexistent'],
      );
      expect(rows).toEqual([]);
    });

    it('should work with parameterised queries', async () => {
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
      );
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c2', 'Study', '#00FF00', 'book', 1, 1000000);",
      );

      const rows = await db.query<{ id: string; name: string }>(
        'SELECT id, name FROM categories WHERE id = ?;',
        ['c2'],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].name).toBe('Study');
    });
  });

  // ---- execute --------------------------------------------------------

  describe('execute', () => {
    it('should return the number of affected rows for INSERT', async () => {
      const changes = await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, ?);",
        [Date.now()],
      );
      expect(changes).toBe(1);
    });

    it('should return changes for UPDATE', async () => {
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
      );
      const changes = await db.execute(
        "UPDATE categories SET name = ? WHERE id = ?;",
        ['Updated', 'c1'],
      );
      expect(changes).toBe(1);
    });

    it('should return changes for DELETE', async () => {
      await db.execute(
        "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
      );
      const changes = await db.execute("DELETE FROM categories WHERE id = ?;", [
        'c1',
      ]);
      expect(changes).toBe(1);
    });
  });

  // ---- transaction ----------------------------------------------------

  describe('transaction', () => {
    it('should commit on success', async () => {
      await db.transaction(async (tx) => {
        await tx.execute(
          "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
        );
      });

      const rows = await db.query<{ id: string }>('SELECT id FROM categories;');
      expect(rows).toHaveLength(1);
    });

    it('should rollback on failure', async () => {
      await db
        .transaction(async (tx) => {
          await tx.execute(
            "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
          );
          throw new Error('forced failure');
        })
        .catch(() => {
          /* expected */
        });

      const rows = await db.query<{ id: string }>('SELECT id FROM categories;');
      expect(rows).toHaveLength(0);
    });

    it('should return the result of the callback', async () => {
      const result = await db.transaction(async (tx) => {
        await tx.execute(
          "INSERT INTO categories (id, name, color, icon, sort_order, created_at) VALUES ('c1', 'Work', '#FF0000', 'briefcase', 0, 1000000);",
        );
        return 42;
      });
      expect(result).toBe(42);
    });
  });

  // ---- migrations -----------------------------------------------------

  describe('migrations', () => {
    it('should have all v1 tables after init', async () => {
      const tables = await db.query<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;",
      );
      const names = tables.map((t) => t.name).sort();

      expect(names).toContain('categories');
      expect(names).toContain('tasks');
      expect(names).toContain('focus_sessions');
      expect(names).toContain('encouragements');
      expect(names).toContain('settings');
    });

    it('should set PRAGMA user_version to 1', async () => {
      const rows = await db.query<{ user_version: number }>(
        'PRAGMA user_version;',
      );
      expect(rows[0].user_version).toBe(1);
    });
  });

  // ---- close ----------------------------------------------------------

  describe('close', () => {
    it('should allow closing the database', async () => {
      await db.close();
      // Closing again should not throw (idempotent in our test helper
      // it won't be idempotent… but close() on a real DB after close
      // would be fine — just verifying the call succeeds the first time).
    });
  });
});
