import { read, remove, write } from '../../preferences/preferences';
import type { RememberedRests, RestTimer } from './restRules';

/** TMR-2a, TMR-4, TMR-9: what the rest timer keeps on this phone. Nothing of it goes to the server (TMR-7). */
const RESTS_KEY = 'pft.restSeconds';
const TIMER_KEY = 'pft.restTimer';
const SOUND_KEY = 'pft.restSound';
const SCREEN_KEY = 'pft.keepScreenOn';
const OFF = 'off';
const ON = 'on';

function readJson(key: string): unknown {
  try {
    return JSON.parse(read(key) ?? 'null');
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const restStore = {
  rememberedRests(): RememberedRests {
    const saved = readJson(RESTS_KEY);
    return isRecord(saved) ? (Object.fromEntries(Object.entries(saved).filter(([, value]) => typeof value === 'number')) as RememberedRests) : {};
  },
  rememberRest(exerciseId: string, seconds: number): void {
    write(RESTS_KEY, JSON.stringify({ ...restStore.rememberedRests(), [exerciseId]: seconds }));
  },
  resetRests(): void {
    remove(RESTS_KEY);
  },
  timerFor(workoutId: string): RestTimer | undefined {
    const saved = readJson(TIMER_KEY);
    return isRecord(saved) && saved.workoutId === workoutId ? (saved as unknown as RestTimer) : undefined;
  },
  saveTimer(timer: RestTimer): void {
    write(TIMER_KEY, JSON.stringify(timer));
  },
  clearTimer(): void {
    remove(TIMER_KEY);
  },
  soundOn: () => read(SOUND_KEY) !== OFF,
  setSoundOn: (on: boolean) => write(SOUND_KEY, on ? ON : OFF),
  keepScreenOn: () => read(SCREEN_KEY) !== OFF,
  setKeepScreenOn: (on: boolean) => write(SCREEN_KEY, on ? ON : OFF),
};

export type RestStore = typeof restStore;
