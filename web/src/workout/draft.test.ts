import {
  addExercise,
  addSet,
  copyOf,
  draftProblems,
  editOf,
  moveExercise,
  removeExercise,
  startOwn,
  startPlanned,
  swapExercise,
  toggleSkip,
  toRequest,
  updateSet,
} from './draft';
import { BENCH_ITEM, EXERCISES, PULL_UP, SQUAT_ITEM, UPPER, plannedExercise, workout } from './gymFixtures';

const ID = '22222222-2222-4222-8222-222222222222';
const FINISHED = '2026-12-01T18:30:00.000Z';

describe('GYM-03a: a planned session opens pre-filled', () => {
  const draft = startPlanned({ id: ID, date: '2026-12-01', session: UPPER, deload: false }, 'en');

  it('PRG-7: has the planned exercises with the suggested weight and target reps', () => {
    expect(draft.sessionType).toBe('UPPER');
    expect(draft.exercises.map((exercise) => exercise.exerciseId)).toEqual(['barbell-bench-press', 'pull-up']);
    expect(draft.exercises[0]?.sets).toEqual([
      { kg: '82.5', reps: '6', done: false },
      { kg: '82.5', reps: '6', done: false },
      { kg: '82.5', reps: '6', done: false },
    ]);
  });

  it('GYM-03f: keeps quarter kilos', () => {
    const quarter = startPlanned(
      { id: ID, date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise({ suggestion: { loadKg: 82.25, targetReps: [6], reason: 'ADD_REPS' } })] }, deload: false },
      'en',
    );

    expect(quarter.exercises[0]?.sets[0]?.kg).toBe('82.25');
  });

  it('ONB-4: shows the weight with the language decimal mark', () => {
    const serbian = startPlanned({ id: ID, date: '2026-12-01', session: UPPER, deload: false }, 'sr-Latn');

    expect(serbian.exercises[0]?.sets[0]?.kg).toBe('82,5');
  });

  it('GYM-03d: has an empty weight the first time', () => {
    const first = startPlanned(
      { id: ID, date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise({ suggestion: { targetReps: [8, 8], reason: 'FIRST_TIME' } })] }, deload: false },
      'en',
    );

    expect(first.exercises[0]?.sets).toEqual([
      { kg: '', reps: '8', done: false },
      { kg: '', reps: '8', done: false },
    ]);
  });

  it('GYM-03f: a body-weight exercise has no weight', () => {
    expect(draft.exercises[1]?.sets[0]).toEqual({ kg: '', reps: '10', done: false });
  });
});

describe('GYM-03: a finished draft becomes the workout request', () => {
  const draft = startPlanned({ id: ID, date: '2026-12-01', session: UPPER, deload: false }, 'en');

  it('GYM-03a: sends what was entered, with the session date', () => {
    const changed = updateSet(draft, 0, 2, { reps: '5', kg: '82,5' });

    expect(toRequest(changed, FINISHED)).toEqual({
      date: '2026-12-01',
      sessionType: 'UPPER',
      finishedAt: FINISHED,
      exercises: [
        { exerciseId: 'barbell-bench-press', skipped: false, sets: [{ loadKg: 82.5, reps: 6 }, { loadKg: 82.5, reps: 6 }, { loadKg: 82.5, reps: 5 }] },
        { exerciseId: 'pull-up', skipped: false, sets: [{ reps: 10 }, { reps: 10 }, { reps: 10 }] },
      ],
    });
  });

  it('GYM-03b: a skipped exercise is sent as skipped, without sets', () => {
    const skipped = toggleSkip(draft, 1);

    expect(toRequest(skipped, FINISHED).exercises[1]).toEqual({ exerciseId: 'pull-up', skipped: true, sets: [] });
  });

  it('GYM-03c: sends the RIR of the last set when given', () => {
    const withRir = { ...draft, exercises: draft.exercises.map((exercise, index) => (index === 0 ? { ...exercise, rir: '2' } : exercise)) };

    expect(toRequest(withRir, FINISHED).exercises[0]?.lastSetRir).toBe(2);
  });
});

describe('GYM-03f: the checks before Finish', () => {
  const draft = startPlanned({ id: ID, date: '2026-12-01', session: UPPER, deload: false }, 'en');

  it('finds no problem in a good draft', () => {
    expect(draftProblems(draft)).toEqual([]);
  });

  it('needs a weight for a loaded exercise', () => {
    expect(draftProblems(updateSet(draft, 0, 1, { kg: '' }))).toEqual([{ exercise: 0, set: 1, rule: 'LOAD_MISSING' }]);
  });

  it('takes weights from 0 to 500 kg in steps of 0.25 kg', () => {
    expect(draftProblems(updateSet(draft, 0, 0, { kg: '82.6' }))).toEqual([{ exercise: 0, set: 0, rule: 'LOAD_OUT_OF_RANGE' }]);
    expect(draftProblems(updateSet(draft, 0, 0, { kg: '500.25' }))).toEqual([{ exercise: 0, set: 0, rule: 'LOAD_OUT_OF_RANGE' }]);
    expect(draftProblems(updateSet(draft, 0, 0, { kg: '0' }))).toEqual([]);
  });

  it('takes whole reps from 0 to 100', () => {
    expect(draftProblems(updateSet(draft, 1, 0, { reps: '' }))).toEqual([{ exercise: 1, set: 0, rule: 'REPS_OUT_OF_RANGE' }]);
    expect(draftProblems(updateSet(draft, 1, 0, { reps: '101' }))).toEqual([{ exercise: 1, set: 0, rule: 'REPS_OUT_OF_RANGE' }]);
    expect(draftProblems(updateSet(draft, 1, 0, { reps: '7.5' }))).toEqual([{ exercise: 1, set: 0, rule: 'REPS_OUT_OF_RANGE' }]);
  });

  it('GYM-03c: takes an RIR from 0 to 5', () => {
    const bad = { ...draft, exercises: draft.exercises.map((exercise) => ({ ...exercise, rir: '6' })) };

    expect(draftProblems(bad)).toEqual([
      { exercise: 0, rule: 'RIR_OUT_OF_RANGE' },
      { exercise: 1, rule: 'RIR_OUT_OF_RANGE' },
    ]);
  });

  it('GYM-03b: does not check a skipped exercise', () => {
    expect(draftProblems(toggleSkip(updateSet(draft, 0, 0, { kg: '' }), 0))).toEqual([]);
  });

  it('needs at least one exercise', () => {
    expect(draftProblems(startOwn(ID, '2026-12-01'))).toEqual([{ rule: 'NO_EXERCISES' }]);
  });
});

describe('GYM-05: swap', () => {
  const draft = startPlanned({ id: ID, date: '2026-12-01', session: UPPER, deload: false }, 'en');
  const dumbbell = plannedExercise({ exerciseId: 'dumbbell-bench-press', nameEn: 'Dumbbell bench press', suggestion: { loadKg: 30, targetReps: [8, 8, 8], reason: 'ADD_REPS' } });

  it('GYM-05b, GYM-05c: the swapped-in exercise has its own weight and remembers the planned one', () => {
    const swapped = swapExercise(draft, 0, dumbbell, 'en');

    expect(swapped.exercises[0]).toMatchObject({ exerciseId: 'dumbbell-bench-press', plannedExerciseId: 'barbell-bench-press', position: 1 });
    expect(swapped.exercises[0]?.sets[0]).toEqual({ kg: '30', reps: '8', done: false });
    expect(toRequest(swapped, FINISHED).exercises[0]?.plannedExerciseId).toBe('barbell-bench-press');
  });

  it('GYM-05b: swapping back to the planned exercise forgets the swap', () => {
    const back = swapExercise(swapExercise(draft, 0, dumbbell, 'en'), 0, plannedExercise(), 'en');

    expect(back.exercises[0]?.plannedExerciseId).toBeUndefined();
  });
});

describe('GYM-07: own workouts', () => {
  it('GYM-07a: starts empty, with no session type', () => {
    const own = startOwn(ID, '2026-12-01');

    expect(own).toMatchObject({ id: ID, date: '2026-12-01', exercises: [] });
    expect(own.sessionType).toBeUndefined();
  });

  it('GYM-07b: adds an exercise with one empty set, or the sets of last time', () => {
    const squat = SQUAT_ITEM;
    const fresh = addExercise(startOwn(ID, '2026-12-01'), squat, undefined, 'en');
    const repeated = addExercise(startOwn(ID, '2026-12-01'), squat, { date: '2026-11-28', sets: [{ loadKg: 100, reps: 5 }, { loadKg: 100, reps: 5 }] }, 'en');

    expect(fresh.exercises[0]).toMatchObject({ exerciseId: 'barbell-back-squat', nameSr: 'Čučanj sa šipkom', sets: [{ kg: '', reps: '', done: false }] });
    expect(repeated.exercises[0]?.sets).toEqual([
      { kg: '100', reps: '5', done: false },
      { kg: '100', reps: '5', done: false },
    ]);
    expect(repeated.exercises[0]?.lastResult?.date).toBe('2026-11-28');
  });

  it('GYM-07b: adds a set like the one before, up to 10', () => {
    let own = addExercise(startOwn(ID, '2026-12-01'), BENCH_ITEM, { date: '2026-11-28', sets: [{ loadKg: 60, reps: 10 }] }, 'en');
    own = addSet(own, 0);

    expect(own.exercises[0]?.sets[1]).toEqual({ kg: '60', reps: '10', done: false });
    for (let i = 0; i < 12; i++) own = addSet(own, 0);
    expect(own.exercises[0]?.sets).toHaveLength(10);
  });

  it('GYM-07b: reorders and removes exercises', () => {
    let own = startOwn(ID, '2026-12-01');
    for (const item of EXERCISES.slice(0, 3)) own = addExercise(own, item, undefined, 'en');

    own = moveExercise(own, 2, -1);
    expect(own.exercises.map((exercise) => exercise.exerciseId)).toEqual(['barbell-bench-press', 'barbell-back-squat', 'pull-up']);
    own = moveExercise(own, 0, -1);
    expect(own.exercises[0]?.exerciseId).toBe('barbell-bench-press');
    own = removeExercise(own, 1);
    expect(own.exercises.map((exercise) => exercise.exerciseId)).toEqual(['barbell-bench-press', 'pull-up']);
  });

  it('GYM-07d: a copy has new id and date, and the sets lifted then without the skipped exercises', () => {
    const copy = copyOf(workout(), { id: ID, date: '2026-12-01' }, EXERCISES, 'en');

    expect(copy).toMatchObject({ id: ID, date: '2026-12-01' });
    expect(copy.sessionType).toBeUndefined();
    expect(copy.exercises).toHaveLength(1);
    expect(copy.exercises[0]).toMatchObject({ exerciseId: 'barbell-bench-press', nameEn: 'Bench press', rir: '' });
    expect(copy.exercises[0]?.sets).toEqual([
      { kg: '80', reps: '8', done: false },
      { kg: '80', reps: '7', done: false },
    ]);
  });
});

describe('GYM-03h: correcting a finished workout', () => {
  it('keeps the id, date and session, and marks the sets as done', () => {
    const edit = editOf(workout(), [PULL_UP, plannedExercise()], EXERCISES, 'en');

    expect(edit).toMatchObject({ id: workout().id, date: '2026-11-30', sessionType: 'UPPER' });
    expect(edit.exercises[0]).toMatchObject({ rir: '2', skipped: false, prescription: { repsMin: 6, repsMax: 8 } });
    expect(edit.exercises[0]?.sets[0]).toEqual({ kg: '80', reps: '8', done: true });
    expect(edit.exercises[1]).toMatchObject({ exerciseId: 'pull-up', skipped: true, position: 2 });
    expect(edit.exercises[1]?.sets).toHaveLength(3);
    expect(edit.exercises[1]?.sets[0]).toEqual({ kg: '', reps: '10', done: false });
  });

  it('WRK-8: is marked as a correction, unlike a new workout', () => {
    expect(editOf(workout(), [], EXERCISES, 'en').correction).toBe(true);
    expect(startOwn(ID, '2026-12-01').correction).toBeUndefined();
  });
});

describe('HOW-2a: the draft keeps each exercise muscles for the how-to sheet', () => {
  it('HOW-2a: planned, added and swapped exercises carry their main and secondary muscles', () => {
    const planned = startPlanned({ id: 'w1', date: '2026-12-01', session: UPPER, deload: false }, 'en');
    const added = addExercise(startOwn('w2', '2026-12-01'), SQUAT_ITEM, undefined, 'en');
    const swapped = swapExercise(planned, 0, plannedExercise({ exerciseId: 'push-up', primaryMuscle: 'CHEST', secondaryMuscles: ['TRICEPS'] }), 'en');

    expect(planned.exercises[1]).toMatchObject({ primaryMuscle: 'BACK', secondaryMuscles: ['BICEPS'] });
    expect(added.exercises[0]).toMatchObject({ primaryMuscle: 'QUADS', secondaryMuscles: ['HAMSTRINGS_GLUTES', 'CORE'] });
    expect(swapped.exercises[0]).toMatchObject({ primaryMuscle: 'CHEST', secondaryMuscles: ['TRICEPS'] });
  });
});
