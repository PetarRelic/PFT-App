import { useTranslation } from 'react-i18next';
import type { ChartDay } from '../api/progressTypes';
import { formatNumber } from '../ui/numbers';
import { chartGeometry } from './chartGeometry';
import { shortDate } from './progressText';

const SIZE = { width: 320, height: 160 };
const DOT_RADIUS = 3;

interface WeightChartProps {
  days: ChartDay[];
  goalWeightKg: number;
}

/** UI-4, PROG-02a: daily weights as dots, the 7-day average as a line and the goal as a dashed line, drawn as SVG. */
export function WeightChart({ days, goalWeightKg }: WeightChartProps) {
  const { t, i18n } = useTranslation();
  const chart = chartGeometry(days, goalWeightKg, SIZE);
  const averages = days.flatMap((day) => (day.averageKg === undefined ? [] : [day.averageKg]));
  const kg = (value: number) => formatNumber(value, i18n.language);
  const [from, to] = [chart.dates[0] ?? '', chart.dates.at(-1) ?? ''];
  const label = t('progress.chart.label', {
    from: shortDate(from, i18n.language),
    to: shortDate(to, i18n.language),
    first: kg(averages[0] ?? 0),
    last: kg(averages.at(-1) ?? 0),
    goal: kg(goalWeightKg),
  });
  const goalText = t(chart.goal.belowView ? 'progress.chart.goalBelow' : 'progress.chart.goal', { goal: kg(goalWeightKg) });

  return (
    <div className="flex flex-col gap-1">
      <svg viewBox={`-8 -8 ${SIZE.width + 16} ${SIZE.height + 16}`} role="img" aria-label={label} className="h-auto w-full">
        {chart.grid.map((line) => (
          <g key={line.kg}>
            <line x1={0} x2={SIZE.width} y1={line.y} y2={line.y} className="stroke-line" strokeWidth={1} />
            <text x={SIZE.width} y={line.y - 4} textAnchor="end" className="fill-muted text-[11px]">
              {line.kg}
            </text>
          </g>
        ))}
        {chart.dots.map((dot) => (
          <circle key={dot.date} cx={dot.x} cy={dot.y} r={DOT_RADIUS} className="fill-muted/60" />
        ))}
        <path d={chart.averagePath} fill="none" className="stroke-accent" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <line x1={0} x2={SIZE.width} y1={chart.goal.y} y2={chart.goal.y} className="stroke-protein" strokeWidth={1.5} strokeDasharray="5 4" />
      </svg>
      <div className="flex justify-between px-1 text-xs text-muted">
        <span>{shortDate(from, i18n.language)}</span>
        <span className="font-semibold text-protein">{goalText}</span>
        <span>{shortDate(to, i18n.language)}</span>
      </div>
    </div>
  );
}
