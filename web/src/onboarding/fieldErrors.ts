import type { TFunction } from 'i18next';
import type { ApiError } from '../api/ApiError';
import type { FieldError, FieldRule } from '../api/types';
import { formatNumber } from '../ui/numbers';

export type FieldMessages = Record<string, string>;

/** PRF-01c, PRF-01d, PRF-06a: answers that stop the questionnaire. */
export const STOP_RULES = ['UNDERAGE', 'UNDERWEIGHT', 'NEEDS_PROFESSIONAL'] as const satisfies readonly FieldRule[];
export type StopReason = (typeof STOP_RULES)[number];

export function stopReasonOf(error: ApiError): StopReason | undefined {
  return STOP_RULES.find((rule) => error.hasRule(rule));
}

/** ONB-2: one message per field, with the allowed range where there is one. */
export function fieldMessages(error: ApiError, t: TFunction, language: string): FieldMessages {
  const messages: FieldMessages = {};
  for (const fieldError of error.errors) {
    if (fieldError.field) {
      messages[fieldError.field] = messageFor(fieldError, t, language);
    }
  }
  return messages;
}

function messageFor(error: FieldError, t: TFunction, language: string): string {
  const format = (value: number) => formatNumber(value, language);
  switch (error.rule) {
    case 'GOAL_TOO_LOW':
      return t('onboarding.errors.goalTooLow', { min: format(error.min ?? 0) });
    case 'OUT_OF_RANGE':
      return error.min === undefined || error.max === undefined
        ? t('onboarding.errors.goalBelowWeight')
        : t('onboarding.errors.range', { min: format(error.min), max: format(error.max) });
    case 'DISCLAIMER_NOT_ACCEPTED':
      return t('onboarding.errors.disclaimer');
    default:
      return t('onboarding.errors.required');
  }
}
