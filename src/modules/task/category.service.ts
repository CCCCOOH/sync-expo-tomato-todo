/**
 * Category service — business logic for task categories.
 *
 * Delegates CRUD operations to CategoryRepository and coordinates
 * cross-entity concerns (e.g. migrating tasks when a category is deleted).
 *
 * See DETAILED_DESIGN.md section 4.3-4.4.
 */

import type { IDatabase } from '@/storage/types';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { TaskRepository } from '@/storage/repositories/task.repo';
import { generateId } from '@/utils/id';
import type {
  Category,
  CreateCategoryDTO,
  UpdateCategoryDTO,
} from './types';

// ============================================================================
// Service
// ============================================================================

export class CategoryService {
  private readonly categoryRepo: CategoryRepository;
  private readonly taskRepo: TaskRepository | undefined;
  private readonly db: IDatabase;

  /**
   * @param categoryRepo - Category data access
   * @param taskRepo      - Task data access (required for delete with migration)
   */
  constructor(
    categoryRepo: CategoryRepository,
    taskRepo?: TaskRepository,
  ) {
    this.categoryRepo = categoryRepo;
    this.taskRepo = taskRepo;
    // Obtain the shared IDatabase instance via the repository so that the
    // delete method can orchestrate a transaction spanning both repos.
    // Both repos are wired with the same IDatabase instance.
    this.db = (categoryRepo as unknown as { db: IDatabase }).db;
  }

  // ---- Create --------------------------------------------------------------

  /**
   * Create a new category with optional color and icon.
   * Defaults: color = '#6750A4', icon = 'folder'.
   */
  async create(data: CreateCategoryDTO): Promise<Category> {
    return this.categoryRepo.create({
      id: generateId(),
      name: data.name,
      color: data.color,
      icon: data.icon,
      sortOrder: 0,
      createdAt: Date.now(),
    });
  }

  // ---- Update --------------------------------------------------------------

  /**
   * Update category fields. Idempotent — returns null if the category
   * does not exist.
   */
  async update(id: string, data: UpdateCategoryDTO): Promise<Category | null> {
    return this.categoryRepo.update(id, data);
  }

  // ---- Delete (with task migration) ----------------------------------------

  /**
   * Delete a category and migrate all its tasks to an "未分类"
   * (Uncategorized) category. If "未分类" does not exist it is created
   * automatically. The entire operation runs in a single transaction.
   */
  async delete(id: string): Promise<void> {
    // If no taskRepo was provided, fall back to a simple category delete.
    if (!this.taskRepo) {
      await this.categoryRepo.delete(id);
      return;
    }

    await this.db.transaction(async () => {
      // 1. Find or create the "未分類" catch-all category
      let uncategorized = await this.categoryRepo.findByName('未分类');
      if (!uncategorized) {
        uncategorized = await this.categoryRepo.create({
          id: generateId(),
          name: '未分类',
          color: '#6750A4',
          icon: 'folder',
          sortOrder: 999,
          createdAt: Date.now(),
        });
      }

      // 2. Migrate all non-archived tasks belonging to the deleted category
      const tasks = await this.taskRepo!.findByCategory(id);
      for (const task of tasks) {
        await this.taskRepo!.update(task.id, { categoryId: uncategorized.id });
      }

      // 3. Delete the (now orphaned) category
      await this.categoryRepo.delete(id);
    });
  }

  // ---- List ----------------------------------------------------------------

  /** Return all categories ordered by sortOrder ASC, then createdAt ASC. */
  async list(): Promise<Category[]> {
    return this.categoryRepo.list();
  }

  // ---- Reorder -------------------------------------------------------------

  /**
   * Batch-update sortOrder for the given category IDs.
   * The index in the array becomes the new sortOrder value.
   */
  async reorder(ids: string[]): Promise<void> {
    await this.categoryRepo.reorder(ids);
  }
}
