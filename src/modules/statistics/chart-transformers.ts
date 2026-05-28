/**
 * Chart data transformers.
 *
 * Pure functions that convert domain statistics types into chart-ready
 * data formats (pie chart, line chart). These are used by the UI layer
 * when rendering statistics visualizations.
 */

import type {
  CategoryBreakdown,
  DailyStats,
  PieChartData,
  LineChartDataPoint,
} from './types';

// ============================================================================
// toPieData
// ============================================================================

/**
 * Convert category breakdowns into pie-chart data format.
 *
 * Each breakdown entry maps to a pie slice with label, value, color, and
 * percentage. The percentage is preserved from the input breakdown.
 *
 * @param breakdowns - Array of per-category statistics.
 * @returns Array of pie chart data entries.
 */
export function toPieData(breakdowns: CategoryBreakdown[]): PieChartData[] {
  return breakdowns.map((b) => ({
    label: b.categoryName,
    value: b.totalSeconds,
    color: b.categoryColor,
    percentage: b.percentage,
  }));
}

// ============================================================================
// toDailyLineData
// ============================================================================

/**
 * Convert daily statistics into line-chart data points.
 *
 * Each day becomes a data point with a 'MM-DD' label and the total seconds
 * as the value.
 *
 * @param daily - Array of daily statistics (typically 7 for a week).
 * @returns Array of line chart data points.
 */
export function toDailyLineData(daily: DailyStats[]): LineChartDataPoint[] {
  return daily.map((d) => {
    // Extract MM-DD from 'YYYY-MM-DD' date string
    const label = d.date.slice(5); // 'MM-DD'
    return {
      label,
      value: d.totalSeconds,
    };
  });
}
