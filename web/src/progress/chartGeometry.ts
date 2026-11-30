import type { ChartDay } from '../api/progressTypes';

export interface ChartSize {
  width: number;
  height: number;
}

export interface Chart {
  dots: Array<{ x: number; y: number; date: string; kg: number }>;
  averagePath: string;
  grid: Array<{ kg: number; y: number }>;
  goal: { y: number; belowView: boolean };
  /** The first and the last day shown, for the labels under the chart. */
  dates: string[];
}

const DAY_MS = 86_400_000;
const PADDING_KG = 0.5;
const MAX_GRID_LINES = 4;

/** UI-4: where the weights, the 7-day average, the grid and the goal line go in a chart of this size (PROG-02a). */
export function chartGeometry(days: ChartDay[], goalWeightKg: number, size: ChartSize): Chart {
  const weighed = days.filter((day): day is ChartDay & { weightKg: number } => day.weightKg !== undefined);
  const values = weighed.flatMap((day) => [day.weightKg, day.averageKg ?? day.weightKg]);
  const low = Math.min(...values) - PADDING_KG;
  const high = Math.max(...values) + PADDING_KG;
  const first = Date.parse(`${weighed[0]?.date}T00:00:00Z`);
  const last = Date.parse(`${weighed.at(-1)?.date}T00:00:00Z`);
  const span = Math.max(last - first, DAY_MS);

  const x = (date: string) => round(((Date.parse(`${date}T00:00:00Z`) - first) / span) * size.width);
  const y = (kg: number) => round(((high - kg) / (high - low)) * size.height);

  const averages = weighed.filter((day) => day.averageKg !== undefined);
  return {
    dots: weighed.map((day) => ({ x: x(day.date), y: y(day.weightKg), date: day.date, kg: day.weightKg })),
    averagePath: averages.map((day, index) => `${index === 0 ? 'M' : 'L'}${x(day.date)} ${y(day.averageKg ?? 0)}`).join(''),
    grid: gridKilos(low, high).map((kg) => ({ kg, y: y(kg) })),
    goal: goalWeightKg < low ? { y: size.height, belowView: true } : { y: y(Math.min(goalWeightKg, high)), belowView: false },
    dates: [weighed[0]?.date, weighed.at(-1)?.date].filter((date): date is string => date !== undefined),
  };
}

function gridKilos(low: number, high: number): number[] {
  const step = Math.max(1, Math.ceil((high - low) / MAX_GRID_LINES));
  const kilos: number[] = [];
  for (let kg = Math.floor(high / step) * step; kg >= low; kg -= step) {
    if (kg <= high) {
      kilos.push(kg);
    }
  }
  return kilos;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
