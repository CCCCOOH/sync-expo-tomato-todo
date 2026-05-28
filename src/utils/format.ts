/**
 * Formatting utilities for consistent display across the app.
 *
 * These functions take raw data (timestamps, seconds, numbers) and
 * produce human-readable strings for UI display.
 */

import { formatSeconds } from './time';

const DATE_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
});

const MONTH_DAY_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
});

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/**
 * Format duration in seconds to a compact human-readable string.
 * Examples: "25分", "1小时25分", "1分30秒"
 * @param seconds - Duration in seconds
 * @returns Formatted duration string
 */
export function formatDuration(seconds: number): string {
  const absSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(absSeconds / 3600);
  const minutes = Math.floor((absSeconds % 3600) / 60);
  const secs = absSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}小时`);
  if (minutes > 0) parts.push(`${minutes}分`);
  if (secs > 0 && hours === 0) parts.push(`${secs}秒`);
  if (parts.length === 0) parts.push('0秒');

  return parts.join('');
}

/**
 * Format a timestamp to a date string (YYYY-MM-DD style for zh-CN).
 * @param timestamp - Timestamp in milliseconds
 * @returns Formatted date string (e.g., "2026/05/28")
 */
export function formatDate(timestamp: number): string {
  return DATE_FORMATTER.format(new Date(timestamp));
}

/**
 * Format a timestamp to a date and time string.
 * @param timestamp - Timestamp in milliseconds
 * @returns Formatted date-time string (e.g., "2026/05/28 14:30")
 */
export function formatDateTime(timestamp: number): string {
  return DATE_TIME_FORMATTER.format(new Date(timestamp));
}

/**
 * Format a timestamp to time only (HH:MM).
 * @param timestamp - Timestamp in milliseconds
 * @returns Formatted time string (e.g., "14:30")
 */
export function formatTime(timestamp: number): string {
  return TIME_FORMATTER.format(new Date(timestamp));
}

/**
 * Format a timestamp to month and day.
 * @param timestamp - Timestamp in milliseconds
 * @returns Formatted string (e.g., "5月28日")
 */
export function formatMonthDay(timestamp: number): string {
  return MONTH_DAY_FORMATTER.format(new Date(timestamp));
}

/**
 * Format a timestamp to a date key (YYYY-MM-DD).
 * Used as keys in daily stats maps.
 * @param timestamp - Timestamp in milliseconds
 * @returns Date string (e.g., "2026-05-28")
 */
export function toDateKey(timestamp: number): string {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Format a timestamp to a week key (YYYY-Www).
 * @param timestamp - Timestamp in milliseconds
 * @returns Week string (e.g., "2026-W22")
 */
export function toWeekKey(timestamp: number): string {
  const d = new Date(timestamp);
  // Get the ISO week number
  const firstDayOfYear = new Date(d.getFullYear(), 0, 1);
  const pastDays = (d.getTime() - firstDayOfYear.getTime()) / 86400000;
  const weekNum = Math.ceil((pastDays + firstDayOfYear.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${weekNum.toString().padStart(2, '0')}`;
}

/**
 * Get weekday name in Chinese.
 * @param timestamp - Timestamp in milliseconds
 * @returns Weekday name (e.g., "周三")
 */
export function getWeekday(timestamp: number): string {
  return WEEKDAY_NAMES[new Date(timestamp).getDay()];
}

/**
 * Format a number with proper grouping.
 * @param n - Number to format
 * @returns Formatted number string (e.g., "1,234")
 */
export function formatNumber(n: number): string {
  return n.toLocaleString('zh-CN');
}

/**
 * Format a percentage value.
 * @param value - Value between 0 and 1
 * @returns Formatted percentage (e.g., "35%")
 */
export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Format timer display (countdown style).
 * Uses the same underlying formatSeconds but is semantically separate.
 */
export { formatSeconds as formatTimer };
