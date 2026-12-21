import type { MealDay } from '../api/mealTypes';
import { preferences } from '../preferences/preferences';

/** DIN-10b: the latest time the Today card appears, in Belgrade, unless lunch is eaten earlier. */
export const DEFAULT_CARD_TIME = '18:00';

/** DIN-10b: the times Profile offers, 12:00 to 23:00 in 30-minute steps. */
export const CARD_TIMES: readonly string[] = Array.from({ length: 23 }, (_, step) => {
  const minutes = 12 * 60 + step * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}`;
});

/** DIN-10a: the lunch slot has at least one entry and all of them are eaten. */
export function lunchEaten(day: MealDay): boolean {
  const lunch = day.entries.filter((entry) => entry.mealType === 'LUNCH');
  return lunch.length > 0 && lunch.every((entry) => entry.eaten);
}

/**
 * DIN-10a: on today, while the dinner slot is empty, once lunch is eaten or from the card time.
 * Times are "HH:MM" in Belgrade, so they compare as text.
 */
export function showsDinnerCard(day: MealDay, nowTime: string, cardTime: string): boolean {
  const dinnerEmpty = day.entries.every((entry) => entry.mealType !== 'DINNER');
  return day.date === day.today && dinnerEmpty && (lunchEaten(day) || nowTime >= cardTime);
}

/** DIN-10b: the card time saved on this phone (decision 1), or 18:00. */
export function savedCardTime(): string {
  const saved = preferences.savedDinnerCardTime();
  return saved !== null && CARD_TIMES.includes(saved) ? saved : DEFAULT_CARD_TIME;
}

export function saveCardTime(time: string): void {
  preferences.saveDinnerCardTime(time);
}
