import type { DraftExercise, WorkoutDraft } from '../draft';

/** TMR-1 to TMR-6: the rest timer's rules, as pure functions of the draft and the time (milliseconds). */

/** TMR-1: an exercise with no plan (own workouts) rests 1:30. */
export const DEFAULT_REST_SECONDS = 90;
/** TMR-2: the buttons change the rest by 15 s; TMR-2a keeps it between 0:15 and 10:00. */
export const REST_STEP_SECONDS = 15;
const MIN_REST_SECONDS = 15;
const MAX_REST_SECONDS = 600;
/** TMR-3: the Go bar closes by itself 2 minutes after zero. */
const GO_SHOWN_SECONDS = 120;
/** TMR-4: an alert only when the end is seen as it happens, not after coming back to the app. */
const ALERT_WINDOW_MS = 2000;
const MS = 1000;

/** Rests changed on this phone, by exercise id (TMR-2a). */
export type RememberedRests = Record<string, number>;

export type NextUp = { kind: 'set'; number: number; of: number; kg: string; reps: string } | { kind: 'exercise'; nameEn: string; nameSr: string };

export interface RestTimer {
  workoutId: string;
  exerciseId: string;
  startedAt: number;
  endsAt: number;
  seconds: number;
  next: NextUp;
}

export type RestPhase = { kind: 'rest'; leftSeconds: number; progress: number } | { kind: 'go'; overSeconds: number } | { kind: 'over' };

/** TMR-1, TMR-2a: the rest remembered on this phone, else the bottom of the planned range, else 1:30. */
export function restSecondsFor(exercise: DraftExercise, remembered: RememberedRests): number {
  return remembered[exercise.exerciseId] ?? exercise.prescription?.restMinSeconds ?? DEFAULT_REST_SECONDS;
}

function hasSetsLeft(exercise: DraftExercise): boolean {
  return !exercise.skipped && exercise.sets.some((set) => !set.done);
}

/** TMR-3: the next set of this exercise, else the next exercise with sets left; TMR-6: nothing after the last set. */
export function nextUp(draft: WorkoutDraft, exerciseIndex: number): NextUp | undefined {
  const exercise = draft.exercises[exerciseIndex];
  const setIndex = exercise && !exercise.skipped ? exercise.sets.findIndex((set) => !set.done) : -1;
  const set = exercise?.sets[setIndex];
  if (exercise && set) {
    return { kind: 'set', number: setIndex + 1, of: exercise.sets.length, kg: set.kg, reps: set.reps };
  }
  const others = [...draft.exercises.slice(exerciseIndex + 1), ...draft.exercises.slice(0, exerciseIndex)];
  const following = others.find(hasSetsLeft);
  return following && { kind: 'exercise', nameEn: following.nameEn, nameSr: following.nameSr };
}

/** TMR-1: ticking a set done starts the rest, unless it was the last set of the workout (TMR-6). */
export function startRest(draft: WorkoutDraft, exerciseIndex: number, now: number, remembered: RememberedRests): RestTimer | undefined {
  const exercise = draft.exercises[exerciseIndex];
  const next = nextUp(draft, exerciseIndex);
  if (!exercise || !next) {
    return undefined;
  }
  const seconds = restSecondsFor(exercise, remembered);
  return { workoutId: draft.id, exerciseId: exercise.exerciseId, startedAt: now, endsAt: now + seconds * MS, seconds, next };
}

/** TMR-2: -15 s or +15 s; the rest stays between 0:15 and 10:00 and never ends before now. */
export function adjustRest(timer: RestTimer, deltaSeconds: number, now: number): RestTimer {
  const wanted = Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, timer.seconds + deltaSeconds));
  const endsAt = Math.max(timer.startedAt + wanted * MS, now);
  return { ...timer, endsAt, seconds: Math.round((endsAt - timer.startedAt) / MS) };
}

/** TMR-2 to TMR-4: resting with the time left, Go with how long ago the rest ended, or over. */
export function restPhase(timer: RestTimer, now: number): RestPhase {
  if (now < timer.endsAt) {
    const leftSeconds = Math.ceil((timer.endsAt - now) / MS);
    return { kind: 'rest', leftSeconds, progress: (now - timer.startedAt) / (timer.endsAt - timer.startedAt) };
  }
  const overSeconds = Math.floor((now - timer.endsAt) / MS);
  return overSeconds >= GO_SHOWN_SECONDS ? { kind: 'over' } : { kind: 'go', overSeconds };
}

/** TMR-3, TMR-4: vibrate and beep only when the end is seen as it happens. */
export function shouldAlert(timer: RestTimer, now: number): boolean {
  return now >= timer.endsAt && now - timer.endsAt < ALERT_WINDOW_MS;
}
