/**
 * Settings repository.
 *
 * Simple key-value store backed by the `settings` table.
 * Keys are strings; values are stored as TEXT (JSON-serialised for non-string types).
 */

import type { IDatabase } from '@/storage/types';

// ---------------------------------------------------------------------------
// Row (database column names)
// ---------------------------------------------------------------------------

export interface SettingsRow {
  key: string;
  value: string;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class SettingsRepository {
  constructor(private readonly db: IDatabase) {}

  // ---- Read ---------------------------------------------------------------

  async get(key: string): Promise<string | null> {
    const rows = await this.db.query<SettingsRow>(
      'SELECT value FROM settings WHERE key = ?;',
      [key],
    );
    return rows.length > 0 ? rows[0].value : null;
  }

  async getAll(): Promise<Record<string, string>> {
    const rows = await this.db.query<SettingsRow>('SELECT key, value FROM settings;');
    const result: Record<string, string> = {};
    for (const row of rows) {
      result[row.key] = row.value;
    }
    return result;
  }

  // ---- Write --------------------------------------------------------------

  async set(key: string, value: string): Promise<void> {
    await this.db.execute(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);',
      [key, value],
    );
  }

  async delete(key: string): Promise<void> {
    await this.db.execute('DELETE FROM settings WHERE key = ?;', [key]);
  }
}
