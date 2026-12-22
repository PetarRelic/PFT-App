import type { Progress } from '../api/progressTypes';

/** SLP-02a: Belgrade times "HH:MM", which compare as text. Before 04:00 the night has not happened yet. */
const MORNING_START = '04:00';
const MORNING_END = '12:00';

/** SLP-02a: in the morning, until hours or quality is logged for today. */
export function showsSleepCard(progress: Progress, nowTime: string): boolean {
  const today = progress.days.find((day) => day.date === progress.today);
  const logged = today?.sleepHours !== undefined || today?.sleepQuality !== undefined;
  return !logged && nowTime >= MORNING_START && nowTime < MORNING_END;
}
