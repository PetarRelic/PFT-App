import { addDays, shortDate } from '../progress/progressText';
import { belgradeTime, belgradeToday } from '../workout/gymText';

export type LastSync = { day: 'today' | 'yesterday'; time: string } | { day: 'date'; date: string; time: string };

/** SYNC-11a: when the last sync arrived, as today, yesterday or a date, with the time in Belgrade. */
export function lastSyncText(instant: string, now: Date, language: string): LastSync {
  const syncDay = belgradeToday(new Date(instant));
  const today = belgradeToday(now);
  const time = belgradeTime(instant);
  if (syncDay === today) return { day: 'today', time };
  if (syncDay === addDays(today, -1)) return { day: 'yesterday', time };
  return { day: 'date', date: shortDate(syncDay, language), time };
}

/** SYNC-14a: the address the shortcut sends steps to; the web app passes /api on to the API. */
export function stepSyncUrl(origin: string): string {
  return `${origin}/api/sync/steps`;
}

/** SYNC-14a: copies a text to the clipboard. */
export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

/** SYNC-13: the setup guide opens at this address, without logging in. */
export const GUIDE_PATH = '/help/step-sync';
