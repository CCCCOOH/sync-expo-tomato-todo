/**
 * Category repository.
 *
 * Maps the `categories` table to the Category entity.
 * Boolean fields are stored as INTEGER (0/1) and mapped to boolean in JS.
 */

import type { IDatabase } from '@/storage/types';

// ---------------------------------------------------------------------------
// Row (database column names – snake_case)
// ---------------------------------------------------------------------------

export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: number;
}

// ---------------------------------------------------------------------------
// Entity (camelCase – returned to upper layers)
// ---------------------------------------------------------------------------

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  sortOrder: number;
  createdAt: number;
}

export interface CreateCategoryData {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
  createdAt: number;
}

export interface UpdateCategoryData {
  name?: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class CategoryRepository {
  constructor(private readonly db: IDatabase) {}

  // ---- Read ---------------------------------------------------------------

  async findById(id: string): Promise<Category | null> {
    const rows = await this.db.query<CategoryRow>(
      'SELECT * FROM categories WHERE id = ?;',
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async findByName(name: string): Promise<Category | null> {
    const rows = await this.db.query<CategoryRow>(
      'SELECT * FROM categories WHERE name = ? LIMIT 1;',
      [name],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async list(): Promise<Category[]> {
    const rows = await this.db.query<CategoryRow>(
      'SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC;',
    );
    return rows.map((r) => this.mapRow(r));
  }

  // ---- Write --------------------------------------------------------------

  async create(data: CreateCategoryData): Promise<Category> {
    await this.db.execute(
      `INSERT INTO categories (id, name, color, icon, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        data.id,
        data.name,
        data.color ?? '#6750A4',
        data.icon ?? 'folder',
        data.sortOrder ?? 0,
        data.createdAt,
      ],
    );
    return (await this.findById(data.id))!;
  }

  async update(id: string, data: UpdateCategoryData): Promise<Category | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      sets.push('name = ?');
      params.push(data.name);
    }
    if (data.color !== undefined) {
      sets.push('color = ?');
      params.push(data.color);
    }
    if (data.icon !== undefined) {
      sets.push('icon = ?');
      params.push(data.icon);
    }
    if (data.sortOrder !== undefined) {
      sets.push('sort_order = ?');
      params.push(data.sortOrder);
    }

    if (sets.length === 0) return this.findById(id);

    params.push(id);
    await this.db.execute(
      `UPDATE categories SET ${sets.join(', ')} WHERE id = ?;`,
      params,
    );
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.db.execute('DELETE FROM categories WHERE id = ?;', [id]);
  }

  /**
   * Reorder categories by updating sort_order for each id in the array.
   * The index in the array becomes the new sort_order value.
   */
  async reorder(ids: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      for (let i = 0; i < ids.length; i++) {
        await tx.execute('UPDATE categories SET sort_order = ? WHERE id = ?;', [
          i,
          ids[i],
        ]);
      }
    });
  }

  // ---- Helpers ------------------------------------------------------------

  private mapRow(row: CategoryRow): Category {
    return {
      id: row.id,
      name: row.name,
      color: row.color,
      icon: row.icon,
      sortOrder: row.sort_order,
      createdAt: row.created_at,
    };
  }
}
