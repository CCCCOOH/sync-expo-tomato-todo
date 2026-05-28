/**
 * Tests for key-metrics helpers.
 *
 * Pure function tests for calculateStreak and findBestDay.
 */

import { calculateStreak, findBestDay } from '../key-metrics';
import type { DailyStats } from '../types';

// ============================================================================
// Helpers
// ============================================================================

/** Get 'YYYY-MM-DD' for a date N days ago. */
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Get 'YYYY-MM-DD' for a date N days in the future. */
function daysFromNow(n: number): string {
  return daysAgo(-n);
}

/** Create a minimal DailyStats entry. */
function makeDailyStats(
  date: string,
  totalSeconds: number,
  completedSessions = 1,
): DailyStats {
  return {
    date,
    totalSeconds,
    completedSessions,
    abandonedSessions: 0,
    sessions: [],
    categoryBreakdown: [],
  };
}

// ============================================================================
// calculateStreak
// ============================================================================

describe('calculateStreak', () => {
  it('should return 5 for 5 consecutive days of check-ins', () => {
    const stats: DailyStats[] = [];
    // 5 consecutive days ending at today
    for (let i = 0; i < 5; i++) {
      stats.push(makeDailyStats(daysAgo(i), 1500));
    }

    const streak = calculateStreak(stats);
    expect(streak).toBe(5);
  });

  it('should return 0 when the streak is interrupted by 1 day', () => {
    // Most recent check-in is 2 days ago (yesterday has no data)
    // This means today has no check-in AND yesterday has no check-in
    const stats: DailyStats[] = [
      makeDailyStats(daysAgo(2), 1500), // day before yesterday
      makeDailyStats(daysAgo(3), 1500),
      makeDailyStats(daysAgo(4), 1500),
    ];

    const streak = calculateStreak(stats);
    expect(streak).toBe(0);
  });

  it('should count streak from yesterday when today has no check-in', () => {
    // Yesterday and 4 days before have data, today does not
    const stats: DailyStats[] = [];
    for (let i = 1; i < 5; i++) {
      stats.push(makeDailyStats(daysAgo(i), 1500));
    }

    const streak = calculateStreak(stats);
    expect(streak).toBe(4);
  });

  it('should return 1 when only today has a check-in', () => {
    const stats: DailyStats[] = [makeDailyStats(daysAgo(0), 1500)];

    const streak = calculateStreak(stats);
    expect(streak).toBe(1);
  });

  it('should return 0 for empty stats', () => {
    const streak = calculateStreak([]);
    expect(streak).toBe(0);
  });

  it('should stop at the first gap in the middle of data', () => {
    // Days: today, day-1, [gap at day-2], day-3, day-4
    const stats: DailyStats[] = [
      makeDailyStats(daysAgo(0), 1500),
      makeDailyStats(daysAgo(1), 1500),
      // day-2 is missing
      makeDailyStats(daysAgo(3), 1500),
      makeDailyStats(daysAgo(4), 1500),
    ];

    const streak = calculateStreak(stats);
    // Today and day-1 are consecutive = 2
    expect(streak).toBe(2);
  });

  it('should treat days with 0 completed sessions as no check-in', () => {
    const stats: DailyStats[] = [
      makeDailyStats(daysAgo(0), 1500, 2), // today has check-ins
      {
        ...makeDailyStats(daysAgo(1), 300, 0), // yesterday: no completed sessions
      },
      makeDailyStats(daysAgo(2), 1500, 1),
    ];

    const streak = calculateStreak(stats);
    // Only today counts because yesterday has 0 completed sessions
    expect(streak).toBe(1);
  });
});

// ============================================================================
// findBestDay
// ============================================================================

describe('findBestDay', () => {
  it('should return the day with the most seconds', () => {
    const stats: DailyStats[] = [
      makeDailyStats('2026-06-01', 1500),
      makeDailyStats('2026-06-02', 3000),
      makeDailyStats('2026-06-03', 600),
    ];

    const result = findBestDay(stats);
    expect(result).not.toBeNull();
    expect(result!.date).toBe('2026-06-02');
    expect(result!.seconds).toBe(3000);
  });

  it('should return the first day when multiple days have the same max value', () => {
    const stats: DailyStats[] = [
      makeDailyStats('2026-06-01', 1500),
      makeDailyStats('2026-06-02', 3000),
      makeDailyStats('2026-06-03', 3000),
    ];

    const result = findBestDay(stats);
    expect(result).not.toBeNull();
    // Should return the first one encountered (June 2)
    expect(result!.date).toBe('2026-06-02');
  });

  it('should return null for empty array', () => {
    const result = findBestDay([]);
    expect(result).toBeNull();
  });

  it('should return the only entry for a single-day array', () => {
    const stats: DailyStats[] = [makeDailyStats('2026-06-15', 900)];

    const result = findBestDay(stats);
    expect(result).not.toBeNull();
    expect(result!.date).toBe('2026-06-15');
    expect(result!.seconds).toBe(900);
  });

  it('should handle zero seconds', () => {
    const stats: DailyStats[] = [
      makeDailyStats('2026-06-01', 0),
      makeDailyStats('2026-06-02', 0),
    ];

    const result = findBestDay(stats);
    expect(result).not.toBeNull();
    expect(result!.seconds).toBe(0);
  });
});
