import { formatNumber } from '../ui/numbers';

const DAY_MS = 86_400_000;
const MINUS = '−';

/** PROG-02e: a change with its sign, "−1.8" or "+0.4", in the language's number format. */
export function signedNumber(value: number, language: string, maximumFractionDigits = 1): string {
  const text = formatNumber(Math.abs(value), language, maximumFractionDigits);
  if (value < 0) {
    return `${MINUS}${text}`;
  }
  return value > 0 ? `+${text}` : text;
}

/** PROG-01b: today and the days before it, newest first. */
export function daysBack(today: string, days: number): string[] {
  return Array.from({ length: days + 1 }, (_, back) => addDays(today, -back));
}

/** PROG-03: the Sunday that ends the week of this Monday. */
export function weekEnd(monday: string): string {
  return addDays(monday, 6);
}

export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** "23 Nov" or "23. nov". */
export function shortDate(isoDate: string, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`));
}
