import type { TFunction } from 'i18next';
import type { PlannedExercise } from '../api/gymTypes';
import { formatNumber } from '../ui/numbers';

/** "3 × 6 · 82.5 kg": sets, target reps of the first set, and the suggested weight when there is one. */
export function exerciseLine(exercise: PlannedExercise, t: TFunction, language: string): string {
  const { targetReps, loadKg } = exercise.suggestion;
  const sets = targetReps.length || exercise.sets;
  const reps = targetReps[0] ?? exercise.repsMax;
  return loadKg === undefined
    ? t('gym.setsReps', { sets, reps })
    : t('gym.setsRepsKg', { sets, reps, kg: formatNumber(loadKg, language, 2) });
}
