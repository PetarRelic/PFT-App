import { chartGeometry } from './chartGeometry';

const SIZE = { width: 300, height: 140 };

function twoOf<T>(items: T[]): [T, T] {
  const [first, second] = items;
  if (first === undefined || second === undefined) {
    throw new Error(`expected two items, got ${items.length}`);
  }
  return [first, second];
}

describe('chartGeometry (PROG-02a, UI-4)', () => {
  const days = [
    { date: '2026-11-29', weightKg: 100, averageKg: 100 },
    { date: '2026-11-30', steps: 5000 },
    { date: '2026-12-01', weightKg: 98, averageKg: 99 },
  ];

  it('PROG-02a: puts a dot on each weight, oldest left, heaviest highest', () => {
    const chart = chartGeometry(days, 85, SIZE);

    expect(chart.dots).toHaveLength(2);
    const [first, last] = twoOf(chart.dots);
    expect(first.x).toBeLessThan(last.x);
    expect(first.y).toBeLessThan(last.y);
    expect(first.x).toBeGreaterThanOrEqual(0);
    expect(last.x).toBeLessThanOrEqual(SIZE.width);
  });

  it('PROG-02b: draws the 7-day average as one line through the days with an average', () => {
    const chart = chartGeometry(days, 85, SIZE);

    expect(chart.averagePath).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+$/);
  });

  it('PROG-02a: a goal below the view sits on the bottom edge and says so', () => {
    const chart = chartGeometry(days, 85, SIZE);

    expect(chart.goal).toEqual({ y: SIZE.height, belowView: true });
  });

  it('PROG-02a: a goal inside the view is drawn where it is', () => {
    const chart = chartGeometry(days, 99, SIZE);

    expect(chart.goal.belowView).toBe(false);
    expect(chart.goal.y).toBeGreaterThan(0);
    expect(chart.goal.y).toBeLessThan(SIZE.height);
  });

  it('UI-4: has whole-kilo grid lines inside the view', () => {
    const chart = chartGeometry(days, 85, SIZE);

    expect(chart.grid.map((line) => line.kg)).toEqual([100, 99, 98]);
  });

  it('PROG-02a: the dates under the chart are the first and the last day', () => {
    expect(chartGeometry(days, 85, SIZE).dates).toEqual(['2026-11-29', '2026-12-01']);
  });
});
