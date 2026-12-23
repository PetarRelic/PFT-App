import type { DayLog, Progress } from '../api/progressTypes';

/** ORG-1a: Belgrade times "HH:MM", which compare as text. Before 04:00 the night has not happened yet. */
const MORNING_START = '04:00';
const MORNING_END = '12:00';

export function isMorning(nowTime: string): boolean {
  return nowTime >= MORNING_START && nowTime < MORNING_END;
}

export function todaysLog(progress: Progress): DayLog | undefined {
  return progress.days.find((day) => day.date === progress.today);
}

/** ORG-1a: in the morning, until sleep or weight is logged for today. */
export function showsMorningCard(progress: Progress, nowTime: string): boolean {
  const today = todaysLog(progress);
  const logged = [today?.sleepHours, today?.sleepQuality, today?.weightKg].some((value) => value !== undefined);
  return !logged && isMorning(nowTime);
}
