/**
 * Stats Query Service.
 *
 * Provides read-only analytical queries over focus sessions, tasks, and
 * categories. Uses raw SQL via IDatabase (no ORM). All time values are in
 * seconds; database timestamps are in milliseconds.
 */

import type { IDatabase } from '@/storage/types';
import type { FocusSession, FocusSessionRow } from '@/storage/repositories/focusSession.repo';
import type {
  DailyStats,
  WeeklyStats,
  CategoryBreakdown,
  TaskBreakdown,
  KeyMetrics,
} from './types';
import { calculateStreak, findBestDay } from './key-metrics';

// ============================================================================
// Row types for joined queries
// ============================================================================

interface JoinedSessionRow extends FocusSessionRow {
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
}

// ============================================================================
// Helpers
// ============================================================================

/** Convert 'YYYY-MM-DD' to { start, end } millisecond timestamps. */
function dateToRange(date: string): { start: number; end: number } {
  const [y, m, d] = date.split('-').map(Number);
  const start = new Date(y, m - 1, d).getTime();
  const end = new Date(y, m - 1, d + 1).getTime();
  return { start, end };
}

/** Map a JoinedSessionRow (snake_case) to a FocusSession (camelCase). */
function mapRow(row: JoinedSessionRow): FocusSession {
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

/** Format a Date to 'YYYY-MM-DD'. */
function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Add N days to a 'YYYY-MM-DD' date string. */
function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return formatDate(date);
}

// ============================================================================
// StatsQueryService
// ============================================================================

export class StatsQueryService {
  constructor(private readonly db: IDatabase) {}

  // ==========================================================================
  // getDailyStats
  // ==========================================================================

  /**
   * Get statistics for a single day.
   *
   * @param date - Date string in 'YYYY-MM-DD' format.
   * @returns DailyStats with sessions and category breakdown.
   */
  async getDailyStats(date: string): Promise<DailyStats> {
    const { start, end } = dateToRange(date);

    const rows = await this.db.query<JoinedSessionRow>(
      `SELECT
        fs.id,
        fs.task_id,
        fs.start_time,
        fs.end_time,
        fs.duration,
        fs.type,
        fs.status,
        fs.created_at,
        c.id AS category_id,
        c.name AS category_name,
        c.color AS category_color
      FROM focus_sessions fs
      LEFT JOIN tasks t ON fs.task_id = t.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE fs.start_time >= ? AND fs.start_time < ?
      ORDER BY fs.start_time DESC;`,
      [start, end],
    );

    const sessions: FocusSession[] = rows.map(mapRow);

    let totalSeconds = 0;
    let completedSessions = 0;
    let abandonedSessions = 0;

    // Aggregate by category
    const categoryMap = new Map<string, CategoryBreakdown>();

    for (const row of rows) {
      const session = mapRow(row);
      const secs = session.duration;

      totalSeconds += secs;

      if (session.status === 'completed') {
        completedSessions++;
      } else {
        abandonedSessions++;
      }

      // Category breakdown (use 'Uncategorized' for sessions without category)
      const catId = row.category_id ?? '__uncategorized__';
      const catName = row.category_name ?? 'Uncategorized';
      const catColor = row.category_color ?? '#9E9E9E';

      if (!categoryMap.has(catId)) {
        categoryMap.set(catId, {
          categoryId: catId,
          categoryName: catName,
          categoryColor: catColor,
          totalSeconds: 0,
          percentage: 0,
          sessionCount: 0,
        });
      }

      const entry = categoryMap.get(catId)!;
      entry.totalSeconds += secs;
      entry.sessionCount++;
    }

    // Compute percentages
    const categoryBreakdown: CategoryBreakdown[] = [];
    for (const [, entry] of categoryMap) {
      entry.percentage =
        totalSeconds > 0
          ? Math.round((entry.totalSeconds / totalSeconds) * 10000) / 100
          : 0;
      categoryBreakdown.push(entry);
    }

    // Sort by totalSeconds descending
    categoryBreakdown.sort((a, b) => b.totalSeconds - a.totalSeconds);

    return {
      date,
      totalSeconds,
      completedSessions,
      abandonedSessions,
      sessions,
      categoryBreakdown,
    };
  }

  // ==========================================================================
  // getDailyTaskBreakdown
  // ==========================================================================

  /**
   * Get per-task breakdown for a single day.
   *
   * @param date - Date string in 'YYYY-MM-DD' format.
   * @returns Array of TaskBreakdown sorted by totalSeconds descending.
   */
  async getDailyTaskBreakdown(date: string): Promise<TaskBreakdown[]> {
    const { start, end } = dateToRange(date);

    const rows = await this.db.query<{
      task_id: string;
      task_name: string;
      category_name: string | null;
      category_color: string | null;
      total_seconds: number;
      session_count: number;
    }>(
      `SELECT
        fs.task_id,
        t.name AS task_name,
        c.name AS category_name,
        c.color AS category_color,
        SUM(fs.duration) AS total_seconds,
        COUNT(*) AS session_count
      FROM focus_sessions fs
      LEFT JOIN tasks t ON fs.task_id = t.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE fs.start_time >= ? AND fs.start_time < ? AND fs.type = 'focus'
      GROUP BY fs.task_id
      ORDER BY total_seconds DESC;`,
      [start, end],
    );

    const totalSeconds = rows.reduce((s, r) => s + r.total_seconds, 0) || 1;

    return rows.map((r) => ({
      taskId: r.task_id,
      taskName: r.task_name ?? '已删除的任务',
      categoryName: r.category_name ?? '未分类',
      categoryColor: r.category_color ?? '#9E9E9E',
      totalSeconds: r.total_seconds,
      percentage:
        Math.round((r.total_seconds / totalSeconds) * 10000) / 100,
      sessionCount: r.session_count,
    }));
  }

  // ==========================================================================
  // getWeeklyStats
  // ==========================================================================

  /**
   * Get statistics for a full week (Monday to Sunday).
   *
   * @param weekStart - Monday date in 'YYYY-MM-DD' format.
   * @returns WeeklyStats with daily breakdowns.
   */
  async getWeeklyStats(weekStart: string): Promise<WeeklyStats> {
    const daily: DailyStats[] = [];
    let totalSeconds = 0;
    let completedSessions = 0;

    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      const stats = await this.getDailyStats(date);
      daily.push(stats);
      totalSeconds += stats.totalSeconds;
      completedSessions += stats.completedSessions;
    }

    return {
      weekStart,
      daily,
      totalSeconds,
      completedSessions,
    };
  }

  // ==========================================================================
  // getTaskBreakdownInRange
  // ==========================================================================

  /**
   * Get per-task breakdown for an arbitrary time range.
   *
   * @param startMs - Start of range in epoch milliseconds.
   * @param endMs - End of range in epoch milliseconds.
   * @returns Array of TaskBreakdown sorted by totalSeconds descending.
   */
  async getTaskBreakdownInRange(
    startMs: number,
    endMs: number,
  ): Promise<TaskBreakdown[]> {
    const rows = await this.db.query<{
      task_id: string;
      task_name: string;
      category_name: string | null;
      category_color: string | null;
      total_seconds: number;
      session_count: number;
    }>(
      `SELECT
        fs.task_id,
        t.name AS task_name,
        c.name AS category_name,
        c.color AS category_color,
        SUM(fs.duration) AS total_seconds,
        COUNT(*) AS session_count
      FROM focus_sessions fs
      LEFT JOIN tasks t ON fs.task_id = t.id
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE fs.start_time >= ? AND fs.start_time < ? AND fs.type = 'focus' AND fs.status = 'completed'
      GROUP BY fs.task_id
      ORDER BY total_seconds DESC;`,
      [startMs, endMs],
    );

    const totalSeconds = rows.reduce((s, r) => s + r.total_seconds, 0) || 1;

    return rows.map((r) => ({
      taskId: r.task_id,
      taskName: r.task_name ?? '已删除的任务',
      categoryName: r.category_name ?? '未分类',
      categoryColor: r.category_color ?? '#9E9E9E',
      totalSeconds: r.total_seconds,
      percentage:
        Math.round((r.total_seconds / totalSeconds) * 10000) / 100,
      sessionCount: r.session_count,
    }));
  }

  // ==========================================================================
  // getTaskTimeInRange
  // ==========================================================================

  /**
   * Get total focus time for a specific task in a time range,
   * plus total focus time for all tasks in that range.
   */
  async getTaskTimeInRange(
    taskId: string,
    startMs: number,
    endMs: number,
  ): Promise<{ taskSeconds: number; totalSeconds: number }> {
    const rows = await this.db.query<{
      task_seconds: number;
      total_seconds: number;
    }>(
      `SELECT
        COALESCE(SUM(CASE WHEN fs.task_id = ? THEN fs.duration ELSE 0 END), 0) AS task_seconds,
        COALESCE(SUM(fs.duration), 0) AS total_seconds
      FROM focus_sessions fs
      WHERE fs.start_time >= ? AND fs.start_time < ? AND fs.type = 'focus' AND fs.status = 'completed';`,
      [taskId, startMs, endMs],
    );

    return {
      taskSeconds: rows[0]?.task_seconds ?? 0,
      totalSeconds: rows[0]?.total_seconds ?? 1,
    };
  }

  // ==========================================================================
  // getFocusHistory
  // ==========================================================================

  /**
   * Get focus session history for a specific task.
   *
   * @param taskId - The task ID.
   * @param limit - Optional maximum number of sessions to return (most recent first).
   * @returns Array of FocusSession ordered by start_time DESC.
   */
  async getFocusHistory(
    taskId: string,
    limit?: number,
  ): Promise<FocusSession[]> {
    const sql = limit
      ? `SELECT * FROM focus_sessions WHERE task_id = ? ORDER BY start_time DESC LIMIT ?;`
      : `SELECT * FROM focus_sessions WHERE task_id = ? ORDER BY start_time DESC;`;

    const params: unknown[] = limit
      ? [taskId, limit]
      : [taskId];

    const rows = await this.db.query<FocusSessionRow>(sql, params);

    return rows.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      startTime: row.start_time,
      endTime: row.end_time,
      duration: row.duration,
      type: row.type,
      status: row.status,
      createdAt: row.created_at,
    }));
  }

  // ==========================================================================
  // getKeyMetrics
  // ==========================================================================

  /**
   * Compute key performance metrics over an optional time range.
   *
   * @param range - Optional { start, end } in milliseconds. If omitted, uses all data.
   * @returns KeyMetrics including streak, daily average, and best day.
   */
  async getKeyMetrics(range?: {
    start: number;
    end: number;
  }): Promise<KeyMetrics> {
    // Build WHERE clause for the optional range
    let whereClause = '';
    const params: unknown[] = [];

    if (range) {
      whereClause = 'WHERE start_time >= ? AND start_time < ?';
      params.push(range.start, range.end);
    }

    // ---- Aggregate query: total focus seconds and completed count ----
    const aggRows = await this.db.query<{
      total_seconds: number;
      completed_count: number;
    }>(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'focus' AND status = 'completed' THEN duration ELSE 0 END), 0) AS total_seconds,
        COALESCE(SUM(CASE WHEN type = 'focus' AND status = 'completed' THEN 1 ELSE 0 END), 0) AS completed_count
      FROM focus_sessions
      ${whereClause};`,
      params,
    );

    const totalFocusSeconds = aggRows[0]?.total_seconds ?? 0;
    const totalCompletedSessions = aggRows[0]?.completed_count ?? 0;

    // ---- Daily aggregation for streak and best day ----
    // Query all completed focus sessions grouped by day
    const dailyRows = await this.db.query<{
      day_start: number;
      total_seconds: number;
      completed_count: number;
      abandoned_count: number;
    }>(
      `SELECT
        CAST(start_time / 86400000 AS INTEGER) * 86400000 AS day_start,
        SUM(duration) AS total_seconds,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN status != 'completed' THEN 1 ELSE 0 END) AS abandoned_count
      FROM focus_sessions
      ${whereClause}
      GROUP BY day_start
      ORDER BY day_start DESC;`,
      params,
    );

    // Convert to DailyStats[]
    const allDailyStats: DailyStats[] = dailyRows.map((r) => {
      const date = formatDate(new Date(r.day_start));
      return {
        date,
        totalSeconds: r.total_seconds,
        completedSessions: r.completed_count,
        abandonedSessions: r.abandoned_count,
        sessions: [], // Not populated in aggregate query
        categoryBreakdown: [],
      };
    });

    // ---- Streak ----
    const streak = calculateStreak(allDailyStats);

    // ---- Daily average ----
    const uniqueDays = allDailyStats.length;
    const dailyAverageSeconds =
      uniqueDays > 0 ? Math.round(totalFocusSeconds / uniqueDays) : 0;

    // ---- Best day ----
    const bestDay = findBestDay(allDailyStats);

    return {
      totalFocusSeconds,
      totalCompletedSessions,
      streak,
      dailyAverageSeconds,
      bestDay,
    };
  }
}
