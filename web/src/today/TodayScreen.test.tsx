import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CAL_A_TARGETS } from '../test/fakeApi';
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
    ...overrides,
  };
  renderWithI18n(<TodayScreen {...props} />);
  return props;
}

describe('TodayScreen', () => {
  it('UI-1, GYM-02f: shows the workout card above the daily targets', async () => {
    setUp();

    const workout = await screen.findByText('Upper body');
    const targets = await screen.findByRole('heading', { name: 'Your daily targets' });
    expect(workout.compareDocumentPosition(targets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
});
