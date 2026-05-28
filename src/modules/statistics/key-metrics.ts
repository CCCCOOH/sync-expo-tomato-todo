/**
 * Key metrics calculation helpers.
 *
 * Pure functions that compute streak, best day, and other derived metrics
 * from DailyStats arrays. These are used by StatsQueryService.getKeyMetrics()
 * and are also exported for standalone use.
 */

import type { DailyStats } from './types';

// ============================================================================
// Helpers
// ============================================================================

/** Return today's date as 'YYYY-MM-DD'. */
function todayStr(): string {
  return formatDate(new Date());
}

/** Return yesterday's date as 'YYYY-MM-DD'. */
function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDate(d);
}

/** Format a Date to 'YYYY-MM-DD'. */
function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Subtract one day from a 'YYYY-MM-DD' date string. */
function prevDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d - 1);
  return formatDate(date);
}

// ============================================================================
// calculateStreak
// ============================================================================

/**
 * Calculate the consecutive-day streak from today (or yesterday) backward.
 *
 * A "check-in" day is defined as a day with at least one completed focus session.
 * If neither today nor yesterday has a check-in, the streak is 0.
 *
 * @param dailyStats - Array of daily statistics, typically covering recent weeks.
 * @returns Number of consecutive check-in days.
 */
export function calculateStreak(dailyStats: DailyStats[]): number {
  // Build a Set of dates that have at least one completed session
  const checkinDates = new Set<string>();
  for (const stat of dailyStats) {
    if (stat.completedSessions > 0) {
      checkinDates.add(stat.date);
    }
  }

  const today = todayStr();
  const yesterday = yesterdayStr();

  // Determine the starting date for the streak
  let current: string | null = null;
  if (checkinDates.has(today)) {
    current = today;
  } else if (checkinDates.has(yesterday)) {
    current = yesterday;
  } else {
    return 0;
  }

  // Count consecutive days backward
  let streak = 0;
  while (current && checkinDates.has(current)) {
    streak++;
    current = prevDay(current);
  }

  return streak;
}

// ============================================================================
// findBestDay
// ============================================================================

/**
 * Find the day with the highest total focus seconds.
 *
 * @param dailyStats - Array of daily statistics.
 * @returns The best day entry, or null if the array is empty.
 */
export function findBestDay(
  dailyStats: DailyStats[],
): { date: string; seconds: number } | null {
  if (dailyStats.length === 0) return null;

  let best: { date: string; seconds: number } | null = null;

  for (const stat of dailyStats) {
    if (!best || stat.totalSeconds > best.seconds) {
      best = { date: stat.date, seconds: stat.totalSeconds };
    }
  }

  return best;
}
