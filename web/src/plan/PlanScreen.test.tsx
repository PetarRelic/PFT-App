import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { renderWithI18n } from '../test/renderWithI18n';
import { weekPlan, workout } from '../workout/gymFixtures';
import { PlanScreen } from './PlanScreen';

type Props = Parameters<typeof PlanScreen>[0];

function setUp(plan = weekPlan(), overrides: { moveTrainingDays?: Props['moveTrainingDays']; today?: string } = {}) {
  const props = {
    loadWeek: vi.fn(async (date?: string) => (date ? weekPlan({ weekStart: date, weekNumber: 2 }) : plan)),
    moveTrainingDays: overrides.moveTrainingDays ?? vi.fn(async () => plan),
    today: overrides.today ?? '2026-12-01',
    onStart: vi.fn(),
    onLogOwn: vi.fn(),
    onEdit: vi.fn(),
  };
  renderWithI18n(<PlanScreen {...props} />);
  return props;
}

function dayItem(name: RegExp): HTMLElement {
  const item = screen.getAllByRole('listitem').find((candidate) => name.test(candidate.textContent ?? ''));
  if (!item) throw new Error(`No day matches ${name}`);
  return item;
}

describe('PlanScreen', () => {
  it('UI-2: shows Monday to Sunday with each day session', async () => {
    setUp();

    expect(await screen.findByRole('heading', { name: 'Plan' })).toBeInTheDocument();
    expect(screen.getByText('Week 1')).toBeInTheDocument();
    expect(within(dayItem(/Monday/)).getByText('Full body A')).toBeInTheDocument();
    expect(within(dayItem(/Tuesday/)).getByText('Rest')).toBeInTheDocument();
    expect(within(dayItem(/Wednesday/)).getByText('Full body B')).toBeInTheDocument();
  });

  it('GYM-01b: lists a session exercises with sets, reps and the suggested weight', async () => {
    setUp();
    await screen.findByText('Week 1');

    await userEvent.click(within(dayItem(/Monday/)).getByText('Planned · Exercises: 1'));

    expect(within(dayItem(/Monday/)).getByText('Bench press')).toBeVisible();
    expect(within(dayItem(/Monday/)).getByText('3 × 6 · 82.5 kg')).toBeVisible();
  });

  it('HOW-2: each exercise of a planned session has How to', async () => {
    setUp();
    await screen.findByText('Week 1');

    await userEvent.click(within(dayItem(/Monday/)).getByText('Planned · Exercises: 1'));
    await userEvent.click(within(dayItem(/Monday/)).getByRole('button', { name: 'How to: Bench press' }));

    expect(screen.getByRole('dialog', { name: 'How to: Bench press' })).toBeInTheDocument();
  });

  it('GYM-03g: a planned session can be logged today or the day after', async () => {
    const { onStart } = setUp(undefined, { today: '2026-12-01' });
    await screen.findByText('Week 1');

    await userEvent.click(within(dayItem(/Monday/)).getByRole('button', { name: 'Log it' }));

    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-30' }), false);
    expect(within(dayItem(/Wednesday/)).queryByRole('button', { name: 'Log it' })).not.toBeInTheDocument();
  });

  it('GYM-03i: a missed session from the last 7 days can still be logged', async () => {
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'MISSED' } : day));
    const { onStart } = setUp(plan, { today: '2026-12-06' });
    await screen.findByText('Week 1');

    await userEvent.click(within(dayItem(/Monday/)).getByRole('button', { name: 'Log it' }));

    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-30' }), false);
  });

  it('GYM-03g: a session older than 7 days cannot be logged any more', async () => {
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'MISSED' } : day));
    setUp(plan, { today: '2026-12-08' });
    await screen.findByText('Week 1');

    expect(within(dayItem(/Monday/)).queryByRole('button', { name: 'Log it' })).not.toBeInTheDocument();
  });

  it('GYM-03h: a logged workout can be corrected until the deadline', async () => {
    const done = workout({ date: '2026-11-30', sessionType: 'FULL_BODY_A' });
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'DONE', workouts: [done] } : day));
    const { onEdit } = setUp(plan);
    await screen.findByText('Week 1');

    await userEvent.click(within(dayItem(/Monday/)).getByRole('button', { name: 'Edit Full body A' }));

    expect(onEdit).toHaveBeenCalledWith(done, expect.objectContaining({ date: '2026-11-30' }));
  });

  it('GYM-01h: says in plain words when volume stays out of range', async () => {
    setUp(weekPlan({ volumeFlags: ['BACK', 'SHOULDERS'] }));

    expect(await screen.findByText(/back, shoulders\)\. More training days or longer sessions would help\./)).toBeInTheDocument();
  });

  it('GYM-02d: says when the week is a deload week', async () => {
    setUp(weekPlan({ deload: true }));

    expect(await screen.findByText(/Deload week/)).toBeInTheDocument();
  });

  it('shows the next week', async () => {
    const { loadWeek } = setUp();
    await screen.findByText('Week 1');

    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));

    expect(loadWeek).toHaveBeenLastCalledWith('2026-12-07');
    expect(await screen.findByText('Week 2')).toBeInTheDocument();
  });

  it('GYM-07a: offers Log my own workout', async () => {
    const { onLogOwn } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Log my own workout' }));

    expect(onLogOwn).toHaveBeenCalled();
  });

  it('GYM-07g: without the plan shows no sessions and no Move days', async () => {
    const plan = weekPlan({ followPlan: false });
    plan.days = plan.days.map((day) => ({ ...day, status: 'REST', session: undefined }));
    setUp(plan);
    await screen.findByText('Week 1');

    expect(screen.queryByText('Rest')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move days' })).not.toBeInTheDocument();
  });
});

describe('PlanScreen: Move days (GYM-06)', () => {
  async function openMoveDays() {
    await userEvent.click(await screen.findByRole('button', { name: 'Move days' }));
    return screen.getByRole('group', { name: 'Move days' });
  }

  it('GYM-06a: saves the same number of other weekdays', async () => {
    const moveTrainingDays = vi.fn(async () => weekPlan({ trainingDays: ['TUESDAY', 'THURSDAY', 'SATURDAY'] }));
    setUp(undefined, { moveTrainingDays });
    const form = await openMoveDays();

    expect(within(form).getByText('Pick 3 days. The sessions keep their order.')).toBeInTheDocument();
    expect(within(form).getByRole('checkbox', { name: 'Monday' })).toBeChecked();
    for (const day of ['Monday', 'Wednesday', 'Friday', 'Tuesday', 'Thursday', 'Saturday']) {
      await userEvent.click(within(form).getByRole('checkbox', { name: day }));
    }
    await userEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(moveTrainingDays).toHaveBeenCalledWith(['TUESDAY', 'THURSDAY', 'SATURDAY']);
    expect(await screen.findByText('Training days moved.')).toBeInTheDocument();
  });

  it('GYM-06a: Save waits for the right number of days', async () => {
    setUp();
    const form = await openMoveDays();

    await userEvent.click(within(form).getByRole('checkbox', { name: 'Friday' }));

    expect(within(form).getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('GYM-06b, SPL-d: a conflict is shown in plain words with the clashing days', async () => {
    const moveTrainingDays = vi.fn(async () => {
      throw new ApiError(422, 'SCHEDULE_CONFLICT', [{ rule: 'TOO_MANY_DAYS_IN_A_ROW', field: 'trainingDays', days: ['MONDAY', 'TUESDAY', 'WEDNESDAY'] }]);
    });
    setUp(undefined, { moveTrainingDays });
    const form = await openMoveDays();

    await userEvent.click(within(form).getByRole('checkbox', { name: 'Friday' }));
    await userEvent.click(within(form).getByRole('checkbox', { name: 'Tuesday' }));
    await userEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Beginners lift at most 2 days in a row, and Monday, Tuesday, and Wednesday are in a row.')).toBeInTheDocument();
  });
});
