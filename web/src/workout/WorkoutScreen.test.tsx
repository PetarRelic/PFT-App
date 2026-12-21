import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import type { Workout, WorkoutRequest } from '../api/gymTypes';
import { renderWithI18n } from '../test/renderWithI18n';
import { startOwn, startPlanned, type WorkoutDraft } from './draft';
import { EXERCISES, PULL_UP, UPPER, plannedExercise, workout } from './gymFixtures';
import { memoryStore } from './localWorkouts';
import { WorkoutScreen, type WorkoutApi } from './WorkoutScreen';
import { WorkoutSync } from './workoutSync';
import type { RestTimer } from './restTimer/restRules';
import { restStore } from './restTimer/restStore';
import type { RestTimerDeps } from './restTimer/useRestTimer';

const OWNER = 'petar@mail.com';
const NOW = new Date('2026-12-01T18:30:00.000Z');
const planned = startPlanned({ id: 'w-1', date: '2026-12-01', session: UPPER, deload: false }, 'en');

type Answer = 'saves' | 'is offline' | 'refuses';

function setUp(initial: WorkoutDraft, answer: Answer = 'saves', apiOverrides: Partial<WorkoutApi> = {}) {
  const store = memoryStore();
  const save = vi.fn(async (id: string, request: WorkoutRequest): Promise<Workout> => {
    if (answer === 'is offline') throw new ApiError(0, 'NETWORK');
    if (answer === 'refuses') throw new ApiError(422, 'WORKOUT_INVALID', [{ rule: 'DATE_IN_FUTURE' }]);
    return { ...request, id, late: false, deload: false };
  });
  const sync = new WorkoutSync(store, save, OWNER);
  const api: WorkoutApi = {
    getSwapOptions: vi.fn(async () => [plannedExercise({ exerciseId: 'dumbbell-bench-press', nameEn: 'Dumbbell bench press', suggestion: { loadKg: 30, targetReps: [8, 8, 8], reason: 'ADD_REPS' } })]),
    listExercises: vi.fn(async () => EXERCISES),
    createOwnExercise: vi.fn(async ({ name, bodyweight }) => ({ id: 'own:new', nameEn: name, nameSr: name, bodyweight, own: true, secondaryMuscles: [] })),
    getLastResult: vi.fn(async () => undefined),
    listWorkouts: vi.fn(async () => [workout()]),
    ...apiOverrides,
  };
  const onClose = vi.fn();
  renderWithI18n(<WorkoutScreen initial={initial} sync={sync} api={api} onClose={onClose} now={() => NOW} />);
  return { sync, save, store, api, onClose };
}

function weightOf(set: number) {
  return screen.getByRole('textbox', { name: `Set ${set} weight in kg` });
}

function repsOf(set: number) {
  return screen.getByRole('textbox', { name: `Set ${set} reps` });
}

describe('WorkoutScreen: a planned session', () => {
  it('UI-3, GYM-03a: shows one exercise at a time, pre-filled', async () => {
    setUp(planned);

    expect(await screen.findByRole('heading', { name: 'Upper body' })).toBeInTheDocument();
    expect(screen.getByText('Exercise 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument();
    expect(screen.getByText('3 sets · 6 to 8 reps · rest 2:00 to 3:00 · RIR 1 to 2')).toBeInTheDocument();
    expect(weightOf(1)).toHaveValue('82.5');
    expect(repsOf(3)).toHaveValue('6');
  });

  it('GYM-04d: explains the suggested weight', async () => {
    setUp(planned);

    expect(await screen.findByText('Up to 82.5 kg: you hit the top of the range on every set.')).toBeInTheDocument();
  });

  it('GYM-03e: shows the last result', async () => {
    const withLast = startPlanned(
      { id: 'w-1', date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise({ lastResult: { date: '2026-11-28', sets: [{ loadKg: 80, reps: 8 }, { loadKg: 80, reps: 8 }] } })] }, deload: false },
      'en',
    );
    setUp(withLast);

    expect(await screen.findByText('Last time: 80 kg × 8, 8')).toBeInTheDocument();
  });

  it('GYM-03d: the first time, the weight is empty with a hint', async () => {
    const first = startPlanned(
      { id: 'w-1', date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise({ suggestion: { targetReps: [8, 8, 8], reason: 'FIRST_TIME' } })] }, deload: false },
      'en',
    );
    setUp(first);

    expect(await screen.findByText('Choose a weight you can lift for 8 reps with 1 to 2 reps left.')).toBeInTheDocument();
    expect(weightOf(1)).toHaveValue('');
  });

  it('WRK-2: every change is kept on the phone straight away', async () => {
    const { store } = setUp(planned);

    await userEvent.clear(await screen.findByRole('textbox', { name: 'Set 2 reps' }));
    await userEvent.type(repsOf(2), '5');

    await waitFor(async () => expect((await store.all(OWNER))[0]?.draft.exercises[0]?.sets[1]?.reps).toBe('5'));
    expect(screen.getByText('Kept on this phone')).toBeInTheDocument();
  });

  it('UI-3: ticks a set as done', async () => {
    setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    expect(screen.getByRole('button', { name: 'Set 1 done, tap to undo' })).toBeInTheDocument();
  });

  it('GYM-03f: a body-weight exercise has no weight field', async () => {
    setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'Next exercise' }));

    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Set 1 weight in kg' })).not.toBeInTheDocument();
    expect(repsOf(1)).toHaveValue('10');
  });

  it('GYM-03b: Skip marks the exercise skipped and moves on, and it can be undone', async () => {
    setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'Skip' }));
    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Bench press/ }));
    expect(screen.getByText('Skipped. It does not count for progression.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo skip' }));
    expect(weightOf(1)).toBeInTheDocument();
  });

  it('GYM-05: Swap offers other exercises for the slot and replaces it for this session', async () => {
    const { api } = setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'Swap' }));
    expect(api.getSwapOptions).toHaveBeenCalledWith('2026-12-01', 1);
    await userEvent.click(await screen.findByRole('button', { name: 'Dumbbell bench press' }));

    expect(screen.getByRole('heading', { name: 'Dumbbell bench press' })).toBeInTheDocument();
    expect(weightOf(1)).toHaveValue('30');
  });

  it('HOW-2: the exercise card and each swap option have How to', async () => {
    setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'How to: Bench press' }));
    expect(screen.getByRole('dialog', { name: 'How to: Bench press' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.click(screen.getByRole('button', { name: 'Swap' }));

    expect(await screen.findByRole('button', { name: 'How to: Dumbbell bench press' })).toBeInTheDocument();
  });

  it('MED-5: opening the workout loads its exercises pictures in the background', async () => {
    const prefetch = vi.fn();
    renderWithI18n(<WorkoutScreen initial={planned} sync={new WorkoutSync(memoryStore(), vi.fn(), OWNER)} api={{} as WorkoutApi} onClose={vi.fn()} prefetch={prefetch} />);

    await screen.findByRole('heading', { name: 'Bench press' });
    expect(prefetch).toHaveBeenCalledTimes(1);
    expect(prefetch).toHaveBeenCalledWith(['barbell-bench-press', 'pull-up']);
  });

  it('HOW-3: an own exercise has no How to', async () => {
    setUp({ ...startOwn('w-2', '2026-12-01'), exercises: [{ exerciseId: 'own:sled', nameEn: 'Sled push', nameSr: 'Sled push', bodyweight: false, skipped: false, rir: '', sets: [{ kg: '', reps: '', done: false }] }] });

    expect(await screen.findByRole('heading', { name: /Sled push/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /How to/ })).not.toBeInTheDocument();
  });

  it('GYM-03f: Finish stops at the first problem and says what to fix', async () => {
    const { save } = setUp(planned);

    await userEvent.clear(await screen.findByRole('textbox', { name: 'Set 2 weight in kg' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument();
    expect(screen.getByText('Enter the weight.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it('WRK-1, WRK-4: Finish sends the workout and shows Saved', async () => {
    const { save, onClose } = setUp(planned);

    await userEvent.click(await screen.findByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(await screen.findByRole('heading', { name: 'Workout finished' })).toBeInTheDocument();
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith('w-1', expect.objectContaining({ date: '2026-12-01', sessionType: 'UPPER', finishedAt: NOW.toISOString() }));
    await userEvent.click(screen.getByRole('button', { name: 'Back to Today' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('WRK-3: offline, Finish keeps it on the phone to sync later', async () => {
    setUp(planned, 'is offline');

    await userEvent.click(await screen.findByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(await screen.findByText('Saved on this phone, will sync')).toBeInTheDocument();
  });

  it('WRK-5: a refused workout shows the reason and can be fixed or discarded', async () => {
    const { store, onClose } = setUp(planned, 'refuses');

    await userEvent.click(await screen.findByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(await screen.findByText("The workout's date is in the future.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fix it' }));
    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(await store.all(OWNER)).toEqual([]);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('WorkoutScreen: an own workout (GYM-07)', () => {
  const own = startOwn('w-2', '2026-12-01');

  it('GYM-07a, GYM-03g: the date can be moved up to 7 days back, and is saved with the workout', async () => {
    const { save } = setUp(own);

    const date = await screen.findByRole('combobox', { name: 'Date' });
    expect(within(date).getAllByRole('option')).toHaveLength(8);
    await userEvent.selectOptions(date, '2026-11-28');
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Pull-up' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Set 1 reps' }), '8');
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    await waitFor(() => expect(save).toHaveBeenCalledWith('w-2', expect.objectContaining({ date: '2026-11-28' })));
  });

  it('GYM-07a: a planned session keeps its date', async () => {
    setUp(planned);
    await screen.findByRole('heading', { name: 'Upper body' });

    expect(screen.queryByRole('combobox', { name: 'Date' })).not.toBeInTheDocument();
  });

  it('GYM-07a: starts empty', async () => {
    setUp(own);

    expect(await screen.findByRole('heading', { name: 'Own workout' })).toBeInTheDocument();
    expect(screen.getByText('Add your first exercise, or copy an earlier workout.')).toBeInTheDocument();
  });

  it('GYM-07b, GYM-07e: adds a catalogue exercise found in my language, with its last result', async () => {
    const { api } = setUp(own, 'saves', { getLastResult: vi.fn(async () => ({ date: '2026-11-28', sets: [{ loadKg: 100, reps: 5 }] })) });

    await userEvent.click(await screen.findByRole('button', { name: 'Add exercise' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'squat');
    await userEvent.click(await screen.findByRole('button', { name: 'Back squat' }));

    expect(api.getLastResult).toHaveBeenCalledWith('barbell-back-squat');
    expect(await screen.findByRole('heading', { name: 'Back squat' })).toBeInTheDocument();
    expect(screen.getByText('Last time: 100 kg × 5')).toBeInTheDocument();
    expect(weightOf(1)).toHaveValue('100');
  });

  it('GYM-07c: adds an own exercise by name', async () => {
    const { api } = setUp(own);

    await userEvent.click(await screen.findByRole('button', { name: 'Add exercise' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'Farmer walk');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Body weight exercise (no kg)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add "Farmer walk" as my own exercise' }));

    expect(api.createOwnExercise).toHaveBeenCalledWith({ name: 'Farmer walk', bodyweight: true });
    expect(await screen.findByRole('heading', { name: /Farmer walk/ })).toBeInTheDocument();
  });

  it('GYM-07b: removes an exercise', async () => {
    const { store } = setUp(own);
    await userEvent.click(await screen.findByRole('button', { name: 'Add exercise' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Pull-up' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Remove exercise' }));

    expect(screen.getByText('Add your first exercise, or copy an earlier workout.')).toBeInTheDocument();
    await waitFor(async () => expect((await store.all(OWNER))[0]?.draft.exercises).toEqual([]));
  });

  it('GYM-07d: copies an earlier workout', async () => {
    setUp(own);

    await userEvent.click(await screen.findByRole('button', { name: 'Copy an earlier workout' }));
    await userEvent.click(await screen.findByRole('button', { name: /Bench press/ }));

    expect(await screen.findByRole('heading', { name: 'Bench press' })).toBeInTheDocument();
    expect(weightOf(1)).toHaveValue('80');
    expect(repsOf(2)).toHaveValue('7');
    expect(screen.getByText('Exercise 1 of 1')).toBeInTheDocument();
  });
});

describe('WorkoutScreen: lists', () => {
  it('UI-3: lists every exercise and jumps to the one tapped', async () => {
    setUp(startPlanned({ id: 'w-1', date: '2026-12-01', session: { type: 'UPPER', exercises: [plannedExercise(), PULL_UP] }, deload: false }, 'en'));

    const list = await screen.findByRole('list', { name: 'All exercises' });
    await userEvent.click(within(list).getByRole('button', { name: /Pull-up/ }));

    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument();
  });
});


describe('WorkoutScreen: leaving with Back (WRK-7)', () => {
  const own = startOwn('w-2', '2026-12-01');

  async function changeTheDate() {
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Date' }), '2026-11-29');
  }

  it('leaves without asking when nothing was changed, and keeps nothing', async () => {
    const { store, onClose } = setUp(own);

    await userEvent.click(await screen.findByRole('button', { name: 'Back' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
    expect(await store.all(OWNER)).toEqual([]);
  });

  it('asks before leaving a changed workout, and Keep for later keeps it on the phone', async () => {
    const { store, onClose } = setUp(own);
    await changeTheDate();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    const question = await screen.findByRole('dialog', { name: 'Leave this workout?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Keep for later' }));

    expect(onClose).toHaveBeenCalled();
    expect(await store.all(OWNER)).toEqual([expect.objectContaining({ state: 'open', draft: expect.objectContaining({ id: 'w-2', date: '2026-11-29' }) })]);
  });

  it('Discard removes the changed workout from the phone', async () => {
    const { store, onClose } = setUp(own);
    await changeTheDate();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(await store.all(OWNER)).toEqual([]);
  });

  it('closing the question stays in the workout', async () => {
    const { onClose } = setUp(own);
    await changeTheDate();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Own workout' })).toBeInTheDocument();
  });
});

describe('WorkoutScreen: the rest timer (TMR)', () => {
  let clock: number;
  let alert: ReturnType<typeof vi.fn<(soundOn: boolean) => void>>;

  beforeEach(() => {
    localStorage.clear();
    clock = NOW.getTime();
    alert = vi.fn<(soundOn: boolean) => void>();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });
  afterEach(() => vi.useRealTimers());

  function openTimed(initial: WorkoutDraft = planned) {
    const deps: RestTimerDeps = { store: restStore, alert, prepareSound: vi.fn(), tickMs: 500 };
    const sync = new WorkoutSync(memoryStore(), vi.fn(), OWNER);
    renderWithI18n(<WorkoutScreen initial={initial} sync={sync} api={{} as WorkoutApi} onClose={vi.fn()} now={() => new Date(clock)} prefetch={vi.fn()} restTimer={deps} />);
  }

  function passSeconds(seconds: number) {
    act(() => {
      clock += seconds * 1000;
      vi.advanceTimersByTime(500);
    });
  }

  const bar = () => screen.getByRole('region', { name: 'Rest timer' });

  it('TMR-a, TMR-1, TMR-2: ticking set 1 starts a 2:00 rest that shows the next set', async () => {
    openTimed();

    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    expect(within(bar()).getByText('2:00')).toBeInTheDocument();
    expect(within(bar()).getByText(/Next: set 2 of 3/)).toHaveTextContent('82.5 kg × 6');
    passSeconds(30);
    expect(within(bar()).getByText('1:30')).toBeInTheDocument();
  });

  it('TMR-a, TMR-3: at zero says Go once, with one alert', async () => {
    openTimed();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    passSeconds(120);
    passSeconds(1);

    expect(within(bar()).getAllByText('Go: set 2 of 3').length).toBeGreaterThan(0);
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith(true);
  });

  it('TMR-b, TMR-2a: +15 s twice makes 2:30, remembered for the next rest', async () => {
    openTimed();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    await userEvent.click(within(bar()).getByRole('button', { name: '+15 s, add 15 seconds' }));
    await userEvent.click(within(bar()).getByRole('button', { name: '+15 s, add 15 seconds' }));

    expect(within(bar()).getByText('2:30')).toBeInTheDocument();
    await userEvent.click(within(bar()).getByRole('button', { name: 'Skip' }));
    expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark set 2 done' }));
    expect(within(bar()).getByText('2:30')).toBeInTheDocument();
  });

  it('TMR-2: -15 s takes 15 seconds off', async () => {
    openTimed();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    await userEvent.click(within(bar()).getByRole('button', { name: '−15 s, take off 15 seconds' }));

    expect(within(bar()).getByText('1:45')).toBeInTheDocument();
  });

  it('TMR-d, TMR-6: no timer after the last set of the workout', async () => {
    const draft = { ...planned, exercises: planned.exercises.slice(0, 1).map((exercise) => ({ ...exercise, sets: [{ kg: '80', reps: '8', done: false }] })) };
    openTimed(draft);

    await userEvent.click(await screen.findByRole('button', { name: 'Mark set 1 done' }));

    expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument();
  });

  it('TMR-c, TMR-4: reopening after the rest ended shows how long ago, with no alert', async () => {
    const ended: RestTimer = {
      workoutId: planned.id,
      exerciseId: 'barbell-bench-press',
      startedAt: clock - 155_000,
      endsAt: clock - 35_000,
      seconds: 120,
      next: { kind: 'set', number: 2, of: 3, kg: '82.5', reps: '6' },
    };
    restStore.saveTimer(ended);

    openTimed();

    expect(await screen.findByText('Rest over 0:35 ago')).toBeInTheDocument();
    expect(alert).not.toHaveBeenCalled();
  });
});
