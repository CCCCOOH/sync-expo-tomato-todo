/**
 * Timer module type definitions.
 *
 * Defines the TimerState enum, FocusSession entity interface,
 * and DTO types for creating/updating focus sessions.
 */

// ============================================================================
// Timer state enum
// ============================================================================

export enum TimerState {
  IDLE = 'idle',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
}

// ============================================================================
// FocusSession entity (camelCase — aligned with repository entity)
// ============================================================================

export interface FocusSession {
  id: string;
  taskId: string;
  startTime: number; // epoch ms
  endTime: number | null; // epoch ms, null until completed
  duration: number; // seconds
  type: 'focus' | 'rest';
  status: 'completed' | 'abandoned' | 'interrupted';
  createdAt: number; // epoch ms
}

// ============================================================================
// DTOs
// ============================================================================

export interface CreateSessionDTO {
  taskId: string;
  startTime: number; // epoch ms
  type: 'focus' | 'rest';
}

export interface UpdateSessionDTO {
  endTime?: number | null;
  duration?: number;
  type?: 'focus' | 'rest';
  status?: 'completed' | 'abandoned' | 'interrupted';
}

// ============================================================================
// TimerEngine event payload
// ============================================================================

export interface TickPayload {
  remaining: number; // seconds
  elapsed: number; // seconds
}
