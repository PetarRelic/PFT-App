import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { PULL_UP, plannedExercise, today, workout } from '../workout/gymFixtures';
import { WorkoutCard } from './WorkoutCard';
import { WorkoutLine } from './WorkoutLine';
import { workoutToDo } from './todayView';

function renderCard(overrides: Parameters<typeof today>[0] = {}, language: 'en' | 'sr-Latn' = 'en') {
  const handlers = { onStart: vi.fn(), onLogOwn: vi.fn(), onEdit: vi.fn() };
  const view = renderWithI18n(<Shown today={today(overrides)} {...handlers} />, language);
  return { ...handlers, view };
}

/** As on Today: the card while there is a workout to do, the line otherwise. */
function Shown({ today: value, ...handlers }: Parameters<typeof WorkoutCard>[0]) {
  return workoutToDo(value) ? <WorkoutCard today={value} {...handlers} /> : <WorkoutLine today={value} {...handlers} />;
}

const openExercises = async () => userEvent.click(await screen.findByRole('button', { name: 'Show exercises' }));

describe('WorkoutCard', () => {
  it('ORG-4a: starts closed, with name, length and Start; Show exercises opens the list', async () => {
    renderCard();

    expect(await screen.findByRole('heading', { name: 'Upper body' })).toBeInTheDocument();
    expect(screen.getByText('2 exercises · about 55 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show exercises' })).toHaveAttribute('aria-expanded', 'false');

    await openExercises();

    expect(screen.getByText('Bench press')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide exercises' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('GYM-02a: shows the session, its exercises with sets, target reps and weight, and Start', async () => {
    const { onStart } = renderCard();
    await openExercises();

    expect(screen.getByText('Training day · 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('Bench press')).toBeInTheDocument();
    expect(screen.getByText('3 × 6 · 82.5 kg')).toBeInTheDocument();
    expect(screen.getByText('Pull-up')).toBeInTheDocument();
    expect(screen.getByText('3 × 10')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onStart).toHaveBeenCalledWith(today().day);
  });

  it('SKL-06: shows the session in Serbian', async () => {
    renderCard({}, 'sr-Latn');

    expect(await screen.findByText('Gornji deo tela')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Prikaži vežbe' }));
    expect(screen.getByText('Bench pres')).toBeInTheDocument();
    expect(screen.getByText('3 × 6 · 82,5 kg')).toBeInTheDocument();
  });

  it('GYM-02b, ORG-4b: on a rest day shows the day and name of the next session', async () => {
    renderCard({ day: { date: '2026-12-01', status: 'REST', workouts: [] }, next: { date: '2026-12-03', type: 'FULL_BODY_B' } });

    expect(await screen.findByText('Rest day')).toBeInTheDocument();
    expect(screen.getByText('Next: Thursday, December 3, Full body B')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
  });

  it('GYM-02c: on a cardio day shows 30 minutes easy and the step target', async () => {
    renderCard({ day: { date: '2026-12-01', status: 'CARDIO', workouts: [] } });

    expect(await screen.findByText('Cardio: 30 min easy pace')).toBeInTheDocument();
    expect(screen.getByText('Step target: 8,000 steps')).toBeInTheDocument();
  });

  it('GYM-02d: in a deload week says so', async () => {
    renderCard({ deload: true });

    expect(await screen.findByText(/Deload week/)).toBeInTheDocument();
  });

  it('GYM-03h, ORG-4b: once done, shows one line with Edit', async () => {
    const done = workout({ date: '2026-12-01' });
    const { onEdit } = renderCard({ day: { date: '2026-12-01', status: 'DONE', session: { type: 'UPPER', exercises: [plannedExercise(), PULL_UP] }, workouts: [done] } });

    expect(await screen.findByText('Upper body, done today')).toBeInTheDocument();
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Upper body' }));
    expect(onEdit).toHaveBeenCalledWith(done, expect.objectContaining({ status: 'DONE' }));
  });

  it('GYM-07a, ORG-4c: offers Log my own workout on any day', async () => {
    const { onLogOwn } = renderCard({ day: { date: '2026-12-01', status: 'REST', workouts: [] } });

    await userEvent.click(await screen.findByRole('button', { name: 'Log my own workout' }));
    expect(onLogOwn).toHaveBeenCalled();
  });

  it('GYM-07g: without the plan shows only own workouts and Log my own workout', async () => {
    renderCard({ followPlan: false, day: { date: '2026-12-01', status: 'REST', workouts: [workout({ date: '2026-12-01', sessionType: undefined })] } });

    expect(await screen.findByText('Own workout, done today')).toBeInTheDocument();
    expect(screen.queryByText('Rest day')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Own workout' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log my own workout' })).toBeInTheDocument();
  });

  it('GYM-07g: without the plan and nothing logged says so', async () => {
    renderCard({ followPlan: false, day: { date: '2026-12-01', status: 'REST', workouts: [] } });

    expect(await screen.findByText('Nothing logged today yet.')).toBeInTheDocument();
  });

  it('HOME-01d: says which of the week\'s sessions this is and how long it takes', async () => {
    renderCard();

    expect(await screen.findByText('Training day · 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('2 exercises · about 55 min')).toBeInTheDocument();
  });

  it('HOME-01d: without a place in the week the eyebrow is just Training day', async () => {
    renderCard({ sessionOfWeek: undefined, sessionsInWeek: undefined });

    expect(await screen.findByText('Training day')).toBeInTheDocument();
  });

  it('HOME-01d: a badge names the first exercise that adds weight', async () => {
    const bench = plannedExercise({ lastResult: { date: '2026-11-27', sets: [{ loadKg: 80, reps: 8 }] } });
    renderCard({ day: { date: '2026-12-01', status: 'PLANNED', session: { type: 'UPPER', exercises: [bench, PULL_UP] }, workouts: [] } });

    expect(await screen.findByText('+2.5 kg on Bench press')).toBeInTheDocument();
  });

  it('HOME-01d: no badge when nothing adds weight', async () => {
    renderCard();

    await screen.findByText('Upper body');
    expect(screen.queryByText(/kg on/)).not.toBeInTheDocument();
  });

  it('LOOK-4: a logged workout is marked with an icon, not a text check mark', async () => {
    renderCard({ day: { date: '2026-12-01', status: 'DONE', session: { type: 'UPPER', exercises: [] }, workouts: [workout({ date: '2026-12-01' })] } });

    await screen.findByText('Upper body, done today');
    expect(screen.queryByText(/✓/)).not.toBeInTheDocument();
  });

  it('ORG-1d: an own workout on a cardio day makes it one line, and a planned session stays to do', () => {
    const own = workout({ date: '2026-12-01', sessionType: undefined });

    expect(workoutToDo(today({ day: { date: '2026-12-01', status: 'CARDIO', workouts: [] } }))).toBe(true);
    expect(workoutToDo(today({ day: { date: '2026-12-01', status: 'CARDIO', workouts: [own] } }))).toBe(false);
    expect(workoutToDo(today({ day: { ...today().day, workouts: [own] } }))).toBe(true);
    expect(workoutToDo(today({ followPlan: false }))).toBe(false);
  });
});
