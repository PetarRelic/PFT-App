import type { DayLog, DayLogRequest, Progress } from '../api/progressTypes';
import { parseDecimal, toInputText } from '../ui/numbers';

export const NUMBER_FIELDS = ['weightKg', 'waistCm', 'steps', 'sleepHours'] as const;
export type NumberFieldName = (typeof NUMBER_FIELDS)[number];
/** What a form for one day holds: the typed texts and the chosen sleep quality. */
export type DayLogEntry = Record<NumberFieldName, string> & { sleepQuality?: number };

export const EMPTY_ENTRY: DayLogEntry = { weightKg: '', waistCm: '', steps: '', sleepHours: '' };
/** SLP-01a: 7.25 has two decimals. */
export const QUARTER_HOUR_DIGITS = 2;

export function todaysLog(progress: Progress): DayLog | undefined {
  return progress.days.find((day) => day.date === progress.today);
}

/** The values already logged for a day, as texts. */
export function entryOf(day: DayLog | undefined, language: string): DayLogEntry {
  return {
    weightKg: toInputText(day?.weightKg, language),
    waistCm: toInputText(day?.waistCm, language),
    steps: day?.steps === undefined ? '' : String(day.steps),
    sleepHours: toInputText(day?.sleepHours, language, QUARTER_HOUR_DIGITS),
    sleepQuality: day?.sleepQuality,
  };
}

/** Only the filled values, so a missing one is never sent as empty. */
export function requestOf(entry: DayLogEntry): DayLogRequest {
  const request: DayLogRequest = {};
  for (const field of NUMBER_FIELDS) {
    const value = parseDecimal(entry[field]);
    if (value !== undefined) {
      request[field] = field === 'steps' ? Math.round(value) : value;
    }
  }
  if (entry.sleepQuality !== undefined) {
    request.sleepQuality = entry.sleepQuality;
  }
  return request;
}

export function isFilled(entry: DayLogEntry): boolean {
  return NUMBER_FIELDS.some((field) => entry[field].trim() !== '') || entry.sleepQuality !== undefined;
}

export function fieldsNotNumbers(entry: DayLogEntry): NumberFieldName[] {
  return NUMBER_FIELDS.filter((field) => entry[field].trim() !== '' && parseDecimal(entry[field]) === undefined);
}

/** Whether a value that was there at the start is empty now. */
export function hasCleared(initial: DayLogEntry, entry: DayLogEntry): boolean {
  return NUMBER_FIELDS.some((field) => initial[field] !== '' && entry[field].trim() === '') || (initial.sleepQuality !== undefined && entry.sleepQuality === undefined);
}
