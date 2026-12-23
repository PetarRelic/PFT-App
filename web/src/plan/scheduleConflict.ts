import type { TFunction } from 'i18next';
import { ApiError } from '../api/ApiError';
import type { FieldError } from '../api/types';
import { weekdayName } from '../workout/gymText';

/** GYM-06b: the clashing days in plain words, or undefined when the save failed for another reason. */
export function conflictTexts(error: unknown, t: TFunction, language: string): string[] | undefined {
  if (!(error instanceof ApiError) || error.code !== 'SCHEDULE_CONFLICT') {
    return undefined;
  }
  return error.errors.map((conflict) => conflictText(conflict, t, language));
}

function conflictText(conflict: FieldError, t: TFunction, language: string): string {
  const names = (conflict.days ?? []).map((day) => weekdayName(day, language));
  const days = new Intl.ListFormat(language, { type: 'conjunction' }).format(names);
  const text = t(`gym.plan.conflict.${conflict.rule}`, { days });
  return text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
}
