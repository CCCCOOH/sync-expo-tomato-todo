/**
 * Tests for chart-transformers.
 *
 * Pure function tests — no database or async needed.
 */

import { toPieData, toDailyLineData } from '../chart-transformers';
import type { CategoryBreakdown, DailyStats } from '../types';

describe('chart-transformers', () => {
  // ==========================================================================
  // toPieData
  // ==========================================================================

  describe('toPieData', () => {
    it('should convert CategoryBreakdown array to PieChartData array', () => {
      const breakdowns: CategoryBreakdown[] = [
        {
          categoryId: 'cat-1',
          categoryName: 'Work',
          categoryColor: '#FF5722',
          totalSeconds: 1800,
          percentage: 60,
          sessionCount: 3,
        },
        {
          categoryId: 'cat-2',
          categoryName: 'Study',
          categoryColor: '#2196F3',
          totalSeconds: 900,
          percentage: 30,
          sessionCount: 2,
        },
        {
          categoryId: 'cat-3',
          categoryName: 'Exercise',
          categoryColor: '#4CAF50',
          totalSeconds: 300,
          percentage: 10,
          sessionCount: 1,
        },
      ];

      const result = toPieData(breakdowns);

      expect(result).toHaveLength(3);

      expect(result[0]).toEqual({
        label: 'Work',
        value: 1800,
        color: '#FF5722',
        percentage: 60,
      });

      expect(result[1]).toEqual({
        label: 'Study',
        value: 900,
        color: '#2196F3',
        percentage: 30,
      });

      expect(result[2]).toEqual({
        label: 'Exercise',
        value: 300,
        color: '#4CAF50',
        percentage: 10,
      });
    });

    it('should preserve percentage precision from input', async () => {
      const breakdowns: CategoryBreakdown[] = [
        {
          categoryId: 'cat-1',
          categoryName: 'Work',
          categoryColor: '#FF5722',
          totalSeconds: 333,
          percentage: 33.33,
          sessionCount: 1,
        },
        {
          categoryId: 'cat-2',
          categoryName: 'Study',
          categoryColor: '#2196F3',
          totalSeconds: 667,
          percentage: 66.67,
          sessionCount: 2,
        },
      ];

      const result = toPieData(breakdowns);

      expect(result[0].percentage).toBe(33.33);
      expect(result[1].percentage).toBe(66.67);
    });

    it('should return empty array for empty input', () => {
      const result = toPieData([]);
      expect(result).toEqual([]);
    });

    it('should handle a single category (100%)', () => {
      const breakdowns: CategoryBreakdown[] = [
        {
          categoryId: 'cat-1',
          categoryName: 'Work',
          categoryColor: '#FF5722',
          totalSeconds: 1500,
          percentage: 100,
          sessionCount: 1,
        },
      ];

      const result = toPieData(breakdowns);

      expect(result).toHaveLength(1);
      expect(result[0].percentage).toBe(100);
      expect(result[0].label).toBe('Work');
    });
  });

  // ==========================================================================
  // toDailyLineData
  // ==========================================================================

  describe('toDailyLineData', () => {
    it('should convert DailyStats array to LineChartDataPoint array', () => {
      const daily: DailyStats[] = [
        {
          date: '2026-06-01',
          totalSeconds: 2400,
          completedSessions: 2,
          abandonedSessions: 0,
          sessions: [],
          categoryBreakdown: [],
        },
        {
          date: '2026-06-02',
          totalSeconds: 0,
          completedSessions: 0,
          abandonedSessions: 0,
          sessions: [],
          categoryBreakdown: [],
        },
        {
          date: '2026-06-03',
          totalSeconds: 1200,
          completedSessions: 1,
          abandonedSessions: 1,
          sessions: [],
          categoryBreakdown: [],
        },
      ];

      const result = toDailyLineData(daily);

      expect(result).toHaveLength(3);

      expect(result[0]).toEqual({
        label: '06-01',
        value: 2400,
      });

      expect(result[1]).toEqual({
        label: '06-02',
        value: 0,
      });

      expect(result[2]).toEqual({
        label: '06-03',
        value: 1200,
      });
    });

    it('should format labels as MM-DD', () => {
      const daily: DailyStats[] = [
        {
          date: '2026-12-25',
          totalSeconds: 1800,
          completedSessions: 1,
          abandonedSessions: 0,
          sessions: [],
          categoryBreakdown: [],
        },
        {
          date: '2026-01-05',
          totalSeconds: 600,
          completedSessions: 1,
          abandonedSessions: 0,
          sessions: [],
          categoryBreakdown: [],
        },
      ];

      const result = toDailyLineData(daily);

      expect(result[0].label).toBe('12-25');
      expect(result[1].label).toBe('01-05');
    });

    it('should return empty array for empty input', () => {
      const result = toDailyLineData([]);
      expect(result).toEqual([]);
    });

    it('should handle a week of data (Mon-Sun)', () => {
      const weekDays: DailyStats[] = [
        '2026-06-08', // Mon
        '2026-06-09', // Tue
        '2026-06-10', // Wed
        '2026-06-11', // Thu
        '2026-06-12', // Fri
        '2026-06-13', // Sat
        '2026-06-14', // Sun
      ].map((date, i) => ({
        date,
        totalSeconds: (i + 1) * 600,
        completedSessions: i + 1,
        abandonedSessions: 0,
        sessions: [],
        categoryBreakdown: [],
      }));

      const result = toDailyLineData(weekDays);

      expect(result).toHaveLength(7);
      expect(result[0].label).toBe('06-08');
      expect(result[0].value).toBe(600);
      expect(result[6].label).toBe('06-14');
      expect(result[6].value).toBe(4200);
    });
  });
});
