/**
 * StatsChart — Pure SVG chart components for learning statistics.
 * Includes bar chart and activity calendar (GitHub-style heatmap).
 */

import { useMemo } from 'react';
import { getLocalDateKey } from '../../utils/localDate';

/* ---------- Bar Chart ---------- */

export interface BarChartData {
  readonly label: string;
  readonly value: number;
  readonly color?: string;
}

interface BarChartProps {
  readonly data: readonly BarChartData[];
  readonly width?: number;
  readonly height?: number;
  readonly maxValue?: number;
}

const DEFAULT_BAR_COLOR = 'var(--color-academy-primary)';
const BAR_GAP = 4;
const LABEL_HEIGHT = 20;
const CHART_PADDING = 10;

export function BarChart({
  data,
  width = 300,
  height = 180,
  maxValue,
}: BarChartProps) {
  const chartHeight = height - LABEL_HEIGHT - CHART_PADDING;
  const maxVal = maxValue ?? Math.max(...data.map((d) => d.value), 1);
  const barWidth = data.length > 0
    ? (width - CHART_PADDING * 2 - BAR_GAP * (data.length - 1)) / data.length
    : 0;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img">
      {data.map((item, i) => {
        const barHeight = maxVal > 0 ? (item.value / maxVal) * chartHeight : 0;
        const x = CHART_PADDING + i * (barWidth + BAR_GAP);
        const y = CHART_PADDING + chartHeight - barHeight;

        return (
          <g key={item.label}>
            <rect
              x={x}
              y={y}
              width={Math.max(barWidth, 2)}
              height={Math.max(barHeight, 1)}
              rx={2}
              fill={item.color ?? DEFAULT_BAR_COLOR}
              opacity={0.85}
            />
            <text
              x={x + barWidth / 2}
              y={height - 4}
              textAnchor="middle"
              fill="var(--color-academy-muted)"
              fontSize={9}
            >
              {item.label}
            </text>
            {item.value > 0 && (
              <text
                x={x + barWidth / 2}
                y={y - 4}
                textAnchor="middle"
                fill="var(--color-academy-text)"
                fontSize={9}
              >
                {item.value}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Accuracy Bar ---------- */

interface AccuracyBarProps {
  readonly label: string;
  readonly accuracy: number;
  readonly total: number;
  readonly color?: string;
}

export function AccuracyBar({ label, accuracy, total, color }: AccuracyBarProps) {
  const percentage = Math.round(accuracy * 100);
  const fillColor = color ?? (percentage >= 80 ? 'var(--color-academy-success)' : percentage >= 60 ? '#f59e0b' : 'var(--color-academy-error, #ef4444)');

  return (
    <div className="flex items-center gap-3">
      <span
        className="w-20 text-xs font-medium shrink-0 truncate"
        style={{ color: 'var(--color-academy-muted)' }}
      >
        {label}
      </span>
      <div
        className="flex-1 h-2 rounded-full overflow-hidden"
        style={{ backgroundColor: 'rgba(15, 52, 96, 0.6)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%`, backgroundColor: fillColor }}
        />
      </div>
      <span
        className="text-xs w-12 text-right shrink-0"
        style={{ color: 'var(--color-academy-muted)' }}
      >
        {percentage}%
      </span>
      <span
        className="text-[10px] w-10 text-right shrink-0"
        style={{ color: 'rgba(160, 160, 176, 0.6)' }}
      >
        ({total})
      </span>
    </div>
  );
}

/* ---------- Activity Calendar (GitHub-style heatmap) ---------- */

interface ActivityCalendarProps {
  /** Map of date string (YYYY-MM-DD) to activity count. */
  readonly activityMap: ReadonlyMap<string, number>;
  readonly weeks?: number;
  /** Changes when the local calendar day rolls over, forcing a fresh range. */
  readonly todayKey?: string;
}

const CELL_SIZE = 12;
const CELL_GAP = 2;
const HEAT_COLORS = [
  'rgba(26, 26, 46, 0.6)',
  'rgba(226, 179, 64, 0.2)',
  'rgba(226, 179, 64, 0.4)',
  'rgba(226, 179, 64, 0.6)',
  'rgba(226, 179, 64, 0.85)',
] as const;

function getHeatColor(count: number, maxCount: number): string {
  if (count === 0) return HEAT_COLORS[0];
  if (maxCount === 0) return HEAT_COLORS[0];
  const ratio = count / maxCount;
  if (ratio > 0.75) return HEAT_COLORS[4];
  if (ratio > 0.5) return HEAT_COLORS[3];
  if (ratio > 0.25) return HEAT_COLORS[2];
  return HEAT_COLORS[1];
}

export function ActivityCalendar({ activityMap, weeks = 12, todayKey }: ActivityCalendarProps) {
  const calendarData = useMemo(() => {
    const today = new Date();
    const totalDays = weeks * 7;
    const days: { date: string; count: number; col: number; row: number }[] = [];

    // Start from (weeks * 7) days ago, aligned to start of week (Sunday)
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - totalDays + 1);
    // Align to Sunday
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);

    const maxCount = Math.max(...Array.from(activityMap.values()), 1);
    let currentDate = new Date(startDate);
    let col = 0;

    while (currentDate <= today) {
      const dateStr = getLocalDateKey(currentDate);
      const row = currentDate.getDay();
      days.push({
        date: dateStr,
        count: activityMap.get(dateStr) ?? 0,
        col,
        row,
      });

      currentDate = new Date(currentDate);
      currentDate.setDate(currentDate.getDate() + 1);
      if (currentDate.getDay() === 0) col++;
    }

    return { days, maxCount, totalCols: col + 1 };
  }, [activityMap, todayKey, weeks]);

  const svgWidth = calendarData.totalCols * (CELL_SIZE + CELL_GAP) + CELL_GAP;
  const svgHeight = 7 * (CELL_SIZE + CELL_GAP) + CELL_GAP;

  return (
    <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height={svgHeight} role="img">
      {calendarData.days.map((day) => (
        <rect
          key={day.date}
          x={CELL_GAP + day.col * (CELL_SIZE + CELL_GAP)}
          y={CELL_GAP + day.row * (CELL_SIZE + CELL_GAP)}
          width={CELL_SIZE}
          height={CELL_SIZE}
          rx={2}
          fill={getHeatColor(day.count, calendarData.maxCount)}
        >
          <title>{day.date}: {day.count} activities</title>
        </rect>
      ))}
    </svg>
  );
}
