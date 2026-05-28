/**
 * FocusSession repository.
 *
 * Maps the `focus_sessions` table to the FocusSession entity.
 */

import type { IDatabase } from '@/storage/types';

// ---------------------------------------------------------------------------
// Row (database column names – snake_case)
// ---------------------------------------------------------------------------

export interface FocusSessionRow {
  id: string;
  task_id: string;
  start_time: number;
  end_time: number | null;
  duration: number;
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  created_at: number;
}

// ---------------------------------------------------------------------------
// Entity (camelCase – returned to upper layers)
// ---------------------------------------------------------------------------

export interface FocusSession {
  id: string;
  taskId: string;
  startTime: number;
  endTime: number | null;
  duration: number; // seconds
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  createdAt: number;
}

export interface CreateFocusSessionData {
  id: string;
  taskId: string;
  startTime: number;
  endTime?: number | null;
  duration?: number;
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  createdAt: number;
}

export interface UpdateFocusSessionData {
  endTime?: number | null;
  duration?: number;
  type?: 'focus' | 'rest';
  status?: 'completed' | 'abandoned' | 'interrupted';
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FocusSessionRepository {
  constructor(private readonly db: IDatabase) {}

  // ---- Read ---------------------------------------------------------------

  async findById(id: string): Promise<FocusSession | null> {
    const rows = await this.db.query<FocusSessionRow>(
      'SELECT * FROM focus_sessions WHERE id = ?;',
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async findByTask(taskId: string): Promise<FocusSession[]> {
    const rows = await this.db.query<FocusSessionRow>(
      'SELECT * FROM focus_sessions WHERE task_id = ? ORDER BY start_time DESC;',
      [taskId],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async findByDateRange(start: number, end: number): Promise<FocusSession[]> {
    const rows = await this.db.query<FocusSessionRow>(
      'SELECT * FROM focus_sessions WHERE start_time >= ? AND start_time < ? ORDER BY start_time DESC;',
      [start, end],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async listAll(): Promise<FocusSession[]> {
    const rows = await this.db.query<FocusSessionRow>(
      'SELECT * FROM focus_sessions ORDER BY start_time DESC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  // ---- Write --------------------------------------------------------------

  async create(data: CreateFocusSessionData): Promise<FocusSession> {
    await this.db.execute(
      `INSERT INTO focus_sessions (id, task_id, start_time, end_time, duration, type, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        data.id,
        data.taskId,
        data.startTime,
        data.endTime ?? null,
        data.duration ?? 0,
        data.type,
        data.status,
        data.createdAt,
      ],
    );
    return (await this.findById(data.id))!;
  }

  async update(id: string, data: UpdateFocusSessionData): Promise<FocusSession | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (data.endTime !== undefined) {
      sets.push('end_time = ?');
      params.push(data.endTime);
    }
    if (data.duration !== undefined) {
      sets.push('duration = ?');
      params.push(data.duration);
    }
    if (data.type !== undefined) {
      sets.push('type = ?');
      params.push(data.type);
    }
    if (data.status !== undefined) {
      sets.push('status = ?');
      params.push(data.status);
    }

    if (sets.length === 0) return this.findById(id);

    params.push(id);
    await this.db.execute(
      `UPDATE focus_sessions SET ${sets.join(', ')} WHERE id = ?;`,
      params,
    );
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.db.execute('DELETE FROM focus_sessions WHERE id = ?;', [id]);
  }

  // ---- Helpers ------------------------------------------------------------

  private mapRow(row: FocusSessionRow): FocusSession {
    return {
      id: row.id,
      taskId: row.task_id,
      startTime: row.start_time,
      endTime: row.end_time,
      duration: row.duration,
      type: row.type,
      status: row.status,
      createdAt: row.created_at,
    };
  }
}
