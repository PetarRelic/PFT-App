import type { ComponentProps } from 'react';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { entry, mealDay } from '../meals/mealsFixtures';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { startOwn } from '../workout/draft';
import { today, workout } from '../workout/gymFixtures';
import { memoryStore } from '../workout/localWorkouts';
import { Home } from './Home';

const EMAIL = 'petar@mail.com';

const openTab = async (name: string) => userEvent.click(within(await screen.findByRole('navigation', { name: 'Main' })).getByRole('button', { name }));
const screenTitle = (name: string) => screen.findByRole('heading', { level: 1, name });

async function openProfile() {
  await userEvent.click(await screen.findByRole('button', { name: 'Profile' }));
  await screenTitle('Profile');
}

async function openLog(row: RegExp) {
  await userEvent.click(await screen.findByRole('button', { name: 'Log' }));
  await userEvent.click(await screen.findByRole('button', { name: row }));
}

function setUp(api = fakeApi(), store = memoryStore(), offline?: ComponentProps<typeof Home>['offline']) {
  renderWithI18n(<Home api={api} email={EMAIL} disclaimerVersion={1} workoutStore={store} onLogOut={vi.fn()} onDeleted={vi.fn()} offline={offline} />);
  return { api, store };
}

describe('Home', () => {
  it('ORG-7a: shows four tabs, and Profile returns to the tab it was opened from', async () => {
    setUp();

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('button').map((tab) => tab.textContent)).toEqual(['Today', 'Training', 'Food', 'Progress']);
    await openTab('Food');
    await openProfile();
    expect(within(nav).getByRole('button', { name: 'Food' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    await screenTitle('Food');
  });

  it('ORG-7a: a tab leaves Profile', async () => {
    setUp();
    await openProfile();

    await openTab('Food');

    await screenTitle('Food');
  });

  it('ORG-7b: shows the Log button on the four tabs only', async () => {
    setUp();

    for (const tab of ['Today', 'Training', 'Food', 'Progress']) {
      await openTab(tab);
      await screenTitle(tab);
      expect(await screen.findByRole('button', { name: 'Log' })).toBeInTheDocument();
    }
    await openProfile();
    expect(screen.queryByRole('button', { name: 'Log' })).not.toBeInTheDocument();
    await openTab('Training');
    await userEvent.click(await screen.findByRole('button', { name: 'Training settings' }));
    await screenTitle('Training settings');
    expect(screen.queryByRole('button', { name: 'Log' })).not.toBeInTheDocument();
    await openTab('Food');
    await userEvent.click(await screen.findByRole('button', { name: 'Saved' }));
    await screenTitle('Saved');
    expect(screen.queryByRole('button', { name: 'Log' })).not.toBeInTheDocument();
  });

  it('ORG-7e, ORG-9c: logs the waist from the Log button, says Saved and loads Today again', async () => {
    const { api } = setUp();
    await openLog(/^Waist/);
    const loads = vi.mocked(api.getProgress).mock.calls.length;

    await userEvent.type(await screen.findByRole('textbox', { name: 'Waist' }), '90');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(api.getProgress).mock.calls.length).toBeGreaterThan(loads));
  });

  it('ORG-7e: Saved from the Log button is not shown on a page with its own Save', async () => {
    setUp();
    await openTab('Training');
    await openLog(/^Waist/);
    await userEvent.type(await screen.findByRole('textbox', { name: 'Waist' }), '90');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }));
    await screen.findByText('Saved');

    await userEvent.click(await screen.findByRole('button', { name: 'Training settings' }));

    await screenTitle('Training settings');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('ORG-7g: the Log button allows only My own workout offline', async () => {
    setUp(fakeApi(), memoryStore(), { date: '2026-12-01', savedAt: '2026-12-01T07:00:00Z' });
    await userEvent.click(await screen.findByRole('button', { name: 'Log' }));

    expect(await screen.findByRole('button', { name: /^My own workout/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Waist/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Profile' })).toBeDisabled();
  });

  it('LOOK-1: the tab bar comes after the screen, each tab with an icon, the current one marked', async () => {
    setUp();

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const title = await screen.findByRole('heading', { level: 1, name: 'Today' });
    expect(title.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const today = within(nav).getByRole('button', { name: 'Today' });
    expect(today).toHaveAttribute('aria-current', 'page');
    expect(today.querySelector('svg')).not.toBeNull();
  });

  it("A11Y-4: changing tab moves focus to the screen's title", async () => {
    setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Progress' }));

    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Progress' })).toHaveFocus());
  });

  it('HOME-01e: Pick on Today opens Meals on that slot', async () => {
    setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Pick Dinner' }));

    expect(await screen.findByRole('tab', { name: 'Dinner' })).toHaveAttribute('aria-selected', 'true');
  });

  it('ORG-2a: See all dinners goes to the Meals dinner tab', async () => {
    const lunchEaten = (date: string) => mealDay({ date, today: date, entries: [entry({ id: 'l1', mealType: 'LUNCH', eaten: true })] });
    setUp(fakeApi({ getMealDay: vi.fn(async (date: string) => lunchEaten(date)) }));

    await userEvent.click(await screen.findByRole('button', { name: 'See all dinners' }));

    expect(await screen.findByRole('tab', { name: 'Dinner' })).toHaveAttribute('aria-selected', 'true');
  });

  it('HOME-01h, ORG-5a: Profile starts with my targets', async () => {
    setUp();

    await openProfile();

    expect(await screen.findByRole('heading', { name: 'My targets' })).toBeInTheDocument();
  });

  it('GYM-02a, WRK-1: Start opens the session with a new id, and Finish saves it', async () => {
    const { api } = setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
    expect(await screen.findByRole('heading', { name: 'Upper body' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(api.saveWorkout).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f-]{36}$/), expect.objectContaining({ sessionType: 'UPPER' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back to Today' }));
    expect(await screen.findByRole('heading', { name: 'Today' })).toBeInTheDocument();
  });

  it('WRK-4: Start again continues the unfinished session', async () => {
    setUp();
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Set 1 reps' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Set 1 reps' }), '4');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep for later' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));

    expect(await screen.findByRole('textbox', { name: 'Set 1 reps' })).toHaveValue('4');
  });

  it('WRK-4: sends the workouts left pending when the app opens', async () => {
    const store = memoryStore();
    await store.put({ owner: EMAIL, state: 'pending', finishedAt: '2026-12-01T10:00:00Z', draft: startOwn('w-9', '2026-12-01') });
    const api = fakeApi();

    setUp(api, store);

    await waitFor(() => expect(api.saveWorkout).toHaveBeenCalledWith('w-9', expect.objectContaining({ date: '2026-12-01' })));
  });

  it('WRK-4: sends them when the connection comes back', async () => {
    const store = memoryStore();
    await store.put({ owner: EMAIL, state: 'pending', finishedAt: '2026-12-01T10:00:00Z', draft: startOwn('w-9', '2026-12-01') });
    const saveWorkout = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK'))
      .mockImplementation(async (id: string, request: object) => ({ ...request, id, late: false, deload: false }));
    setUp(fakeApi({ saveWorkout }), store);
    expect(await screen.findByText('Saved on this phone, will sync')).toBeInTheDocument();

    window.dispatchEvent(new Event('online'));

    await waitFor(() => expect(saveWorkout).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('Saved on this phone, will sync')).not.toBeInTheDocument());
  });

  it('GYM-03h: Edit opens the logged workout with its id', async () => {
    const done = workout({ date: '2026-12-01' });
    const api = fakeApi({ getToday: vi.fn(async () => today({ day: { date: '2026-12-01', status: 'DONE', session: today().day.session, workouts: [done] } })) });
    setUp(api);

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Upper body' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Next exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));

    await waitFor(() => expect(api.saveWorkout).toHaveBeenCalledWith(done.id, expect.objectContaining({ date: '2026-12-01' })));
  });

  it('ORG-7c, GYM-07a: My own workout opens an empty own workout', async () => {
    setUp();

    await openLog(/^My own workout/);

    expect(await screen.findByRole('heading', { name: 'Own workout' })).toBeInTheDocument();
  });
});

describe('ORG-6: Back goes one step back', () => {
  const steps = () => (window.history.state as { pftBack?: number } | null)?.pftBack ?? 0;
  const settled = (expected: number) => waitFor(() => expect(steps()).toBe(expected));
  const goBack = () => act(async () => window.history.back());

  beforeEach(() => settled(0));

  it('ORG-6a: closes the sheet, then the sub-page, then goes to Today, then leaves', async () => {
    setUp();
    await openTab('Food');
    await userEvent.click(await screen.findByRole('button', { name: 'Saved' }));
    await settled(2);

    await goBack();
    expect(await screen.findByRole('heading', { level: 1, name: 'Food' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Search' }));
    await screen.findByRole('dialog');
    await settled(2);

    await goBack();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await goBack();
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    await settled(0);
  });

  it('ORG-6a: from any tab, Back goes to Today, also after going through several', async () => {
    setUp();
    await userEvent.click(await screen.findByRole('button', { name: 'Training' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Progress' }));
    await screen.findByRole('heading', { level: 1, name: 'Progress' });
    await settled(1);

    await goBack();

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  });

  it('ORG-6a, ORG-7a: Back from Profile goes to the tab it was opened from', async () => {
    setUp();
    await openTab('Progress');
    await screenTitle('Progress');
    await openProfile();
    await settled(2);

    await goBack();

    await screenTitle('Progress');
  });

  it('ORG-6b: keeps the logged sets when Back leaves the workout', async () => {
    const { store } = setUp();
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Set 1 reps' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Set 1 reps' }), '4');
    await settled(1);

    await goBack();
    await userEvent.click(await screen.findByRole('button', { name: 'Keep for later' }));

    expect(await screen.findByText('Not finished yet')).toBeInTheDocument();
    expect(await store.all(EMAIL)).toHaveLength(1);
  });
});
