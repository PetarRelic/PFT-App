import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { entry, mealDay } from '../meals/mealsFixtures';
import { checkIn, progress } from '../progress/progressFixtures';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { startOwn } from '../workout/draft';
import { today } from '../workout/gymFixtures';
import { TodayScreen } from './TodayScreen';

function setUp(overrides: Partial<Parameters<typeof TodayScreen>[0]> = {}) {
  const props = {
    loadToday: vi.fn(async () => today({ deload: true })),
    refreshKey: 0,
    localWorkouts: [],
    onStart: vi.fn(),
    onLogOwn: vi.fn(),
    onEdit: vi.fn(),
    onContinue: vi.fn(),
    onDiscard: vi.fn(),
    progressApi: fakeApi(),
    loadMealDay: vi.fn(async (date: string) => mealDay({ date, eaten: { kcal: 640, proteinG: 52, fatG: 20, carbsG: 30 } })),
    onOpenMeals: vi.fn(),
    dinnerApi: fakeApi(),
    onOpenDinner: vi.fn(),
    /** 09:00 in Belgrade, before the dinner card time. */
    now: () => new Date('2026-12-01T08:00:00Z'),
    ...overrides,
  };
  const view = renderWithI18n(<TodayScreen {...props} />);
  return { ...props, view };
}

function follows(first: HTMLElement, second: HTMLElement) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('TodayScreen', () => {
  it('HOME-01: shows calories, then the workout, then meals, then the weight entry', async () => {
    setUp();

    const calories = await screen.findByRole('region', { name: 'Calories today' });
    const workout = await screen.findByText('Upper body');
    const meals = await screen.findByRole('heading', { name: 'Meals' });
    const weight = await screen.findByRole('form', { name: 'Quick weight entry' });
    expect(follows(calories, workout) && follows(workout, meals) && follows(meals, weight)).toBe(true);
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

  it("HOME-01f: saving the morning weight reloads today's progress", async () => {
    const progressApi = fakeApi({ getProgress: vi.fn(async () => progress({ days: [] })) });
    setUp({ progressApi });

    await userEvent.type(await screen.findByLabelText('Morning weight'), '94.6');
    await userEvent.click(within(screen.getByRole('form', { name: 'Quick weight entry' })).getByRole('button', { name: 'Save' }));

    expect(progressApi.changeDayLog).toHaveBeenCalledWith('2026-12-01', { weightKg: 94.6 });
    await vi.waitFor(() => expect(progressApi.getProgress).toHaveBeenCalledTimes(2));
  });

  it('HOME-01f, SLP-02b: Steps, waist and sleep opens the full log form', async () => {
    setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Steps, waist and sleep' }));

    expect(screen.getByLabelText('Steps')).toBeInTheDocument();
    expect(screen.getByLabelText('Hours slept')).toBeInTheDocument();
  });

  it('HOME-01g, PROG-04a: shows the check-in suggestion on Today', async () => {
    const suggestion = { kcalChange: 100, stepChange: 0, targetKcal: 2310, stepTarget: 8000 };
    const progressApi = fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn({ result: 'TOO_FAST', suggestion }) })) });
    setUp({ progressApi });

    expect(await screen.findByText('Eat 100 kcal more: 2,310 kcal a day.')).toBeInTheDocument();
  });

  it('HOME-01g: a check-in with nothing to change stays on Progress only', async () => {
    setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn() })) }) });

    await screen.findByLabelText('Morning weight');
    expect(screen.queryByText(/On track/)).not.toBeInTheDocument();
  });

  it('HOME-01g, PROG-05b: shows the waist reminder when it is due', async () => {
    setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ waistDue: true })) }) });

    expect(await screen.findByRole('region', { name: 'Measure your waist this week' })).toBeInTheDocument();
  });

  describe('SLP-02a: sleep card', () => {
    const card = () => screen.queryByRole('form', { name: "Last night's sleep" });

    it('shows in the morning, just above the weight', async () => {
      setUp();

      const weight = await screen.findByRole('form', { name: 'Quick weight entry' });
      expect(follows(card() as HTMLElement, weight)).toBe(true);
    });

    it('is not there after noon or offline', async () => {
      setUp({ now: () => new Date('2026-12-01T11:00:00Z') });
      await screen.findByLabelText('Morning weight');
      expect(card()).not.toBeInTheDocument();
      cleanup();

      setUp({ readOnly: true });
      await screen.findByLabelText('Morning weight');
      expect(card()).not.toBeInTheDocument();
    });

    it('says it was saved and goes away', async () => {
      const getProgress = vi
        .fn()
        .mockResolvedValueOnce(progress({ days: [] }))
        .mockResolvedValue(progress({ days: [{ date: '2026-12-01', sleepHours: 7 }] }));
      const progressApi = fakeApi({ getProgress });
      setUp({ progressApi });

      await userEvent.type(await screen.findByLabelText('Hours slept'), '7');
      await userEvent.click(within(card() as HTMLElement).getByRole('button', { name: 'Save' }));

      expect(await screen.findByText('Sleep saved')).toBeInTheDocument();
      await vi.waitFor(() => expect(card()).not.toBeInTheDocument());
      expect(progressApi.changeDayLog).toHaveBeenCalledWith('2026-12-01', { sleepHours: 7 });
    });
  });

  describe('Dinner suggestion card', () => {
    const lunchEaten = mealDay({ entries: [entry({ id: 'l1', mealType: 'LUNCH', eaten: true })] });

    it('DIN-10a: shows once lunch is eaten, between the calories and the workout', async () => {
      setUp({ loadMealDay: vi.fn(async () => lunchEaten) });

      const card = await screen.findByRole('region', { name: 'Dinner suggestion' });
      const calories = screen.getByRole('region', { name: 'Calories today' });
      const workout = await screen.findByText('Upper body');
      expect(follows(calories, card) && follows(card, workout)).toBe(true);
    });

    it('DIN-h: before the card time and with lunch not eaten there is no card', async () => {
      setUp({ loadMealDay: vi.fn(async () => mealDay()) });
      await screen.findByText('Upper body');
      expect(screen.queryByRole('region', { name: 'Dinner suggestion' })).not.toBeInTheDocument();
    });

    it('DIN-10a, DIN-10b: from 18:00 Belgrade time the card shows without lunch eaten', async () => {
      setUp({ loadMealDay: vi.fn(async () => mealDay()), now: () => new Date('2026-12-01T17:00:00Z') });

      expect(await screen.findByRole('region', { name: 'Dinner suggestion' })).toBeInTheDocument();
    });

    it('DIN-10b: the card time picked in Profile counts', async () => {
      localStorage.setItem('pft.dinnerCardTime', '16:30');
      setUp({ loadMealDay: vi.fn(async () => mealDay()), now: () => new Date('2026-12-01T15:45:00Z') });

      expect(await screen.findByRole('region', { name: 'Dinner suggestion' })).toBeInTheDocument();
      localStorage.clear();
    });

    it('DIN-10a: offline, the card is not shown', async () => {
      setUp({ loadMealDay: vi.fn(async () => lunchEaten), readOnly: true });

      await screen.findByText('Upper body');
      expect(screen.queryByRole('region', { name: 'Dinner suggestion' })).not.toBeInTheDocument();
    });

    it('DIN-9: adding from the card loads the meals of today again', async () => {
      const loadMealDay = vi.fn(async () => lunchEaten);
      const { dinnerApi } = setUp({ loadMealDay });

      await userEvent.click(await screen.findByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' }));

      expect(dinnerApi.addFoodEntry).toHaveBeenCalled();
      await vi.waitFor(() => expect(loadMealDay).toHaveBeenCalledTimes(2));
    });

    it('DIN-10c: See more dinners opens the Dinner suggestion screen', async () => {
      const { onOpenDinner } = setUp({ loadMealDay: vi.fn(async () => lunchEaten) });

      await userEvent.click(await screen.findByRole('button', { name: 'See more dinners' }));

      expect(onOpenDinner).toHaveBeenCalled();
    });
  });
});
