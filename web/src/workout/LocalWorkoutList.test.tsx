import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { editOf, startOwn, startPlanned } from './draft';
import { EXERCISES, UPPER, workout } from './gymFixtures';
import { LocalWorkoutList } from './LocalWorkoutList';
import type { LocalWorkout } from './localWorkouts';

const OWNER = 'petar@mail.com';
const planned = startPlanned({ id: 'w-1', date: '2026-12-01', session: UPPER, deload: false }, 'en');

function renderList(workouts: LocalWorkout[]) {
  const handlers = { onContinue: vi.fn(), onDiscard: vi.fn() };
  renderWithI18n(<LocalWorkoutList workouts={workouts} {...handlers} />);
  return handlers;
}

describe('LocalWorkoutList', () => {
  it('shows nothing when no workout is kept on the phone', async () => {
    renderList([]);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('WRK-4: an unfinished workout can be continued after a reload', async () => {
    const local: LocalWorkout = { owner: OWNER, state: 'open', draft: planned };
    const { onContinue } = renderList([local]);

    expect(await screen.findByText('Upper body')).toBeInTheDocument();
    expect(screen.getByText('Not finished yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(local);
  });

  it('WRK-3: a finished workout waiting for the connection says it will sync', async () => {
    renderList([{ owner: OWNER, state: 'pending', draft: startOwn('w-2', '2026-12-01'), finishedAt: '2026-12-01T18:00:00Z' }]);

    expect(await screen.findByText('Own workout')).toBeInTheDocument();
    expect(screen.getByText('Saved on this phone, will sync')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('WRK-5: a refused workout shows the reason and can be fixed or discarded', async () => {
    const local: LocalWorkout = {
      owner: OWNER,
      state: 'refused',
      draft: planned,
      problem: { code: 'WORKOUT_INVALID', errors: [{ rule: 'DATE_IN_FUTURE' }] },
    };
    const { onContinue, onDiscard } = renderList([local]);

    expect(await screen.findByText("Not saved: The workout's date is in the future.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fix it' }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onContinue).toHaveBeenCalledWith(local);
    expect(onDiscard).toHaveBeenCalledWith('w-1');
  });

  it('WRK-5: a workout past its deadline says so', async () => {
    renderList([{ owner: OWNER, state: 'refused', draft: planned, problem: { code: 'WORKOUT_LOCKED', errors: [] } }]);

    expect(await screen.findByText(/can no longer be changed/)).toBeInTheDocument();
  });

  it('WRK-8: started changes to a saved workout are not called unfinished', async () => {
    const local: LocalWorkout = { owner: OWNER, state: 'open', draft: editOf(workout(), [], EXERCISES, 'en') };
    const { onContinue, onDiscard } = renderList([local]);

    expect(await screen.findByText('Changes not saved')).toBeInTheDocument();
    expect(screen.queryByText('Not finished yet')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue editing' }));
    expect(onContinue).toHaveBeenCalledWith(local);
    await userEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(onDiscard).toHaveBeenCalledWith(workout().id);
  });
});
