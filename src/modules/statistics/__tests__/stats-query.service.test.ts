/**
 * Tests for StatsQueryService.
 *
 * Uses an in-memory SQLite database via createTestDatabase().
 * Covers getDailyStats, getWeeklyStats, getFocusHistory, and getKeyMetrics.
 */

import { createTestDatabase } from '@/storage/test-helpers';
import { StatsQueryService } from '../stats-query.service';
import { generateId } from '@/utils/id';
import type { IDatabase } from '@/storage/types';

// ============================================================================
// Helpers
// ============================================================================

/** Convert 'YYYY-MM-DD' to millisecond timestamp at midnight local time. */
function dateToMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

/** Get 'YYYY-MM-DD' for a date N days ago. */
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Get 'YYYY-MM-DD' for today. */
function todayStr(): string {
  return daysAgo(0);
}

describe('StatsQueryService', () => {
  let db: IDatabase;
  let service: StatsQueryService;

  beforeEach(async () => {
    db = await createTestDatabase();
    service = new StatsQueryService(db);
  });

  afterEach(async () => {
    await db.close();
  });

  // ========================================================================
  // Test data helpers
  // ========================================================================

  /** Insert a category and return its id. */
  async function insertCategory(
    name: string,
    color = '#FF5722',
  ): Promise<string> {
    const id = generateId();
    await db.execute(
      `INSERT INTO categories (id, name, color, icon, sort_order, created_at)
       VALUES (?, ?, ?, 'folder', 0, ?);`,
      [id, name, color, Date.now()],
    );
    return id;
  }

  /** Insert a task and return its id. */
  async function insertTask(
    categoryId: string,
    name: string,
  ): Promise<string> {
    const id = generateId();
    await db.execute(
      `INSERT INTO tasks (id, category_id, name, default_focus_duration, default_rest_duration, is_archived, created_at)
       VALUES (?, ?, ?, 1500, 300, 0, ?);`,
      [id, categoryId, name, Date.now()],
    );
    return id;
  }

  /** Insert a focus session and return its id. */
  async function insertSession(
    taskId: string,
    startTime: number,
    duration: number,
    status: 'completed' | 'abandoned' | 'interrupted' = 'completed',
    type: 'focus' | 'rest' = 'focus',
  ): Promise<string> {
    const id = generateId();
    const endTime =
      status === 'completed' ? startTime + duration * 1000 : null;
    await db.execute(
      `INSERT INTO focus_sessions (id, task_id, start_time, end_time, duration, type, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [id, taskId, startTime, endTime, duration, type, status, Date.now()],
    );
    return id;
  }

  // ========================================================================
  // getDailyStats
  // ========================================================================

  describe('getDailyStats', () => {
    it('should return correct daily statistics with category breakdown', async () => {
      const cat1Id = await insertCategory('Work', '#FF5722');
      const cat2Id = await insertCategory('Study', '#2196F3');
      const task1Id = await insertTask(cat1Id, 'Coding');
      const task2Id = await insertTask(cat2Id, 'Reading');

      const testDate = '2026-04-15';
      const dayStartMs = dateToMs(testDate);

      // Session 1: Work/completed, 1500s at 09:00
      await insertSession(
        task1Id,
        dayStartMs + 9 * 3600000,
        1500,
        'completed',
      );
      // Session 2: Study/completed, 600s at 10:00
      await insertSession(
        task2Id,
        dayStartMs + 10 * 3600000,
        600,
        'completed',
      );
      // Session 3: Work/abandoned, 300s at 11:00
      await insertSession(
        task1Id,
        dayStartMs + 11 * 3600000,
        300,
        'abandoned',
      );

      const result = await service.getDailyStats(testDate);

      expect(result.date).toBe(testDate);
      expect(result.totalSeconds).toBe(2400);
      expect(result.completedSessions).toBe(2);
      expect(result.abandonedSessions).toBe(1);
      expect(result.sessions).toHaveLength(3);

      // Category breakdown
      expect(result.categoryBreakdown).toHaveLength(2);

      // Work category: 1500 + 300 = 1800s, 75%
      const workBreakdown = result.categoryBreakdown.find(
        (b) => b.categoryId === cat1Id,
      );
      expect(workBreakdown).toBeDefined();
      expect(workBreakdown!.totalSeconds).toBe(1800);
      expect(workBreakdown!.percentage).toBe(75);
      expect(workBreakdown!.sessionCount).toBe(2);
      expect(workBreakdown!.categoryName).toBe('Work');
      expect(workBreakdown!.categoryColor).toBe('#FF5722');

      // Study category: 600s, 25%
      const studyBreakdown = result.categoryBreakdown.find(
        (b) => b.categoryId === cat2Id,
      );
      expect(studyBreakdown).toBeDefined();
      expect(studyBreakdown!.totalSeconds).toBe(600);
      expect(studyBreakdown!.percentage).toBe(25);
      expect(studyBreakdown!.sessionCount).toBe(1);
    });

    it('should return empty stats for a day with no sessions', async () => {
      const result = await service.getDailyStats('2026-01-01');

      expect(result.date).toBe('2026-01-01');
      expect(result.totalSeconds).toBe(0);
      expect(result.completedSessions).toBe(0);
      expect(result.abandonedSessions).toBe(0);
      expect(result.sessions).toEqual([]);
      expect(result.categoryBreakdown).toEqual([]);
    });

    it('should handle sessions with uncategorized tasks', async () => {
      // Create an "Uncategorized" category for orphan tasks
      const uncatId = await insertCategory('Uncategorized', '#9E9E9E');
      const taskId = await insertTask(uncatId, 'Orphan Task');

      const testDate = '2026-04-16';
      const dayStartMs = dateToMs(testDate);
      await insertSession(taskId, dayStartMs + 3600000, 600, 'completed');

      const result = await service.getDailyStats(testDate);

      expect(result.totalSeconds).toBe(600);
      expect(result.categoryBreakdown).toHaveLength(1);
      expect(result.categoryBreakdown[0].categoryName).toBe('Uncategorized');
      expect(result.categoryBreakdown[0].categoryColor).toBe('#9E9E9E');
    });
  });

  // ========================================================================
  // getWeeklyStats
  // ========================================================================

  describe('getWeeklyStats', () => {
    it('should return 7 days of data with correct totals', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      const weekStart = '2026-06-01'; // Monday (2026-06-01 is a Monday)

      // Insert 2 sessions on Monday and 1 session on Wednesday
      const monMs = dateToMs('2026-06-01');
      const wedMs = dateToMs('2026-06-03');

      await insertSession(taskId, monMs + 9 * 3600000, 1500, 'completed');
      await insertSession(taskId, monMs + 14 * 3600000, 900, 'completed');
      await insertSession(taskId, wedMs + 10 * 3600000, 1200, 'abandoned');

      const result = await service.getWeeklyStats(weekStart);

      expect(result.weekStart).toBe(weekStart);
      expect(result.daily).toHaveLength(7);

      // Monday: 1500 + 900 = 2400s, 2 completed
      expect(result.daily[0].date).toBe('2026-06-01');
      expect(result.daily[0].totalSeconds).toBe(2400);
      expect(result.daily[0].completedSessions).toBe(2);

      // Tuesday: 0
      expect(result.daily[1].date).toBe('2026-06-02');
      expect(result.daily[1].totalSeconds).toBe(0);

      // Wednesday: 1200s, 1 abandoned
      expect(result.daily[2].date).toBe('2026-06-03');
      expect(result.daily[2].totalSeconds).toBe(1200);
      expect(result.daily[2].abandonedSessions).toBe(1);

      // Thursday–Sunday: all 0
      for (let i = 3; i < 7; i++) {
        expect(result.daily[i].totalSeconds).toBe(0);
      }

      // Weekly totals
      expect(result.totalSeconds).toBe(3600);
      expect(result.completedSessions).toBe(2);
    });
  });

  // ========================================================================
  // getFocusHistory
  // ========================================================================

  describe('getFocusHistory', () => {
    it('should return sessions ordered by start_time DESC', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      const baseMs = dateToMs('2026-05-01');

      // Insert 3 sessions at different times
      await insertSession(taskId, baseMs + 9 * 3600000, 1500, 'completed');
      await insertSession(taskId, baseMs + 11 * 3600000, 600, 'completed');
      await insertSession(taskId, baseMs + 14 * 3600000, 900, 'abandoned');

      const result = await service.getFocusHistory(taskId);

      expect(result).toHaveLength(3);
      // Most recent first (14:00, then 11:00, then 09:00)
      expect(result[0].startTime).toBe(baseMs + 14 * 3600000);
      expect(result[1].startTime).toBe(baseMs + 11 * 3600000);
      expect(result[2].startTime).toBe(baseMs + 9 * 3600000);
    });

    it('should respect the limit parameter', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      const baseMs = dateToMs('2026-05-02');

      // Insert 5 sessions
      for (let i = 0; i < 5; i++) {
        await insertSession(
          taskId,
          baseMs + i * 3600000,
          600,
          'completed',
        );
      }

      const result = await service.getFocusHistory(taskId, 2);

      expect(result).toHaveLength(2);
      // Most recent 2
      expect(result[0].startTime).toBeGreaterThan(result[1].startTime);
    });

    it('should return empty array for task with no sessions', async () => {
      const result = await service.getFocusHistory('nonexistent-task');
      expect(result).toEqual([]);
    });
  });

  // ========================================================================
  // getKeyMetrics
  // ========================================================================

  describe('getKeyMetrics', () => {
    it('should compute total focus seconds and completed count', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      const baseMs = dateToMs('2026-06-10');

      // 3 completed focus sessions: 1500 + 900 + 600 = 3000s
      await insertSession(taskId, baseMs + 9 * 3600000, 1500, 'completed');
      await insertSession(taskId, baseMs + 11 * 3600000, 900, 'completed');
      await insertSession(taskId, baseMs + 14 * 3600000, 600, 'completed');

      // 1 abandoned (should not count toward totalFocusSeconds)
      await insertSession(taskId, baseMs + 16 * 3600000, 300, 'abandoned');

      const metrics = await service.getKeyMetrics({
        start: baseMs,
        end: baseMs + 86400000,
      });

      expect(metrics.totalFocusSeconds).toBe(3000);
      expect(metrics.totalCompletedSessions).toBe(3);
    });

    it('should find the best day correctly', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      // Day 1: 1500s
      const day1Ms = dateToMs('2026-07-01');
      await insertSession(taskId, day1Ms + 9 * 3600000, 1500, 'completed');

      // Day 2: 3000s
      const day2Ms = dateToMs('2026-07-02');
      await insertSession(taskId, day2Ms + 9 * 3600000, 1500, 'completed');
      await insertSession(taskId, day2Ms + 11 * 3600000, 1500, 'completed');

      // Day 3: 600s
      const day3Ms = dateToMs('2026-07-03');
      await insertSession(taskId, day3Ms + 10 * 3600000, 600, 'completed');

      const metrics = await service.getKeyMetrics({
        start: day1Ms,
        end: day3Ms + 86400000,
      });

      expect(metrics.bestDay).not.toBeNull();
      expect(metrics.bestDay!.date).toBe('2026-07-02');
      expect(metrics.bestDay!.seconds).toBe(3000);
    });

    it('should calculate streak from today backward', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      // Insert sessions on today and the past 4 days
      for (let i = 0; i < 5; i++) {
        const dateStr = daysAgo(i);
        const dayMs = dateToMs(dateStr);
        await insertSession(
          taskId,
          dayMs + 9 * 3600000,
          1500,
          'completed',
        );
      }

      const metrics = await service.getKeyMetrics();

      // streak should be at least 5 (today + 4 days back)
      expect(metrics.streak).toBeGreaterThanOrEqual(5);
    });

    it('should compute daily average seconds', async () => {
      const catId = await insertCategory('Work', '#FF5722');
      const taskId = await insertTask(catId, 'Coding');

      const day1Ms = dateToMs('2026-08-01');
      const day2Ms = dateToMs('2026-08-02');

      // Day 1: 1500s
      await insertSession(taskId, day1Ms + 9 * 3600000, 1500, 'completed');
      // Day 2: 500s
      await insertSession(taskId, day2Ms + 9 * 3600000, 500, 'completed');

      const metrics = await service.getKeyMetrics({
        start: day1Ms,
        end: day2Ms + 86400000,
      });

      // Average over 2 days: (1500 + 500) / 2 = 1000
      expect(metrics.dailyAverageSeconds).toBe(1000);
    });

    it('should return zero metrics when no sessions exist', async () => {
      const metrics = await service.getKeyMetrics();

      expect(metrics.totalFocusSeconds).toBe(0);
      expect(metrics.totalCompletedSessions).toBe(0);
      expect(metrics.streak).toBe(0);
      expect(metrics.dailyAverageSeconds).toBe(0);
      expect(metrics.bestDay).toBeNull();
    });
  });
});
