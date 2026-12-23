import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { entry, mealDay } from '../meals/mealsFixtures';
import { checkIn, progress } from '../progress/progressFixtures';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { startOwn } from '../workout/draft';
import { today } from '../workout/gymFixtures';
import { TodayScreen } from './TodayScreen';

/** A clock at this UTC time; Belgrade is one hour ahead in winter. */
const at = (time: string, date = '2026-12-01') => () => new Date(`${date}T${time}:00Z`);
const MORNING = at('08:00');
const EVENING = at('17:00');
const CHECK_IN_WAITS = 'Your weekly check-in is waiting for an answer';
const line = () => screen.findByRole('region', { name: 'Sleep and weight' });

function setUp(overrides: Partial<Parameters<typeof TodayScreen>[0]> = {}) {
  const props = {
    loadToday: vi.fn(async () => today({ deload: true })),
    refreshKey: 0,
    localWorkouts: [],
    onStart: vi.fn(),
    onLog: vi.fn(),
    onOpenCheckIn: vi.fn(),
    onEdit: vi.fn(),
    onContinue: vi.fn(),
    onDiscard: vi.fn(),
    progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ days: [] })) }),
    loadMealDay: vi.fn(async (date: string) => mealDay({ date, eaten: { kcal: 640, proteinG: 52, fatG: 20, carbsG: 30 } })),
    onOpenMeals: vi.fn(),
    dinnerApi: fakeApi(),
    /** 14:00 in Belgrade: after the morning, before the dinner time. */
    now: at('13:00'),
    ...overrides,
  };
  const view = renderWithI18n(<TodayScreen {...props} />);
  return { ...props, view };
}

function follows(first: HTMLElement, second: HTMLElement) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('TodayScreen', () => {
  describe('ORG-1d: the order', () => {
    const inOrder = (...cards: HTMLElement[]) => cards.slice(1).every((card, index) => follows(cards[index] as HTMLElement, card));

    it('morning card, workout to do, calories, meals, then the check-in', async () => {
      const suggestion = { kcalChange: 100, stepChange: 0, targetKcal: 2310, stepTarget: 8000 };
      setUp({ now: MORNING, progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ days: [], waistDue: true, checkIn: checkIn({ result: 'TOO_FAST', suggestion }) })) }) });

      const morning = await screen.findByRole('form', { name: 'Good morning' });
      const workout = await screen.findByRole('region', { name: 'Training day' });
      const calories = await screen.findByRole('region', { name: 'Calories today' });
      const meals = screen.getByRole('heading', { name: 'Meals' });
      const waist = screen.getByRole('region', { name: 'Measure your waist' });
      expect(inOrder(morning, workout, calories, meals, screen.getByRole('button', { name: CHECK_IN_WAITS }), waist)).toBe(true);
    });

    it('a rest day comes after the meals, with the workouts kept on this phone right after it, then sleep and weight', async () => {
      const rest = today({ day: { date: '2026-12-01', status: 'REST', workouts: [] } });
      setUp({ loadToday: vi.fn(async () => rest), localWorkouts: [{ owner: 'petar@mail.com', state: 'open', draft: startOwn('w-1', '2026-12-01') }] });

      const workout = await screen.findByRole('region', { name: "Today's workout" });
      const meals = await screen.findByRole('heading', { name: 'Meals' });
      expect(inOrder(meals, workout, screen.getByText('Not finished yet'), await line())).toBe(true);
    });

    it('a workout not done yet stays on top at dinner time', async () => {
      setUp({ now: EVENING });

      const workout = await screen.findByRole('region', { name: 'Training day' });
      expect(inOrder(workout, await screen.findByRole('region', { name: 'Calories today' }), await screen.findByRole('list', { name: 'Dinners' }))).toBe(true);
    });
  });

  it('HOME-01a: the date line names the day and the plan week', async () => {
    setUp();

    expect(await screen.findByText('Tuesday, December 1 · Week 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  });

  it('HOME-01a: without the plan the week is left out', async () => {
    setUp({ loadToday: vi.fn(async () => today({ followPlan: false, weekNumber: undefined })) });

    expect(await screen.findByText('Tuesday, December 1')).toBeInTheDocument();
  });

  it('HOME-01b: the ring counts what was eaten today', async () => {
    setUp();

    expect(await screen.findByRole('img', { name: '640 of 2,210 kcal eaten, 1,570 left' })).toBeInTheDocument();
  });

  it('HOME-01h: the targets card is no longer on Today', async () => {
    setUp();

    await screen.findByText('Upper body');
    expect(screen.queryByRole('heading', { name: 'Your daily targets' })).not.toBeInTheDocument();
  });

  it('HOME-01e: Pick on an empty slot opens Meals on that slot', async () => {
    const { onOpenMeals } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Pick Dinner' }));

    expect(onOpenMeals).toHaveBeenCalledWith('DINNER');
  });

  it('HOME-01i: a card that fails offers Try again, and the other cards still work', async () => {
    const loadMealDay = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(mealDay());
    setUp({ loadMealDay });

    expect(await screen.findByText('Upper body')).toBeInTheDocument();
    const tries = await screen.findAllByRole('button', { name: 'Try again' });
    expect(tries.length).toBeGreaterThan(0);
    await userEvent.click(tries[0] as HTMLElement);

    expect(await screen.findByRole('region', { name: 'Calories today' })).toBeInTheDocument();
  });

  it('HOME-01i: a card shows a busy skeleton while it loads', async () => {
    setUp({ loadMealDay: vi.fn(() => new Promise<never>(() => undefined)) });

    await screen.findByText('Upper body');
    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
  });

  it('PERF-7: after 3 seconds without an answer it says the server is waking', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setUp({ loadToday: vi.fn(() => new Promise<never>(() => undefined)) });
    await screen.findAllByLabelText('Loading');

    act(() => vi.advanceTimersByTime(3000));

    expect(await screen.findByText('Waking the server, this can take up to a minute.')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('GYM-02d: starts the session with the deload week mark', async () => {
    const { onStart } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));

    expect(onStart).toHaveBeenCalledWith(today().day, true);
  });

  it('HOME-01g, WRK-4: lists the workouts kept on this phone', async () => {
    setUp({ localWorkouts: [{ owner: 'petar@mail.com', state: 'open', draft: startOwn('w-1', '2026-12-01') }] });

    expect(await screen.findByText('Not finished yet')).toBeInTheDocument();
  });

  it('ORG-7e: Add on the line opens the short sleep and weight form', async () => {
    const { onLog } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Add sleep and weight' }));

    expect(onLog).toHaveBeenCalledWith('sleepWeight');
  });

  describe('ORG-9b: the check-in line', () => {
    const suggestion = { kcalChange: 100, stepChange: 0, targetKcal: 2310, stepTarget: 8000 };
    const withCheckIn = (answer?: 'ACCEPTED' | 'DISMISSED') =>
      setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn({ result: 'TOO_FAST', suggestion, answer }) })) }) });

    it('shows one check-in line on Today only while it waits for an answer', async () => {
      const { onOpenCheckIn } = withCheckIn();

      await userEvent.click(await screen.findByRole('button', { name: CHECK_IN_WAITS }));

      expect(onOpenCheckIn).toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
    });

    it('is gone once answered', async () => {
      withCheckIn('ACCEPTED');

      await line();
      expect(screen.queryByRole('button', { name: CHECK_IN_WAITS })).not.toBeInTheDocument();
    });
  });

  it('HOME-01g: a check-in with nothing to change stays on Progress only', async () => {
    setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn() })) }) });

    await line();
    expect(screen.queryByText(/On track/)).not.toBeInTheDocument();
  });

  it('ORG-9c, PROG-05b: shows the waist reminder when it is due, and Log opens its form', async () => {
    const { onLog } = setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ waistDue: true })) }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Log waist' }));

    expect(onLog).toHaveBeenCalledWith('waist');
  });

  describe('ORG-1a: morning card', () => {
    const card = () => screen.queryByRole('form', { name: 'Good morning' });

    it('is there in the morning instead of the line', async () => {
      setUp({ now: MORNING });

      await vi.waitFor(() => expect(card()).toBeInTheDocument());
      expect(screen.queryByRole('region', { name: 'Sleep and weight' })).not.toBeInTheDocument();
    });

    it('is not there after noon or offline', async () => {
      setUp({ now: at('11:00') });
      await line();
      expect(card()).not.toBeInTheDocument();
      cleanup();

      setUp({ now: MORNING, readOnly: true });
      await line();
      expect(card()).not.toBeInTheDocument();
    });

    it('ORG-1c: after Save it says so and becomes the line', async () => {
      const getProgress = vi
        .fn()
        .mockResolvedValueOnce(progress({ days: [] }))
        .mockResolvedValue(progress({ days: [{ date: '2026-12-01', sleepHours: 7, weightKg: 92.4 }] }));
      const progressApi = fakeApi({ getProgress });
      setUp({ now: MORNING, progressApi });

      await userEvent.type(await screen.findByLabelText('Hours slept'), '7');
      await userEvent.type(screen.getByLabelText('Morning weight'), '92.4');
      await userEvent.click(within(card() as HTMLElement).getByRole('button', { name: 'Save' }));

      expect(await screen.findByText('Slept 7 h, 92.4 kg')).toBeInTheDocument();
      expect(screen.getByText('Saved')).toBeInTheDocument();
      expect(card()).not.toBeInTheDocument();
      expect(progressApi.changeDayLog).toHaveBeenCalledWith('2026-12-01', { sleepHours: 7, weightKg: 92.4 });
    });
  });

  describe('ORG-1e: back in the app', () => {
    const comeBack = () => act(() => void document.dispatchEvent(new Event('visibilitychange')));

    it('a later time updates the cards and keeps what I was typing', async () => {
      const now = vi.fn(MORNING);
      const { loadToday } = setUp({ now });
      await userEvent.type(await screen.findByLabelText('Hours slept'), '7');

      now.mockImplementation(EVENING);
      comeBack();

      expect(await screen.findByRole('list', { name: 'Dinners' })).toBeInTheDocument();
      expect(screen.getByLabelText('Hours slept')).toHaveValue('7');
      expect(loadToday).toHaveBeenCalledTimes(1);
    });

    it('with nothing typed, the morning card goes away after noon', async () => {
      const now = vi.fn(MORNING);
      setUp({ now });
      await screen.findByLabelText('Hours slept');

      now.mockImplementation(at('13:00'));
      comeBack();

      expect(await line()).toBeInTheDocument();
    });

    it('a new day is loaded from the start', async () => {
      const now = vi.fn(EVENING);
      const { loadToday, loadMealDay } = setUp({ now });
      await screen.findByText('Upper body');

      now.mockImplementation(at('08:00', '2026-12-02'));
      comeBack();

      expect(await screen.findByText(/Wednesday, December 2/)).toBeInTheDocument();
      expect(loadToday).toHaveBeenCalledTimes(2);
      expect(loadMealDay).toHaveBeenLastCalledWith('2026-12-02');
    });
  });

  describe('ORG-2a: dinners on the dinner row', () => {
    const lunchEaten = mealDay({ entries: [entry({ id: 'l1', mealType: 'LUNCH', eaten: true })] });
    const dinners = () => screen.queryByRole('list', { name: 'Dinners' });

    it('DIN-10a: the row opens once lunch is eaten', async () => {
      setUp({ loadMealDay: vi.fn(async () => lunchEaten) });

      await vi.waitFor(() => expect(dinners()).toBeInTheDocument());
      const row = screen.getByRole('listitem', { name: 'Dinner' });
      expect(within(row).getByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' })).toBeInTheDocument();
      expect(within(row).getByRole('button', { name: 'Add Turkey pasta to dinner' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Pick Dinner' })).not.toBeInTheDocument();
    });

    it('DIN-h: before the dinner time and with lunch not eaten it is the normal row', async () => {
      setUp({ loadMealDay: vi.fn(async () => mealDay()) });

      expect(await screen.findByRole('button', { name: 'Pick Dinner' })).toBeInTheDocument();
      expect(dinners()).not.toBeInTheDocument();
    });

    it('DIN-10a, DIN-10b: from 18:00 Belgrade time it opens without lunch eaten', async () => {
      setUp({ loadMealDay: vi.fn(async () => mealDay()), now: EVENING });

      await vi.waitFor(() => expect(dinners()).toBeInTheDocument());
    });

    it('DIN-10b: the time picked in Profile counts', async () => {
      localStorage.setItem('pft.dinnerCardTime', '16:30');
      setUp({ loadMealDay: vi.fn(async () => mealDay()), now: at('15:45') });

      await vi.waitFor(() => expect(dinners()).toBeInTheDocument());
      localStorage.clear();
    });

    it('PWA-5: offline, or when the dinners do not load, it is the normal row', async () => {
      setUp({ loadMealDay: vi.fn(async () => lunchEaten), readOnly: true });
      expect(await screen.findByRole('listitem', { name: 'Dinner' })).toHaveTextContent('not planned yet');
      cleanup();

      const getDinnerSuggestion = vi.fn(async () => Promise.reject(new Error('down')));
      setUp({ loadMealDay: vi.fn(async () => lunchEaten), dinnerApi: fakeApi({ getDinnerSuggestion }) });
      await vi.waitFor(() => expect(getDinnerSuggestion).toHaveBeenCalled());
      expect(screen.getByRole('button', { name: 'Pick Dinner' })).toBeInTheDocument();
    });

    it('DIN-9: adding a dinner loads the meals again and shows the normal row', async () => {
      const planned = mealDay({ entries: [entry({ id: 'd1', mealType: 'DINNER', nameEn: 'Grilled turkey with vegetables' })] });
      const loadMealDay = vi.fn().mockResolvedValueOnce(lunchEaten).mockResolvedValue(planned);
      setUp({ loadMealDay });

      await userEvent.click(await screen.findByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' }));

      expect(await screen.findByText('Dinner · planned')).toBeInTheDocument();
      expect(dinners()).not.toBeInTheDocument();
    });

    it('See all dinners opens Meals on the dinner tab', async () => {
      const { onOpenMeals } = setUp({ loadMealDay: vi.fn(async () => lunchEaten) });

      await userEvent.click(await screen.findByRole('button', { name: 'See all dinners' }));

      expect(onOpenMeals).toHaveBeenCalledWith('DINNER');
    });
  });
});
