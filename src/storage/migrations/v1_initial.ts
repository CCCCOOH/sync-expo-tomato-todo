/**
 * Migration v1: Initial schema.
 *
 * Creates the five core tables: categories, tasks, focus_sessions,
 * encouragements, and settings.
 */

import type { ITransaction } from '@/hooks/useDatabase';

export const V1_MIGRATION_VERSION = 1;

/**
 * Apply the v1 migration inside an active transaction.
 * Uses IF NOT EXISTS so the migration is idempotent.
 */
export async function migrateV1(db: ITransaction): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      color       TEXT NOT NULL DEFAULT '#6750A4',
      icon        TEXT NOT NULL DEFAULT 'folder',
      sort_order  INTEGER NOT NULL DEFAULT 0,
      created_at  INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id                      TEXT PRIMARY KEY,
      category_id             TEXT NOT NULL REFERENCES categories(id) ON DELETE SET NULL,
      name                    TEXT NOT NULL,
      default_focus_duration  INTEGER NOT NULL DEFAULT 1500,
      default_rest_duration   INTEGER NOT NULL DEFAULT 300,
      is_archived             INTEGER NOT NULL DEFAULT 0,
      created_at              INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category_id);
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS focus_sessions (
      id          TEXT PRIMARY KEY,
      task_id     TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      start_time  INTEGER NOT NULL,
      end_time    INTEGER,
      duration    INTEGER NOT NULL DEFAULT 0,
      type        TEXT NOT NULL CHECK(type IN ('focus', 'rest')),
      status      TEXT NOT NULL CHECK(status IN ('completed', 'abandoned', 'interrupted')),
      created_at  INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_task ON focus_sessions(task_id);
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_start ON focus_sessions(start_time);
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS encouragements (
      id          TEXT PRIMARY KEY,
      text        TEXT NOT NULL,
      is_builtin  INTEGER NOT NULL DEFAULT 0,
      created_at  INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key    TEXT PRIMARY KEY,
      value  TEXT NOT NULL
    );
  `);
}
