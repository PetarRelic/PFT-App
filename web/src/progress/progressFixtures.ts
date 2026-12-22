import type { CheckIn, Progress, WeekSummary } from '../api/progressTypes';

/** Tuesday 1 Dec 2026, the CAL-A person a few weeks in. */
export function progress(overrides: Partial<Progress> = {}): Progress {
  return {
    today: '2026-12-01',
    range: 'FOUR_WEEKS',
    goalWeightKg: 85,
    days: [
      { date: '2026-11-29', weightKg: 95.4, averageKg: 95.4 },
      { date: '2026-11-30', weightKg: 95.2, waistCm: 100, averageKg: 95.3 },
      { date: '2026-12-01', weightKg: 95.0, steps: 6500, averageKg: 95.2 },
    ],
    latestWeightKg: 95.0,
    currentAverageKg: 95.2,
    sinceStartKg: -1.8,
    rateKgPerWeek: -0.5,
    waistChangeCm: -1.5,
    waistDue: false,
    stepTarget: 8000,
    targetKcal: 2210,
    firstWeek: '2026-11-09',
    lastFinishedWeek: '2026-11-23',
    ...overrides,
  };
}

export function checkIn(overrides: Partial<CheckIn> = {}): CheckIn {
  return { weekStart: '2026-11-23', result: 'ON_TRACK', ratesPercent: [0.52, 0.55], waiting: false, ...overrides };
}

export function weekSummary(overrides: Partial<WeekSummary> = {}): WeekSummary {
  return {
    weekStart: '2026-11-23',
    averageKg: 95.0,
    weighIns: 6,
    weightChangeKg: -0.4,
    followPlan: true,
    sessionsDone: 3,
    sessionsPlanned: 4,
    ownWorkouts: 1,
    topSets: [{ exerciseId: 'barbell-bench-press', nameEn: 'Barbell bench press', nameSr: 'Potisak sa ravne klupe', bodyweight: false, loadKg: 80, reps: 8, trend: 'UP' }],
    stepsAverage: 7950,
    stepDays: 5,
    waistCm: 99.5,
    waistChangeCm: -0.5,
    sleepNights: 0,
    ...overrides,
  };
}
