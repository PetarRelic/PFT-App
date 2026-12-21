import { startPlanned, updateSet, type DraftExercise, type WorkoutDraft } from '../draft';
import { UPPER, plannedExercise } from '../gymFixtures';
import { adjustRest, nextUp, restPhase, restSecondsFor, shouldAlert, startRest, type RestTimer } from './restRules';

const AT_18 = Date.parse('2026-12-01T18:00:00Z');
const seconds = (count: number) => count * 1000;

function bench(): WorkoutDraft {
  return startPlanned({ id: 'w1', date: '2026-12-01', session: UPPER, deload: false }, 'en');
}

function firstExercise(draft: WorkoutDraft): DraftExercise {
  const [exercise] = draft.exercises;
  if (!exercise) {
    throw new Error('The test draft has no exercises');
  }
  return exercise;
}

function started(timer: RestTimer | undefined): RestTimer {
  if (!timer) {
    throw new Error('Expected a rest timer');
  }
  return timer;
}

function tick(draft: WorkoutDraft, exercise: number, set: number): WorkoutDraft {
  return updateSet(draft, exercise, set, { done: true });
}

describe('TMR-1: how long the rest is', () => {
  it('TMR-1: the bottom of the planned rest range', () => {
    expect(restSecondsFor(firstExercise(bench()), {})).toBe(120);
    expect(restSecondsFor(firstExercise(startPlanned({ id: 'w', date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise({ restMinSeconds: 60, restMaxSeconds: 90 })] }, deload: false }, 'en')), {})).toBe(60);
  });

  it('TMR-e: an exercise with no plan rests 1:30', () => {
    const own = { ...firstExercise(bench()), prescription: undefined };

    expect(restSecondsFor(own, {})).toBe(90);
  });

  it('TMR-2a: a rest changed on this phone wins', () => {
    expect(restSecondsFor(firstExercise(bench()), { 'barbell-bench-press': 150 })).toBe(150);
  });
});

describe('TMR-1, TMR-6: what comes next', () => {
  it('TMR-a: after set 1 of 3, set 2 of bench press with its weight and reps', () => {
    expect(nextUp(tick(bench(), 0, 0), 0)).toEqual({ kind: 'set', number: 2, of: 3, kg: '82.5', reps: '6' });
  });

  it('TMR-3: when the exercise has no sets left, the next exercise', () => {
    const draft = tick(tick(tick(bench(), 0, 0), 0, 1), 0, 2);

    expect(nextUp(draft, 0)).toEqual({ kind: 'exercise', nameEn: 'Pull-up', nameSr: 'Zgibovi' });
  });

  it('TMR-d, TMR-6: no timer after the last set of the workout; skipped exercises do not count', () => {
    let draft = tick(tick(tick(bench(), 0, 0), 0, 1), 0, 2);
    draft = { ...draft, exercises: draft.exercises.map((exercise, index) => (index === 1 ? { ...exercise, skipped: true } : exercise)) };

    expect(nextUp(draft, 0)).toBeUndefined();
    expect(startRest(draft, 0, AT_18, {})).toBeUndefined();
  });
});

describe('TMR-2, TMR-4: the running timer', () => {
  const timer = () => started(startRest(tick(bench(), 0, 0), 0, AT_18, {}));

  it('TMR-a, TMR-4: counts to a fixed end time', () => {
    expect(timer()).toMatchObject({ workoutId: 'w1', exerciseId: 'barbell-bench-press', seconds: 120, endsAt: AT_18 + seconds(120) });
    expect(restPhase(timer(), AT_18 + seconds(30))).toEqual({ kind: 'rest', leftSeconds: 90, progress: 0.25 });
    expect(restPhase(timer(), AT_18 + seconds(120))).toEqual({ kind: 'go', overSeconds: 0 });
  });

  it('TMR-c: coming back late shows how long ago the rest ended, with no alert', () => {
    const back = AT_18 + seconds(155);

    expect(restPhase(timer(), back)).toEqual({ kind: 'go', overSeconds: 35 });
    expect(shouldAlert(timer(), back)).toBe(false);
    expect(shouldAlert(timer(), AT_18 + seconds(121))).toBe(true);
  });

  it('TMR-3: the Go bar closes by itself 2 minutes after zero', () => {
    expect(restPhase(timer(), AT_18 + seconds(120 + 120))).toEqual({ kind: 'over' });
  });

  it('TMR-b: +15 s twice makes the rest 2:30 and moves the end', () => {
    const later = adjustRest(adjustRest(timer(), 15, AT_18 + seconds(10)), 15, AT_18 + seconds(20));

    expect(later).toMatchObject({ seconds: 150, endsAt: AT_18 + seconds(150) });
  });

  it('TMR-2: -15 s never goes below 0:00 left, and the rest stays between 0:15 and 10:00', () => {
    const shorter = adjustRest(timer(), -15, AT_18 + seconds(110));

    expect(shorter.endsAt).toBe(AT_18 + seconds(110));
    expect(shorter.seconds).toBe(110);
    let short = timer();
    for (let step = 0; step < 10; step += 1) short = adjustRest(short, -15, AT_18);
    expect(short.seconds).toBe(15);
    let long = timer();
    for (let step = 0; step < 40; step += 1) long = adjustRest(long, 15, AT_18);
    expect(long.seconds).toBe(600);
  });
});
