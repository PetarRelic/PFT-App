import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mealDay } from '../meals/mealsFixtures';
import { progress, checkIn } from '../progress/progressFixtures';
import { CAL_A_TARGETS, fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { startOwn } from '../workout/draft';
import { today } from '../workout/gymFixtures';
import { TodayScreen } from './TodayScreen';

function setUp(overrides: Partial<Parameters<typeof TodayScreen>[0]> = {}) {
  const props = {
    loadTargets: vi.fn(async () => CAL_A_TARGETS),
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
    ...overrides,
  };
  renderWithI18n(<TodayScreen {...props} />);
  return props;
}

describe('TodayScreen', () => {
  it('UI-9: shows the meals card with eaten kcal and protein, and Open meals opens the Meals tab', async () => {
    const { onOpenMeals } = setUp();

    const card = await screen.findByRole('region', { name: 'Meals today' });
    expect(await within(card).findByText('640 of 2,210 kcal')).toBeInTheDocument();
    expect(within(card).getByText('52 of 162 g')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Open meals' }));

    expect(onOpenMeals).toHaveBeenCalled();
  });

  it('UI-1, GYM-02f: shows the workout card above the daily targets', async () => {
    setUp();

    const workout = await screen.findByText('Upper body');
    const targets = await screen.findByRole('heading', { name: 'Your daily targets' });
    expect(workout.compareDocumentPosition(targets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("GYM-02g: the targets card leads with today's training-day target", async () => {
    setUp({
      loadTargets: vi.fn(async () => ({ ...CAL_A_TARGETS, targetKcal: 1790, trainingDay: { ...CAL_A_TARGETS.trainingDay, kcal: 1940 } })),
    });

    expect(await screen.findByRole('group', { name: 'Today, training day' })).toHaveTextContent('1,940');
  });

  it('GYM-02g: a day with no session is a rest day for the targets card', async () => {
    setUp({
      loadTargets: vi.fn(async () => ({ ...CAL_A_TARGETS, targetKcal: 1790, restDay: { ...CAL_A_TARGETS.restDay, kcal: 1680 } })),
      loadToday: vi.fn(async () => today({ day: { date: '2026-12-01', status: 'REST', workouts: [] } })),
    });

    expect(await screen.findByRole('group', { name: 'Today, rest day' })).toHaveTextContent('1,680');
  });

  it('GYM-02d: starts the session with the deload week mark', async () => {
    const { onStart } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));

    expect(onStart).toHaveBeenCalledWith(today().day, true);
  });

  it('WRK-4: lists the workouts kept on this phone', async () => {
    setUp({ localWorkouts: [{ owner: 'petar@mail.com', state: 'open', draft: startOwn('w-1', '2026-12-01') }] });

    expect(await screen.findByText('Not finished yet')).toBeInTheDocument();
  });

  it("UI-3: shows today's weight and steps against the step target", async () => {
    setUp();

    expect(await screen.findByText('95 kg')).toBeInTheDocument();
    expect(screen.getByText('6,500 of 8,000 steps')).toBeInTheDocument();
  });

  it('UI-3: without a weight today it offers to log one', async () => {
    const progressApi = fakeApi({ getProgress: vi.fn(async () => progress({ days: [] })) });
    setUp({ progressApi });

    await userEvent.click(await screen.findByRole('button', { name: 'Log weight' }));

    expect(screen.getByLabelText('Weight')).toBeInTheDocument();
  });

  it('PROG-04a: shows the check-in suggestion on Today', async () => {
    const suggestion = { kcalChange: 100, stepChange: 0, targetKcal: 2310, stepTarget: 8000 };
    const progressApi = fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn({ result: 'TOO_FAST', suggestion }) })) });
    setUp({ progressApi });

    expect(await screen.findByText('Eat 100 kcal more: 2,310 kcal a day.')).toBeInTheDocument();
  });

  it('UI-3: a check-in with nothing to change stays on Progress only', async () => {
    setUp({ progressApi: fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn() })) }) });

    await screen.findByText('95 kg');
    expect(screen.queryByText(/On track/)).not.toBeInTheDocument();
  });
});
