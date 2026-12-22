import type { TFunction } from 'i18next';
import { ApiError } from '../api/ApiError';

export const FIELDS = ['weightKg', 'waistCm', 'steps', 'sleepHours', 'sleepQuality'] as const;
type Field = (typeof FIELDS)[number];
export type LogErrors = Partial<Record<Field | 'form', string>>;

/** PROG-01d, SLP-01d: field errors from the API, in the user's words, for the log form and the quick entries on Today. */
export function errorsFrom(error: unknown, t: TFunction): LogErrors {
  if (!(error instanceof ApiError)) {
    return { form: t('common.unknownError') };
  }
  if (error.code === 'NETWORK') {
    return { form: t('common.networkError') };
  }
  const errors: LogErrors = {};
  for (const problem of error.errors) {
    if (problem.rule === 'OUT_OF_RANGE' && FIELDS.includes(problem.field as Field)) {
      errors[problem.field as Field] = t('progress.form.range', { min: problem.min, max: problem.max });
    } else if (problem.rule === 'DATE_OUT_OF_RANGE') {
      errors.form = t('progress.form.tooOld');
    } else if (problem.rule === 'NOTHING_TO_SAVE') {
      errors.form = t('progress.form.nothing');
    }
  }
  return Object.keys(errors).length > 0 ? errors : { form: t('common.unknownError') };
}
