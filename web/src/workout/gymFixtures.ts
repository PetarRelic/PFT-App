import type { ExerciseItem, PlannedExercise, PlannedSession, Today, WeekPlan, Workout } from '../api/gymTypes';

/** Shared test data for the gym screens. */
export function plannedExercise(overrides: Partial<PlannedExercise> = {}): PlannedExercise {
  return {
    position: 1,
    exerciseId: 'barbell-bench-press',
    nameEn: 'Bench press',
    nameSr: 'Bench pres',
    bodyweight: false,
    primaryMuscle: 'CHEST',
    secondaryMuscles: ['SHOULDERS', 'TRICEPS'],
    sets: 3,
    repsMin: 6,
    repsMax: 8,
    rirMin: 1,
    rirMax: 2,
    restMinSeconds: 120,
    restMaxSeconds: 180,
    suggestion: { loadKg: 82.5, targetReps: [6, 6, 6], reason: 'ADD_WEIGHT' },
    ...overrides,
  };
}

export const PULL_UP = plannedExercise({
  position: 2,
  exerciseId: 'pull-up',
  nameEn: 'Pull-up',
  nameSr: 'Zgibovi',
  bodyweight: true,
  primaryMuscle: 'BACK',
  secondaryMuscles: ['BICEPS'],
  repsMin: 6,
  repsMax: 10,
  suggestion: { targetReps: [10, 10, 10], reason: 'FIRST_TIME' },
});

export const UPPER: PlannedSession = { type: 'UPPER', exercises: [plannedExercise(), PULL_UP] };

export function workout(overrides: Partial<Workout> = {}): Workout {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    date: '2026-11-30',
    sessionType: 'UPPER',
    finishedAt: '2026-11-30T18:00:00Z',
    late: false,
    deload: false,
    exercises: [
      { exerciseId: 'barbell-bench-press', skipped: false, lastSetRir: 2, sets: [{ loadKg: 80, reps: 8 }, { loadKg: 80, reps: 7 }] },
      { exerciseId: 'pull-up', skipped: true, sets: [] },
    ],
    ...overrides,
  };
}

export const BENCH_ITEM: ExerciseItem = { id: 'barbell-bench-press', nameEn: 'Bench press', nameSr: 'Bench pres', bodyweight: false, own: false, primaryMuscle: 'CHEST', secondaryMuscles: ['SHOULDERS', 'TRICEPS'] };
export const PULL_UP_ITEM: ExerciseItem = { id: 'pull-up', nameEn: 'Pull-up', nameSr: 'Zgibovi', bodyweight: true, own: false, primaryMuscle: 'BACK', secondaryMuscles: ['BICEPS'] };
export const SQUAT_ITEM: ExerciseItem = { id: 'barbell-back-squat', nameEn: 'Back squat', nameSr: 'Čučanj sa šipkom', bodyweight: false, own: false, primaryMuscle: 'QUADS', secondaryMuscles: ['HAMSTRINGS_GLUTES', 'CORE'] };
export const EXERCISES: ExerciseItem[] = [
  BENCH_ITEM,
  PULL_UP_ITEM,
  SQUAT_ITEM,
  { id: 'own:sled', nameEn: 'Sled push', nameSr: 'Sled push', bodyweight: false, own: true, secondaryMuscles: [] },
];

export function today(overrides: Partial<Today> = {}): Today {
  return {
    date: '2026-12-01',
    day: { date: '2026-12-01', status: 'PLANNED', session: UPPER, workouts: [] },
    deload: false,
    followPlan: true,
    stepTarget: 8000,
    weekNumber: 3,
    sessionOfWeek: 2,
    sessionsInWeek: 4,
    sessionMinutes: 55,
    ...overrides,
  };
}

export function weekPlan(overrides: Partial<WeekPlan> = {}): WeekPlan {
  const dates = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
  return {
    weekStart: '2026-11-30',
    weekNumber: 1,
    deload: false,
    followPlan: true,
    trainingDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
    volumeFlags: [],
    days: dates.map((date, index) =>
      [0, 2, 4].includes(index)
        ? { date, status: 'PLANNED', session: { type: index === 2 ? 'FULL_BODY_B' : 'FULL_BODY_A', exercises: [plannedExercise()] }, workouts: [] }
        : { date, status: 'REST', workouts: [] },
    ),
    ...overrides,
  };
}
