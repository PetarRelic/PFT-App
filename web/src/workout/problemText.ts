import type { TFunction } from 'i18next';
import type { LocalWorkout } from './localWorkouts';

/** WRK-5: the server's reason in plain words. */
export function problemText(problem: NonNullable<LocalWorkout['problem']>, t: TFunction): string {
  if (problem.code === 'WORKOUT_LOCKED' || problem.code === 'NOT_FOUND') {
    return t(`gym.problem.${problem.code}`);
  }
  const rules = [...new Set(problem.errors.map((error) => error.rule))];
  return rules.length === 0 ? t('gym.problem.other') : rules.map((rule) => t(`gym.problem.${rule}`, t('gym.problem.other'))).join(' ');
}
