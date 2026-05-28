import type { IDatabase } from '@/storage/types';

export interface QueueItemRow {
  id: string;
  task_id: string;
  focus_duration: number;
  rest_duration: number;
  sort_order: number;
  created_at: number;
}

export interface QueueItem {
  id: string;
  taskId: string;
  focusDuration: number;
  restDuration: number;
  sortOrder: number;
  createdAt: number;
}

export interface CreateQueueItemData {
  id: string;
  taskId: string;
  focusDuration: number;
  restDuration: number;
  sortOrder: number;
  createdAt: number;
}

export interface UpdateQueueItemData {
  taskId?: string;
  focusDuration?: number;
  restDuration?: number;
  sortOrder?: number;
}

export class QueueRepository {
  constructor(private readonly db: IDatabase) {}

  async findById(id: string): Promise<QueueItem | null> {
    const rows = await this.db.query<QueueItemRow>(
      'SELECT * FROM queue_items WHERE id = ?;',
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async listOrdered(): Promise<QueueItem[]> {
    const rows = await this.db.query<QueueItemRow>(
      'SELECT * FROM queue_items ORDER BY sort_order ASC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  async create(data: CreateQueueItemData): Promise<QueueItem> {
    await this.db.execute(
      `INSERT INTO queue_items (id, task_id, focus_duration, rest_duration, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [data.id, data.taskId, data.focusDuration, data.restDuration, data.sortOrder, data.createdAt],
    );
    return (await this.findById(data.id))!;
  }

  async update(id: string, data: UpdateQueueItemData): Promise<QueueItem | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (data.taskId !== undefined) { sets.push('task_id = ?'); params.push(data.taskId); }
    if (data.focusDuration !== undefined) { sets.push('focus_duration = ?'); params.push(data.focusDuration); }
    if (data.restDuration !== undefined) { sets.push('rest_duration = ?'); params.push(data.restDuration); }
    if (data.sortOrder !== undefined) { sets.push('sort_order = ?'); params.push(data.sortOrder); }

    if (sets.length === 0) return this.findById(id);
    params.push(id);
    await this.db.execute(`UPDATE queue_items SET ${sets.join(', ')} WHERE id = ?;`, params);
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.db.execute('DELETE FROM queue_items WHERE id = ?;', [id]);
  }

  async deleteAll(): Promise<void> {
    await this.db.execute('DELETE FROM queue_items;');
  }

  async getMaxSortOrder(): Promise<number> {
    const rows = await this.db.query<{ max_order: number }>(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM queue_items;',
    );
    return rows[0]?.max_order ?? -1;
  }

  async bulkUpdateOrder(orderedIds: string[]): Promise<void> {
    for (let i = 0; i < orderedIds.length; i++) {
      await this.db.execute(
        'UPDATE queue_items SET sort_order = ? WHERE id = ?;',
        [i, orderedIds[i]],
      );
    }
  }

  private mapRow(row: QueueItemRow): QueueItem {
    return {
      id: row.id,
      taskId: row.task_id,
      focusDuration: row.focus_duration,
      restDuration: row.rest_duration,
      sortOrder: row.sort_order,
      createdAt: row.created_at,
    };
  }
}
