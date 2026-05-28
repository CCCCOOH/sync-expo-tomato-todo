/**
 * Database connection management and migration engine.
 *
 * Wraps expo-sqlite to provide our IDatabase / ITransaction abstraction.
 * On initialisation it reads PRAGMA user_version, applies any pending
 * migrations in version order (each in its own transaction), and updates
 * the version pragma.
 */

import * as SQLite from 'expo-sqlite';
import { DatabaseError } from '@/storage/types';
import type { IDatabase, ITransaction } from '@/hooks/useDatabase';

// ---------------------------------------------------------------------------
// Singleton cache — prevents concurrent opens to the same file, which
// causes a java.lang.NullPointerException on Android when multiple
// components call initDatabase simultaneously (e.g. tab pre-loading).
// ---------------------------------------------------------------------------

const dbCache = new Map<string, Promise<IDatabase>>();

// ---------------------------------------------------------------------------
// Migration registry
// ---------------------------------------------------------------------------

interface Migration {
  version: number;
  name: string;
  up: (db: ITransaction) => Promise<void>;
}

/** Register new migrations here in version order. */
async function loadMigrations(): Promise<Migration[]> {
  const { migrateV1, V1_MIGRATION_VERSION } = await import(
    '@/storage/migrations/v1_initial'
  );
  const { migrateV2, V2_MIGRATION_VERSION } = await import(
    '@/storage/migrations/v2_queue'
  );
  return [
    { version: V1_MIGRATION_VERSION, name: 'v1_initial', up: migrateV1 },
    { version: V2_MIGRATION_VERSION, name: 'v2_queue', up: migrateV2 },
  ];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function wrapError(err: unknown, sql?: string): DatabaseError {
  if (err instanceof DatabaseError) return err;
  const message = err instanceof Error ? err.message : String(err);
  const cause = err instanceof Error ? err : undefined;
  return new DatabaseError(message, sql, cause);
}

function castParams(params?: unknown[]): SQLite.SQLiteBindValue[] {
  return (params ?? []) as SQLite.SQLiteBindValue[];
}

// ---------------------------------------------------------------------------
// Transaction wrapper
// ---------------------------------------------------------------------------

function createTxWrapper(tx: SQLite.SQLiteDatabase): ITransaction {
  return {
    async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
      try {
        return await tx.getAllAsync<T>(sql, castParams(params));
      } catch (err) {
        throw wrapError(err, sql);
      }
    },
    async execute(sql: string, params?: unknown[]): Promise<number> {
      try {
        const result = await tx.runAsync(sql, castParams(params));
        return result.changes;
      } catch (err) {
        throw wrapError(err, sql);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Database implementation
// ---------------------------------------------------------------------------

class Database implements IDatabase {
  private db: SQLite.SQLiteDatabase;
  private closed = false;

  private constructor(db: SQLite.SQLiteDatabase) {
    this.db = db;
  }

  // ---- Factory -----------------------------------------------------------

  static async init(dbName: string): Promise<IDatabase> {
    const sqliteDb = await SQLite.openDatabaseAsync(dbName);
    const instance = new Database(sqliteDb);
    await instance.runMigrations();
    return instance;
  }

  // ---- IDatabase ---------------------------------------------------------

  async query<T>(sql: string, params?: unknown[]): Promise<T[]> {
    this.ensureOpen();
    try {
      return await this.db.getAllAsync<T>(sql, castParams(params));
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async execute(sql: string, params?: unknown[]): Promise<number> {
    this.ensureOpen();
    try {
      const result = await this.db.runAsync(sql, castParams(params));
      return result.changes;
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async transaction<T>(fn: (tx: ITransaction) => Promise<T>): Promise<T> {
    this.ensureOpen();
    const wrapper = createTxWrapper(this.db);
    await this.db.runAsync('BEGIN TRANSACTION;');
    try {
      const result = await fn(wrapper);
      await this.db.runAsync('COMMIT;');
      return result;
    } catch (err) {
      try {
        await this.db.runAsync('ROLLBACK;');
      } catch {
        // Rollback failure is non-recoverable — ignore
      }
      throw wrapError(err);
    }
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    await this.db.closeAsync();
  }

  // ---- Migrations --------------------------------------------------------

  private async runMigrations(): Promise<void> {
    const currentVersion = await this.getUserVersion();
    const migrations = await loadMigrations();

    for (const migration of migrations) {
      if (migration.version > currentVersion) {
        await this.transaction(async (tx) => {
          await migration.up(tx);
          await tx.execute(`PRAGMA user_version = ${migration.version};`);
        });
      }
    }
  }

  private async getUserVersion(): Promise<number> {
    try {
      const rows = await this.db.getAllAsync<{ user_version: number }>(
        'PRAGMA user_version;',
      );
      return rows[0]?.user_version ?? 0;
    } catch {
      return 0;
    }
  }

  // ---- Helpers -----------------------------------------------------------

  private ensureOpen(): void {
    if (this.closed) {
      throw new DatabaseError('Database connection is closed');
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Initialise the application database.
 *
 * @param dbName - The database filename (e.g. 'syncodo.db').
 *                Pass ':memory:' for an in-memory database (used in tests).
 * @returns A ready-to-use IDatabase instance with all migrations applied.
 */
export async function initDatabase(dbName: string): Promise<IDatabase> {
  const cached = dbCache.get(dbName);
  if (cached) return cached;

  const promise = Database.init(dbName);
  dbCache.set(dbName, promise);

  // If initialisation fails, remove the cached promise so a retry is possible
  promise.catch(() => {
    dbCache.delete(dbName);
  });

  return promise;
}
