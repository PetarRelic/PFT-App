import type { TFunction } from 'i18next';
import type { DayLog } from '../api/progressTypes';
import { formatNumber } from '../ui/numbers';
import { QUARTER_HOUR_DIGITS } from './dayLogEntry';

/** ORG-1c: "slept 7.5 h, 92.4 kg". The quality stands in for the hours when only it is logged. */
export function sleepWeightText(day: DayLog | undefined, t: TFunction, language: string): string | undefined {
  const parts: string[] = [];
  if (day?.sleepHours !== undefined) {
    parts.push(t('today.line.slept', { hours: formatNumber(day.sleepHours, language, QUARTER_HOUR_DIGITS) }));
  } else if (day?.sleepQuality !== undefined) {
    parts.push(t('today.line.quality', { quality: day.sleepQuality }));
  }
  if (day?.weightKg !== undefined) {
    parts.push(t('today.line.weight', { kg: formatNumber(day.weightKg, language) }));
  }
  return parts.length > 0 ? parts.join(', ') : undefined;
}
