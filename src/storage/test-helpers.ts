/**
 * Test helpers for storage layer tests.
 *
 * Provides an in-memory IDatabase implementation backed by better-sqlite3
 * so that repository and migration tests run without native Expo dependencies.
 */

import Database from 'better-sqlite3';
import type { IDatabase, ITransaction } from '@/hooks/useDatabase';
import { migrateV1 } from '@/storage/migrations/v1_initial';

/** Create an in-memory IDatabase and run the v1 migration. */
export async function createTestDatabase(): Promise<IDatabase> {
  const rawDb = new Database(':memory:');
  rawDb.pragma('foreign_keys = ON');

  function buildQuery(raw: Database.Database): IDatabase['query'] {
    return async <T>(sql: string, params?: unknown[]): Promise<T[]> => {
      const stmt = raw.prepare(sql);
      return stmt.all(...(params ?? [])) as T[];
    };
  }

  function buildExecute(raw: Database.Database): IDatabase['execute'] {
    return async (sql: string, params?: unknown[]): Promise<number> => {
      const stmt = raw.prepare(sql);
      const result = stmt.run(...(params ?? []));
      return result.changes;
    };
  }

  function buildTx(raw: Database.Database): ITransaction {
    return {
      query: buildQuery(raw),
      execute: buildExecute(raw),
    };
  }

  const db: IDatabase = {
    query: buildQuery(rawDb),
    execute: buildExecute(rawDb),

    transaction: async <T>(fn: (tx: ITransaction) => Promise<T>): Promise<T> => {
      const tx = buildTx(rawDb);
      rawDb.exec('BEGIN');
      try {
        const result = await fn(tx);
        rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    },

    close: async (): Promise<void> => {
      rawDb.close();
    },
  };

  // Run migrations
  await db.transaction(async (tx) => {
    await migrateV1(tx);
    await tx.execute('PRAGMA user_version = 1;');
  });

  return db;
}
