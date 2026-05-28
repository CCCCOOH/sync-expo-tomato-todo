/**
 * Statistics module type definitions.
 *
 * Defines DTOs for daily/weekly stats, category breakdowns, key metrics,
 * and chart data formats used by the StatsQueryService and UI layer.
 */

import type { FocusSession } from '@/storage/repositories/focusSession.repo';

// ============================================================================
// Daily & Weekly Stats
// ============================================================================

export interface DailyStats {
  /** Date string in 'YYYY-MM-DD' format */
  date: string;
  /** Total focus seconds for the day (completed + abandoned) */
  totalSeconds: number;
  /** Number of completed focus sessions */
  completedSessions: number;
  /** Number of abandoned/interrupted focus sessions */
  abandonedSessions: number;
  /** All focus sessions for the day */
  sessions: FocusSession[];
  /** Per-category breakdown */
  categoryBreakdown: CategoryBreakdown[];
}

export interface WeeklyStats {
  /** Monday of the week in 'YYYY-MM-DD' format */
  weekStart: string;
  /** Array of 7 DailyStats, one per day (Mon–Sun) */
  daily: DailyStats[];
  /** Total focus seconds for the week */
  totalSeconds: number;
  /** Total completed sessions for the week */
  completedSessions: number;
}

// ============================================================================
// Category Breakdown
// ============================================================================

export interface TaskBreakdown {
  taskId: string;
  taskName: string;
  categoryName: string;
  categoryColor: string;
  /** Total focus seconds for this task */
  totalSeconds: number;
  /** Percentage of total focus time (0–100) */
  percentage: number;
  /** Number of sessions for this task */
  sessionCount: number;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  /** Total focus seconds for this category */
  totalSeconds: number;
  /** Percentage of total focus time (0–100) */
  percentage: number;
  /** Number of sessions in this category */
  sessionCount: number;
}

// ============================================================================
// Key Metrics
// ============================================================================

export interface KeyMetrics {
  /** Total focus seconds (completed sessions only) */
  totalFocusSeconds: number;
  /** Total number of completed focus sessions */
  totalCompletedSessions: number;
  /** Consecutive days with at least one completed focus session */
  streak: number;
  /** Average daily focus seconds */
  dailyAverageSeconds: number;
  /** Day with the most focus seconds */
  bestDay: { date: string; seconds: number } | null;
}

// ============================================================================
// Chart Data Formats
// ============================================================================

export interface HeatmapCell {
  date: string;
  seconds: number;
  /** Intensity level 0–4 (for color mapping) */
  level: number;
}

export interface PieChartData {
  label: string;
  value: number;
  color: string;
  percentage: number;
}

export interface LineChartDataPoint {
  label: string;
  value: number;
}
