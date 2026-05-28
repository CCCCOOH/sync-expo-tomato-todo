/**
 * Task management module type definitions.
 *
 * Defines the core entity interfaces (Category, Task) and DTO types
 * used by the service layer. Aligns with the storage layer's entity
 * shapes defined in the repository modules.
 *
 * See DETAILED_DESIGN.md section 4.3.
 */

// ============================================================================
// Entity interfaces (camelCase, aligned with repository entities)
// ============================================================================

/** A task category (e.g. "Work", "Study") */
export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  sortOrder: number;
  createdAt: number;
}

/** A focus task belonging to a category */
export interface Task {
  id: string;
  categoryId: string;
  name: string;
  defaultFocusDuration: number; // seconds, default 1500 (25 min)
  defaultRestDuration: number;  // seconds, default 300 (5 min)
  isArchived: boolean;
  createdAt: number;
}

// ============================================================================
// DTOs for creating / updating categories
// ============================================================================

export interface CreateCategoryDTO {
  name: string;
  color?: string;
  icon?: string;
}

export interface UpdateCategoryDTO {
  name?: string;
  color?: string;
  icon?: string;
}

// ============================================================================
// DTOs for creating / updating tasks
// ============================================================================

export interface CreateTaskDTO {
  categoryId: string;
  name: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

export interface UpdateTaskDTO {
  name?: string;
  categoryId?: string;
  defaultFocusDuration?: number;
  defaultRestDuration?: number;
}

// ============================================================================
// Grouped task list result (used by listAll)
// ============================================================================

/** A category together with its active (non-archived) tasks */
export interface CategoryWithTasks {
  category: Category;
  tasks: Task[];
}
