/**
 * FocusSessionService — business logic for focus session lifecycle.
 *
 * Wraps FocusSessionRepository to provide:
 * - Session creation (with auto-generated ID and timestamps)
 * - Completion with automatic duration calculation
 * - Abandonment tracking
 * - Recovery of interrupted sessions on app startup
 */

import { FocusSessionRepository } from '@/storage/repositories/focusSession.repo';
import type { FocusSession as RepoFocusSession } from '@/storage/repositories/focusSession.repo';
import { generateId } from '@/utils/id';
import type {
  FocusSession,
  CreateSessionDTO,
  UpdateSessionDTO,
} from './types';

// Re-export repository types for convenience
export type { FocusSession } from './types';

export class FocusSessionService {
  constructor(private readonly repo: FocusSessionRepository) {}

  // ===========================================================================
  // Create
  // ===========================================================================

  /**
   * Create a new focus session record.
   *
   * The session is created with status 'completed' by default.
   * Call `complete()` to finalize endTime and duration,
   * or `abandon()` to mark it as abandoned.
   */
  async create(data: CreateSessionDTO): Promise<FocusSession> {
    const now = Date.now();
    return this.repo.create({
      id: generateId(),
      taskId: data.taskId,
      startTime: data.startTime,
      endTime: null,
      duration: 0,
      type: data.type,
      status: 'completed',
      createdAt: now,
    });
  }

  // ===========================================================================
  // Complete
  // ===========================================================================

  /**
   * Mark a session as completed and record its end time and duration.
   *
   * @param id - The session ID.
   * @param endTime - Optional end time in epoch ms. Defaults to Date.now().
   * @returns The updated session.
   */
  async complete(id: string, endTime?: number): Promise<FocusSession> {
    const session = await this.repo.findById(id);
    if (!session) {
      throw new Error(`FocusSession with id '${id}' not found`);
    }

    const end = endTime ?? Date.now();
    const duration = Math.round((end - session.startTime) / 1000);

    return (await this.repo.update(id, {
      endTime: end,
      duration,
      status: 'completed',
    }))!;
  }

  // ===========================================================================
  // Abandon
  // ===========================================================================

  /**
   * Mark a session as abandoned.
   */
  async abandon(id: string): Promise<FocusSession> {
    const session = await this.repo.findById(id);
    if (!session) {
      throw new Error(`FocusSession with id '${id}' not found`);
    }
    return (await this.repo.update(id, { status: 'abandoned' }))!;
  }

  // ===========================================================================
  // Read
  // ===========================================================================

  async getById(id: string): Promise<FocusSession | null> {
    return this.repo.findById(id);
  }

  async getByTask(taskId: string): Promise<FocusSession[]> {
    return this.repo.findByTask(taskId);
  }

  async getByDateRange(start: number, end: number): Promise<FocusSession[]> {
    return this.repo.findByDateRange(start, end);
  }

  // ===========================================================================
  // Update / Delete
  // ===========================================================================

  async update(id: string, data: UpdateSessionDTO): Promise<FocusSession | null> {
    return this.repo.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  // ===========================================================================
  // Recovery
  // ===========================================================================

  /**
   * Detect and recover sessions that were interrupted (e.g. app crash).
   *
   * Finds all sessions whose status is not 'completed' and marks them
   * as 'interrupted'. Returns the list of recovered sessions.
   *
   * Should be called once during app startup.
   */
  async recoverInterruptedSessions(): Promise<FocusSession[]> {
    const all = await this.repo.listAll();
    const interrupted: FocusSession[] = [];

    for (const session of all) {
      if (session.status !== 'completed') {
        await this.repo.update(session.id, { status: 'interrupted' });
        const updated = await this.repo.findById(session.id);
        if (updated) interrupted.push(updated);
      }
    }

    return interrupted;
  }
}
