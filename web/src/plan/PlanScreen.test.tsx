import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Today } from '../api/gymTypes';
import { addDays } from '../progress/progressText';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { today, weekPlan, workout } from '../workout/gymFixtures';
import { PlanScreen } from './PlanScreen';

function setUp(plan = weekPlan(), overrides: { today?: string; loadToday?: () => Promise<Today> } = {}) {
  const api = fakeApi({
    getWeekPlan: vi.fn(async (date?: string) => (date ? weekPlan({ weekStart: date, weekNumber: 2, days: weekPlan().days.map((day) => ({ ...day, date: addDays(day.date, 7) })) }) : plan)),
    getToday: vi.fn(overrides.loadToday ?? (async () => today())),
  });
  const props = { api, today: overrides.today ?? '2026-12-01', onStart: vi.fn(), onEdit: vi.fn() };
  void renderWithI18n(<PlanScreen {...props} />);
  return props;
}

/** Opens a day's row and returns it. */
async function openDay(name: RegExp): Promise<HTMLElement> {
  const item = dayItem(name);
  await userEvent.click(within(item).getAllByRole('button')[0] as HTMLElement);
  return item;
}

function dayItem(name: RegExp): HTMLElement {
  const item = within(screen.getByRole('list', { name: /Week/ })).getAllByRole('listitem').find((candidate) => name.test(candidate.textContent ?? ''));
  if (!item) throw new Error(`No day matches ${name}`);
  return item;
}

describe('PlanScreen', () => {
  it('UI-2: shows Monday to Sunday with each day session', async () => {
    setUp();

    expect(await screen.findByRole('heading', { name: 'Training' })).toBeInTheDocument();
    expect(await screen.findByText('Week 1 · Nov 30 to Dec 6')).toBeInTheDocument();
    expect(within(dayItem(/Mon/)).getByText('Full body A')).toBeInTheDocument();
    expect(within(dayItem(/Today/)).getByText('Rest')).toBeInTheDocument();
    expect(within(dayItem(/Wed/)).getByText('Full body B')).toBeInTheDocument();
  });

  it('GYM-01b: lists a session exercises with sets, reps and the suggested weight', async () => {
    setUp();
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(within(dayItem(/Mon/)).getByRole('button', { name: /Full body A/ }));

    expect(within(dayItem(/Mon/)).getByText('Bench press')).toBeVisible();
    expect(within(dayItem(/Mon/)).getByText('3 × 6 · 82.5 kg')).toBeVisible();
  });

  it('HOW-2: each exercise of a planned session has How to', async () => {
    setUp();
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(within(dayItem(/Mon/)).getByRole('button', { name: /Full body A/ }));
    await userEvent.click(within(dayItem(/Mon/)).getByRole('button', { name: 'How to: Bench press' }));

    expect(screen.getByRole('dialog', { name: 'How to: Bench press' })).toBeInTheDocument();
  });

  it('GYM-03g: a planned session can be logged today or the day after', async () => {
    const { onStart } = setUp(undefined, { today: '2026-12-01' });
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(within(await openDay(/Mon/)).getByRole('button', { name: 'Log it' }));

    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-30' }), false);
    expect(within(await openDay(/Wed/)).queryByRole('button', { name: 'Log it' })).not.toBeInTheDocument();
  });

  it('GYM-03i: a missed session from the last 7 days can still be logged', async () => {
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'MISSED' } : day));
    const { onStart } = setUp(plan, { today: '2026-12-06' });
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(within(await openDay(/Mon/)).getByRole('button', { name: 'Log it' }));

    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-30' }), false);
  });

  it('GYM-03g: a session older than 7 days cannot be logged any more', async () => {
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'MISSED' } : day));
    setUp(plan, { today: '2026-12-08' });
    await screen.findByText(/^Week 1 ·/);

    expect(within(await openDay(/Mon/)).queryByRole('button', { name: 'Log it' })).not.toBeInTheDocument();
  });

  it('GYM-03h: a logged workout can be corrected until the deadline', async () => {
    const done = workout({ date: '2026-11-30', sessionType: 'FULL_BODY_A' });
    const plan = weekPlan();
    plan.days = plan.days.map((day, index) => (index === 0 ? { ...day, status: 'DONE', workouts: [done] } : day));
    const { onEdit } = setUp(plan);
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(within(await openDay(/Mon/)).getByRole('button', { name: 'Edit Full body A' }));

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
    const { api } = setUp();
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));

    expect(api.getWeekPlan).toHaveBeenLastCalledWith('2026-12-07');
    expect(await screen.findByText(/^Week 2 ·/)).toBeInTheDocument();
  });

  it('ORG-8a: starts today from the card on top, which only this week has', async () => {
    const { onStart } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
    expect(onStart).toHaveBeenCalledWith(today().day, false);
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));

    await screen.findByText(/^Week 2 ·/);
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
  });

  it('ORG-8a: a rest day is a plain row, and an own workout on it can be edited', async () => {
    const own = workout({ date: '2026-12-01', sessionType: undefined });
    const plan = weekPlan();
    plan.days = plan.days.map((day) => (day.date === '2026-12-01' ? { ...day, workouts: [own] } : day));
    const { onEdit } = setUp(plan);
    await screen.findByText(/^Week 1 ·/);

    expect(within(dayItem(/Thu/)).queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(within(await openDay(/Today/)).getByRole('button', { name: 'Edit Own workout' }));

    expect(onEdit).toHaveBeenCalledWith(own, expect.objectContaining({ date: '2026-12-01' }));
  });

  it('ORG-7f: has no Log my own workout', async () => {
    setUp();
    await screen.findByText(/^Week 1 ·/);

    expect(screen.queryByRole('button', { name: /own workout/ })).not.toBeInTheDocument();
  });

  it.each(['Training settings', 'Change training days'])('ORG-8b: %s opens the settings, and Back loads the week again', async (name) => {
    const { api } = setUp();
    await screen.findByText(/^Week 1 ·/);

    await userEvent.click(screen.getByRole('button', { name }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Training settings' })).toBeInTheDocument();
    api.getWeekPlan.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Training' })).toBeInTheDocument();
    expect(api.getWeekPlan).toHaveBeenCalled();
  });

  it('GYM-07g: without the plan shows no sessions and no Change training days', async () => {
    const plan = weekPlan({ followPlan: false });
    plan.days = plan.days.map((day) => ({ ...day, status: 'REST', session: undefined }));
    setUp(plan);
    await screen.findByText(/^Week 1 ·/);

    expect(screen.queryByText('Rest')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change training days' })).not.toBeInTheDocument();
  });
});

