import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Dimensions } from 'react-native';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { Loading } from '@/components/ui';
import { useTheme } from '@/theme/ThemeContext';
import { initDatabase } from '@/storage/database';
import { StatsQueryService } from '@/modules/statistics/stats-query.service';
import type { DailyStats, KeyMetrics, CategoryBreakdown, PieChartData, LineChartDataPoint, TaskBreakdown } from '@/modules/statistics/types';

const CHART_WIDTH = Dimensions.get('window').width - 64;

const PIE_COLORS = ['#D0BCFF', '#F2B8B5', '#EFB8C8', '#A1D68A', '#87CEEB', '#FFB870', '#4DD0C8', '#CCC2DC'];

function formatMinutes(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDayStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function PieChart({ data, size = 160, bgColor }: { data: PieChartData[]; size?: number; bgColor: string }) {
  const radius = size / 2 - 4;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;

  return (
    <View className="items-center">
      <Svg width={size} height={size}>
        {data.map((slice, i) => {
          const angle = (slice.value / total) * 360;
          const startAngle = i === 0 ? -90 : -90 + data.slice(0, i).reduce((s, d) => s + (d.value / total) * 360, 0);
          return (
            <G key={i}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={20}
                strokeDasharray={`${(angle / 360) * 2 * Math.PI * radius} ${2 * Math.PI * radius}`}
                transform={`rotate(${startAngle} ${size / 2} ${size / 2})`}
                origin={`${size / 2}, ${size / 2}`}
              />
            </G>
          );
        })}
        <Circle cx={size / 2} cy={size / 2} r={radius - 12} fill={bgColor} />
      </Svg>
    </View>
  );
}

function BarChart({ data, color, width = CHART_WIDTH, height = 160 }: { data: LineChartDataPoint[]; color: string; width?: number; height?: number }) {
  if (data.length === 0) return null;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const barW = Math.max((width - 16) / data.length - 8, 6);
  const chartH = height - 30;

  return (
    <Svg width={width} height={height}>
      {data.map((d, i) => {
        const barH = (d.value / maxVal) * chartH;
        const x = 8 + i * (barW + 8);
        const y = chartH - barH;
        return (
          <G key={i}>
            <Rect x={x} y={y} width={barW} height={barH} fill={color} rx={4} opacity={0.8} />
            <SvgText x={x + barW / 2} y={height - 4} fill={color} fontSize={9} textAnchor="middle" opacity={0.6}>
              {d.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

/** Convert TaskBreakdown[] to PieChartData[] with consistent colors */
function toPieData(breakdown: TaskBreakdown[]): PieChartData[] {
  return breakdown.map((t, i) => ({
    label: t.taskName,
    value: t.totalSeconds,
    color: PIE_COLORS[i % PIE_COLORS.length],
    percentage: t.percentage,
  }));
}

export default function StatsPage() {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<KeyMetrics | null>(null);
  const [lineData, setLineData] = useState<LineChartDataPoint[]>([]);

  // Time-range pie chart data
  const [todayPie, setTodayPie] = useState<PieChartData[]>([]);
  const [weekPie, setWeekPie] = useState<PieChartData[]>([]);
  const [monthPie, setMonthPie] = useState<PieChartData[]>([]);
  const [yearPie, setYearPie] = useState<PieChartData[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const db = await initDatabase('syncodo.db');
        const statsService = new StatsQueryService(db);

        const m = await statsService.getKeyMetrics();
        setMetrics(m);

        const now = new Date();

        // ---- Today ----
        const todayStart = getDayStart(now);
        const todayEnd = getDayStart(new Date(now.getTime() + 86400000));
        const todayBreakdown = await statsService.getTaskBreakdownInRange(todayStart.getTime(), todayEnd.getTime());
        if (todayBreakdown.length > 0) setTodayPie(toPieData(todayBreakdown));

        // ---- This week (Mon-Sun) ----
        const dayOfWeek = now.getDay();
        const monday = new Date(now);
        monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        const weekStart = getDayStart(monday);
        const weekEnd = new Date(weekStart.getTime() + 7 * 86400000);
        const weekBreakdown = await statsService.getTaskBreakdownInRange(weekStart.getTime(), weekEnd.getTime());
        if (weekBreakdown.length > 0) setWeekPie(toPieData(weekBreakdown));

        // ---- This month ----
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        const monthBreakdown = await statsService.getTaskBreakdownInRange(monthStart.getTime(), monthEnd.getTime());
        if (monthBreakdown.length > 0) setMonthPie(toPieData(monthBreakdown));

        // ---- This year ----
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const yearEnd = new Date(now.getFullYear() + 1, 0, 1);
        const yearBreakdown = await statsService.getTaskBreakdownInRange(yearStart.getTime(), yearEnd.getTime());
        if (yearBreakdown.length > 0) setYearPie(toPieData(yearBreakdown));

        // ---- Weekly bar chart ----
        const weekStartStr = formatDateStr(monday);
        const weekly = await statsService.getWeeklyStats(weekStartStr);
        const dayLabels = ['一', '二', '三', '四', '五', '六', '日'];
        setLineData(
          weekly.daily.map((d, i) => ({
            label: dayLabels[i],
            value: d.totalSeconds,
          }))
        );
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loading />;

  const hasData = metrics && metrics.totalFocusSeconds > 0;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <Text className="text-headline-sm mb-4" style={{ color: colors.onSurface }}>专注统计</Text>

      {/* Key metric cards */}
      <View className="flex-row flex-wrap gap-3 mb-6">
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>总专注时长</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>
            {hasData ? formatMinutes(metrics!.totalFocusSeconds) : '0m'}
          </Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>完成次数</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>
            {metrics?.totalCompletedSessions ?? 0}
          </Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>连续打卡</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>
            {metrics?.streak ?? 0}天
          </Text>
        </View>
        <View className="rounded-xl p-4 flex-1 min-w-[45%] border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-label-md mb-2" style={{ color: colors.onSurfaceVariant }}>日均专注</Text>
          <Text className="text-title-lg" style={{ color: colors.primary }}>
            {hasData ? formatMinutes(metrics!.dailyAverageSeconds) : '0m'}
          </Text>
        </View>
      </View>

      {/* Time-range pie charts */}
      <PieSection title="今日任务占比" data={todayPie} bgColor={colors.surfaceContainerHigh} emptyText="今日暂无专注记录" colors={colors} />
      <PieSection title="本周任务占比" data={weekPie} bgColor={colors.surfaceContainerHigh} emptyText="本周暂无专注记录" colors={colors} />
      <PieSection title="本月任务占比" data={monthPie} bgColor={colors.surfaceContainerHigh} emptyText="本月暂无专注记录" colors={colors} />
      <PieSection title="本年任务占比" data={yearPie} bgColor={colors.surfaceContainerHigh} emptyText="本年暂无专注记录" colors={colors} />

      {/* Bar chart section */}
      <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
        <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>近7天趋势</Text>
        {lineData.length > 0 ? (
          <BarChart data={lineData} color={colors.primary} />
        ) : (
          <View className="py-8 items-center">
            <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>
              完成一周专注后，这里会显示趋势图
            </Text>
          </View>
        )}
      </View>

      {/* Best day highlight */}
      {metrics?.bestDay && (
        <View className="rounded-xl p-4 border" style={{ backgroundColor: colors.surfaceContainerHigh, borderColor: colors.outlineVariant }}>
          <Text className="text-title-sm mb-2" style={{ color: colors.onSurface }}>最佳表现日</Text>
          <Text className="text-headline-sm" style={{ color: colors.primary }}>
            {formatMinutes(metrics.bestDay.seconds)}
          </Text>
          <Text className="text-body-sm mt-1" style={{ color: colors.onSurfaceVariant }}>
            {metrics.bestDay.date}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function PieSection({ title, data, bgColor, emptyText, colors }: { title: string; data: PieChartData[]; bgColor: string; emptyText: string; colors: any }) {
  return (
    <View className="rounded-xl p-4 mb-4 border" style={{ backgroundColor: bgColor, borderColor: colors.outlineVariant }}>
      <Text className="text-title-sm mb-4" style={{ color: colors.onSurface }}>{title}</Text>
      {data.length > 0 ? (
        <View>
          <PieChart data={data} bgColor={bgColor} />
          <View className="mt-4">
            {data.map((d, i) => (
              <View key={i} className="flex-row items-center mb-2">
                <View className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: d.color }} />
                <Text className="text-body-md flex-1" style={{ color: colors.onSurface }} numberOfLines={1}>
                  {d.label}
                </Text>
                <Text className="text-body-sm" style={{ color: colors.onSurfaceVariant }}>
                  {d.percentage}%
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View className="py-8 items-center">
          <Text className="text-body-md" style={{ color: colors.onSurfaceVariant }}>{emptyText}</Text>
        </View>
      )}
    </View>
  );
}
