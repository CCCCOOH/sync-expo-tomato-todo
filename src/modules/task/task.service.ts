/**
 * Task service — business logic for focus tasks.
 *
 * Delegates CRUD operations to TaskRepository and validates
 * cross-entity constraints (e.g. category existence).
 *
 * See DETAILED_DESIGN.md section 4.3 and 4.5.
 */

import { TaskRepository } from '@/storage/repositories/task.repo';
import { CategoryRepository } from '@/storage/repositories/category.repo';
import { ValidationError } from '@/storage/types';
import { generateId } from '@/utils/id';
import type {
  Task,
  CreateTaskDTO,
  UpdateTaskDTO,
  CategoryWithTasks,
} from './types';

// ============================================================================
// Service
// ============================================================================

export class TaskService {
  private readonly taskRepo: TaskRepository;
  private readonly categoryRepo: CategoryRepository;

  constructor(
    taskRepo: TaskRepository,
    categoryRepo: CategoryRepository,
  ) {
    this.taskRepo = taskRepo;
    this.categoryRepo = categoryRepo;
  }

  // ---- Create --------------------------------------------------------------

  /**
   * Create a new task.
   *
   * @throws {ValidationError} if the given categoryId does not exist.
   */
  async create(data: CreateTaskDTO): Promise<Task> {
    // Validate category existence
    const category = await this.categoryRepo.findById(data.categoryId);
    if (!category) {
      throw new ValidationError(
        `Category with id '${data.categoryId}' not found`,
      );
    }

    // Validate name uniqueness
    const existing = await this.taskRepo.findByName(data.name);
    if (existing) {
      throw new ValidationError(`任务名称「${data.name}」已存在`);
    }

    return this.taskRepo.create({
      id: generateId(),
      categoryId: data.categoryId,
      name: data.name,
      defaultFocusDuration: data.defaultFocusDuration,
      defaultRestDuration: data.defaultRestDuration,
      createdAt: Date.now(),
    });
  }

  // ---- Update --------------------------------------------------------------

  /**
   * Update task fields.
   *
   * Idempotent — returns null if the task does not exist.
   * If categoryId is provided, validates that the category exists.
   *
   * @throws {ValidationError} if the given categoryId does not exist.
   */
  async update(id: string, data: UpdateTaskDTO): Promise<Task | null> {
    // Validate category existence when changing category
    if (data.categoryId !== undefined) {
      const category = await this.categoryRepo.findById(data.categoryId);
      if (!category) {
        throw new ValidationError(
          `Category with id '${data.categoryId}' not found`,
        );
      }
    }

    // Validate name uniqueness when changing name
    if (data.name !== undefined) {
      const existing = await this.taskRepo.findByName(data.name, id);
      if (existing) {
        throw new ValidationError(`任务名称「${data.name}」已存在`);
      }
    }

    return this.taskRepo.update(id, data);
  }

  // ---- Delete --------------------------------------------------------------

  /**
   * Delete a task. Idempotent — silently succeeds if the task does not exist.
   */
  async delete(id: string): Promise<void> {
    await this.taskRepo.delete(id);
    // Idempotent: repo.delete does not throw when id is not found.
  }

  // ---- Get by ID -----------------------------------------------------------

  async getById(id: string): Promise<Task | null> {
    return this.taskRepo.findById(id);
  }

  // ---- List by category ----------------------------------------------------

  /** Return non-archived tasks belonging to a specific category. */
  async listByCategory(categoryId: string): Promise<Task[]> {
    return this.taskRepo.findByCategory(categoryId);
  }

  // ---- List all (grouped by category) --------------------------------------

  /**
   * Return all non-archived tasks grouped by their category.
   * Categories with no active tasks are not included in the result.
   */
  async listAll(): Promise<Map<string, CategoryWithTasks>> {
    const tasks = await this.taskRepo.listAll();
    const result = new Map<string, CategoryWithTasks>();

    for (const task of tasks) {
      let entry = result.get(task.categoryId);
      if (!entry) {
        const category = await this.categoryRepo.findById(task.categoryId);
        if (category) {
          entry = { category, tasks: [] };
          result.set(task.categoryId, entry);
        }
      }
      entry?.tasks.push(task);
    }

    return result;
  }

  // ---- List archived -------------------------------------------------------

  /** Return all archived tasks. */
  async listArchived(): Promise<Task[]> {
    return this.taskRepo.listArchived();
  }

  // ---- Archive / Unarchive -------------------------------------------------

  /** Mark a task as archived. */
  async archive(id: string): Promise<void> {
    await this.taskRepo.archive(id);
  }

  /** Remove a task from the archive. */
  async unarchive(id: string): Promise<void> {
    await this.taskRepo.unarchive(id);
  }
}
