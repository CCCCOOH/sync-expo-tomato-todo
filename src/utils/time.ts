/**
 * Time calculation and date manipulation utilities.
 *
 * All timestamps are stored as milliseconds since epoch (Unix timestamp).
 * All durations are in seconds for consistency with the data model.
 */

/** One second in milliseconds */
const SECOND_MS = 1000;
/** One minute in seconds */
const MINUTE_SEC = 60;
/** One hour in seconds */
const HOUR_SEC = 3600;
/** One day in milliseconds */
const DAY_MS = 86400000;

/**
 * Format seconds into a human-readable MM:SS or HH:MM:SS string.
 * @param totalSeconds - Total seconds to format
 * @returns Formatted time string (e.g., "25:30" or "1:15:45")
 */
export function formatSeconds(totalSeconds: number): string {
  const absSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(absSeconds / HOUR_SEC);
  const minutes = Math.floor((absSeconds % HOUR_SEC) / MINUTE_SEC);
  const seconds = absSeconds % MINUTE_SEC;

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Get the start and end timestamps for a given date range.
 * @param range - The type of date range
 * @param date - Reference date (defaults to now)
 * @param customStart - Custom start date (required for 'custom' range)
 * @param customEnd - Custom end date (required for 'custom' range)
 * @returns Object with start and end timestamps in milliseconds
 */
export function getDateRange(
  range: 'day' | 'week' | 'month' | 'year' | 'all' | 'custom',
  date: Date = new Date(),
  customStart?: Date,
  customEnd?: Date,
): { start: number; end: number } {
  const now = date.getTime();

  switch (range) {
    case 'day': {
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
      const end = start + DAY_MS;
      return { start, end };
    }
    case 'week': {
      const dayOfWeek = date.getDay();
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - dayOfWeek).getTime();
      const end = start + 7 * DAY_MS;
      return { start, end };
    }
    case 'month': {
      const start = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime();
      return { start, end };
    }
    case 'year': {
      const start = new Date(date.getFullYear(), 0, 1).getTime();
      const end = new Date(date.getFullYear() + 1, 0, 1).getTime();
      return { start, end };
    }
    case 'all':
      return { start: 0, end: now };
    case 'custom':
      if (!customStart || !customEnd) {
        throw new Error('customStart and customEnd are required for custom date range');
      }
      return { start: customStart.getTime(), end: customEnd.getTime() };
  }
}

/**
 * Extract the date-only timestamp (midnight) from a Date or timestamp.
 * Returns a timestamp in milliseconds at 00:00:00.000 local time.
 * @param input - Date object or timestamp in milliseconds
 * @returns Timestamp at midnight local time
 */
export function dateOnly(input: Date | number): number {
  const d = input instanceof Date ? input : new Date(input);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * Get current timestamp in milliseconds.
 * Convenience wrapper for Date.now() for testing/mocking.
 */
export function now(): number {
  return Date.now();
}

/**
 * Convert seconds to milliseconds.
 */
export function secondsToMs(seconds: number): number {
  return seconds * SECOND_MS;
}

/**
 * Convert milliseconds to seconds (floored).
 */
export function msToSeconds(ms: number): number {
  return Math.floor(ms / SECOND_MS);
}

/**
 * Calculate the number of days between two timestamps.
 */
export function daysBetween(start: number, end: number): number {
  return Math.floor((dateOnly(end) - dateOnly(start)) / DAY_MS);
}

/**
 * Check if two dates are on the same calendar day.
 */
export function isSameDay(a: number, b: number): boolean {
  return dateOnly(a) === dateOnly(b);
}

/**
 * Get the start of today (midnight) as a timestamp.
 */
export function startOfToday(): number {
  return dateOnly(new Date());
}

/**
 * Get the start of yesterday (midnight) as a timestamp.
 */
export function startOfYesterday(): number {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateOnly(d);
}
