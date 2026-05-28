/**
 * Task repository.
 *
 * Maps the `tasks` table to the Task entity.
 * Boolean fields (is_archived) are stored as INTEGER (0/1).
 */

import type { IDatabase } from '@/storage/types';

// ---------------------------------------------------------------------------
// Row (database column names – snake_case)
// ---------------------------------------------------------------------------

export interface TaskRow {
  id: string;
  category_id: string;
  name: string;
  default_focus_duration: number;
  default_rest_duration: number;
  is_archived: number;
  created_at: number;
}

// ---------------------------------------------------------------------------
// Entity (camelCase – returned to upper layers)
// ---------------------------------------------------------------------------

export interface Task {
  id: string;
  categoryId: string;
  name: string;
  defaultFocusDuration: number; // seconds
  defaultRestDuration: number;  // seconds
  isArchived: boolean;
  createdAt: number;
}

export interface CreateTaskData {
  id: string;
  categoryId: string;
  name: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
  createdAt: number;
}

export interface UpdateTaskData {
  name?: string;
  categoryId?: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class TaskRepository {
  constructor(private readonly db: IDatabase) {}

  // ---- Read ---------------------------------------------------------------

  async findById(id: string): Promise<Task | null> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE id = ?;',
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async findByCategory(categoryId: string): Promise<Task[]> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE category_id = ? AND is_archived = 0 ORDER BY created_at DESC;',
      [categoryId],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async listAll(): Promise<Task[]> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE is_archived = 0 ORDER BY created_at DESC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  async findByName(name: string, excludeId?: string): Promise<Task | null> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE LOWER(name) = LOWER(?) AND is_archived = 0' +
        (excludeId ? ' AND id != ?' : '') +
        ' LIMIT 1;',
      excludeId ? [name, excludeId] : [name],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async listArchived(): Promise<Task[]> {
    const rows = await this.db.query<TaskRow>(
      'SELECT * FROM tasks WHERE is_archived = 1 ORDER BY created_at DESC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  // ---- Write --------------------------------------------------------------

  async create(data: CreateTaskData): Promise<Task> {
    await this.db.execute(
      `INSERT INTO tasks (id, category_id, name, default_focus_duration, default_rest_duration, is_archived, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?);`,
      [
        data.id,
        data.categoryId,
        data.name,
        data.defaultFocusDuration ?? 1500,
        data.defaultRestDuration ?? 300,
        data.createdAt,
      ],
    );
    return (await this.findById(data.id))!;
  }

  async update(id: string, data: UpdateTaskData): Promise<Task | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      sets.push('name = ?');
      params.push(data.name);
    }
    if (data.categoryId !== undefined) {
      sets.push('category_id = ?');
      params.push(data.categoryId);
    }
    if (data.defaultFocusDuration !== undefined) {
      sets.push('default_focus_duration = ?');
      params.push(data.defaultFocusDuration);
    }
    if (data.defaultRestDuration !== undefined) {
      sets.push('default_rest_duration = ?');
      params.push(data.defaultRestDuration);
    }

    if (sets.length === 0) return this.findById(id);

    params.push(id);
    await this.db.execute(
      `UPDATE tasks SET ${sets.join(', ')} WHERE id = ?;`,
      params,
    );
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.db.execute('DELETE FROM tasks WHERE id = ?;', [id]);
  }

  async archive(id: string): Promise<void> {
    await this.db.execute('UPDATE tasks SET is_archived = 1 WHERE id = ?;', [id]);
  }

  async unarchive(id: string): Promise<void> {
    await this.db.execute('UPDATE tasks SET is_archived = 0 WHERE id = ?;', [id]);
  }

  // ---- Helpers ------------------------------------------------------------

  private mapRow(row: TaskRow): Task {
    return {
      id: row.id,
      categoryId: row.category_id,
      name: row.name,
      defaultFocusDuration: row.default_focus_duration,
      defaultRestDuration: row.default_rest_duration,
      isArchived: row.is_archived === 1,
      createdAt: row.created_at,
    };
  }
}
