/**
 * Encouragement repository.
 *
 * Maps the `encouragements` table to the Encouragement entity.
 * Boolean fields (is_builtin) are stored as INTEGER (0/1).
 */

import type { IDatabase } from '@/storage/types';

// ---------------------------------------------------------------------------
// Row (database column names – snake_case)
// ---------------------------------------------------------------------------

export interface EncouragementRow {
  id: string;
  text: string;
  is_builtin: number;
  created_at: number;
}

// ---------------------------------------------------------------------------
// Entity (camelCase – returned to upper layers)
// ---------------------------------------------------------------------------

export interface Encouragement {
  id: string;
  text: string;
  isBuiltin: boolean;
  createdAt: number;
}

export interface CreateEncouragementData {
  id: string;
  text: string;
  isBuiltin?: boolean;
  createdAt: number;
}

export interface UpdateEncouragementData {
  text?: string;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class EncouragementRepository {
  constructor(private readonly db: IDatabase) {}

  // ---- Read ---------------------------------------------------------------

  async findById(id: string): Promise<Encouragement | null> {
    const rows = await this.db.query<EncouragementRow>(
      'SELECT * FROM encouragements WHERE id = ?;',
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async listAll(): Promise<Encouragement[]> {
    const rows = await this.db.query<EncouragementRow>(
      'SELECT * FROM encouragements ORDER BY created_at ASC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  async listBuiltin(): Promise<Encouragement[]> {
    const rows = await this.db.query<EncouragementRow>(
      'SELECT * FROM encouragements WHERE is_builtin = 1 ORDER BY created_at ASC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  async listCustom(): Promise<Encouragement[]> {
    const rows = await this.db.query<EncouragementRow>(
      'SELECT * FROM encouragements WHERE is_builtin = 0 ORDER BY created_at ASC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  // ---- Write --------------------------------------------------------------

  async create(data: CreateEncouragementData): Promise<Encouragement> {
    await this.db.execute(
      `INSERT INTO encouragements (id, text, is_builtin, created_at)
       VALUES (?, ?, ?, ?);`,
      [data.id, data.text, data.isBuiltin ? 1 : 0, data.createdAt],
    );
    return (await this.findById(data.id))!;
  }

  async update(id: string, data: UpdateEncouragementData): Promise<Encouragement | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (data.text !== undefined) {
      sets.push('text = ?');
      params.push(data.text);
    }

    if (sets.length === 0) return this.findById(id);

    params.push(id);
    await this.db.execute(
      `UPDATE encouragements SET ${sets.join(', ')} WHERE id = ?;`,
      params,
    );
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.db.execute('DELETE FROM encouragements WHERE id = ?;', [id]);
  }

  // ---- Helpers ------------------------------------------------------------

  private mapRow(row: EncouragementRow): Encouragement {
    return {
      id: row.id,
      text: row.text,
      isBuiltin: row.is_builtin === 1,
      createdAt: row.created_at,
    };
  }
}
