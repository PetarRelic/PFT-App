import type { ExerciseResult, PlanDay } from '../api/gymTypes';
import type { DayKind } from '../api/mealTypes';
import { WEEKDAYS, type Weekday } from '../api/types';
import { formatNumber } from '../ui/numbers';

/** GYM-02e: every user is in Serbia for v1. */
export const USERS_ZONE = 'Europe/Belgrade';
const A_MONDAY = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;
/** GYM-03g: workouts can be logged for today and the 7 days before. */
const LOG_DAYS_BACK = 7;

export function exerciseName(exercise: { nameEn: string; nameSr: string }, language: string): string {
  return language.startsWith('sr') ? exercise.nameSr : exercise.nameEn;
}

/** GYM-03e: "60 kg × 12, 12", or "8, 7" for a body-weight exercise. */
export function lastResultText(result: ExerciseResult, language: string): string {
  const groups: Array<{ loadKg?: number; reps: number[] }> = [];
  for (const set of result.sets) {
    const last = groups.at(-1);
    if (last && last.loadKg === set.loadKg) {
      last.reps.push(set.reps);
    } else {
      groups.push({ loadKg: set.loadKg, reps: [set.reps] });
    }
  }
  return groups
    .map(({ loadKg, reps }) => (loadKg === undefined ? reps.join(', ') : `${formatNumber(loadKg, language, 2)} kg × ${reps.join(', ')}`))
    .join(', ');
}

export function restText(minSeconds: number, maxSeconds: number): string {
  const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return minSeconds === maxSeconds ? clock(minSeconds) : `${clock(minSeconds)} to ${clock(maxSeconds)}`;
}

export function weekdayName(day: Weekday, language: string, length: 'long' | 'short' = 'long'): string {
  const date = new Date(A_MONDAY + WEEKDAYS.indexOf(day) * DAY_MS);
  return new Intl.DateTimeFormat(language, { weekday: length, timeZone: 'UTC' }).format(date);
}

export function weekdayOf(isoDate: string): Weekday {
  const days = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - A_MONDAY) / DAY_MS);
  return WEEKDAYS[((days % 7) + 7) % 7] ?? 'MONDAY';
}

/** "Thursday, December 3" or "četvrtak, 3. decembar". */
export function dayLabel(isoDate: string, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/** "Thu 3" or "čet 3". */
export function shortDayLabel(isoDate: string, language: string): string {
  return `${weekdayName(weekdayOf(isoDate), language, 'short')} ${Number(isoDate.slice(8))}`;
}

export function belgradeToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: USERS_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** PWA-5: a time of day in Belgrade, such as 08:14. */
export function belgradeTime(instant: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: USERS_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(instant));
}

/** GYM-03g, GYM-03h: a day's workout can be logged or corrected up to 7 days after it. */
export function isStillOpen(date: string, today: string): boolean {
  return date >= daysBefore(today, LOG_DAYS_BACK) && date <= today;
}

/** GYM-07a: the dates an own workout can have, newest first. */
export function loggableDays(today: string): string[] {
  return Array.from({ length: LOG_DAYS_BACK + 1 }, (_, days) => daysBefore(today, days));
}

function daysBefore(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) - days * DAY_MS).toISOString().slice(0, 10);
}

/** GYM-02g: the same rule as Meals, a day with a planned session or a logged workout is a training day. */
export function dayKindOf(day: PlanDay): DayKind {
  return day.session || day.workouts.length > 0 ? 'TRAINING' : 'REST';
}
