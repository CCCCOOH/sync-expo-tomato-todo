import type { ITransaction } from '@/hooks/useDatabase';

export const V2_MIGRATION_VERSION = 2;

export async function migrateV2(db: ITransaction): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS queue_items (
      id              TEXT PRIMARY KEY,
      task_id         TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      focus_duration  INTEGER NOT NULL DEFAULT 1500,
      rest_duration   INTEGER NOT NULL DEFAULT 300,
      sort_order      INTEGER NOT NULL DEFAULT 0,
      created_at      INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_queue_items_order ON queue_items(sort_order);
  `);
}
