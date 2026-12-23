import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import type { ApiStatus } from '../api/health';
import { account, answers, fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { memoryStore } from '../workout/localWorkouts';
import { mealDay } from '../meals/mealsFixtures';
import { memoryTodayCache, type TodaySnapshot } from '../offline/todayCache';
import { progress } from '../progress/progressFixtures';
import { belgradeToday } from '../workout/gymText';
import { today } from '../workout/gymFixtures';
import { App } from './App';

const up = () => Promise.resolve<ApiStatus>('UP');

describe('App', () => {
  it('ACC-02a, AUT-4: without a working refresh cookie it shows sign-up and the server status', async () => {
    await renderWithI18n(<App workoutStore={memoryStore()} api={fakeApi()} loadApiStatus={up} />);

    expect(await screen.findByRole('heading', { name: 'Lose fat, keep your strength' })).toBeInTheDocument();
    expect(await screen.findByText('Server is reachable')).toBeInTheDocument();
  });

  it('SKL-10: says the server is not reachable when the API is DOWN', async () => {
    await renderWithI18n(<App workoutStore={memoryStore()} api={fakeApi()} loadApiStatus={() => Promise.resolve<ApiStatus>('DOWN')} />);

    expect(await screen.findByText('Server is not reachable')).toBeInTheDocument();
  });

  it('SKL-10: says it is checking while the health call is pending', async () => {
    await renderWithI18n(<App workoutStore={memoryStore()} api={fakeApi()} loadApiStatus={() => new Promise(() => {})} />);

    expect(await screen.findByText('Checking the server')).toBeInTheDocument();
  });

  it('ACC-01a, PRF-00a: after sign-up the questionnaire starts at step 1', async () => {
    const api = fakeApi();
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.type(await screen.findByLabelText('Email'), 'petar@mail.com');
    await userEvent.type(screen.getByLabelText('Password'), 'squat-every-day');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(api.signUp).toHaveBeenCalledWith('petar@mail.com', 'squat-every-day');
    expect(await screen.findByRole('heading', { name: 'Tell us about your body' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeInTheDocument();
  });

  it('AUT-4: a working refresh cookie skips the login screen', async () => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } })),
    });

    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  });

  it.each([
    [['AI_FOOD_LOG' as const], true],
    [[], false],
    [undefined, false],
  ])('AIL-7, ENT-1: with entitlements %j, describing a meal is offered: %s', async (entitlements, offered) => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true }, entitlements })),
    });
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Meals' }));
    await screen.findByRole('button', { name: 'Scan' });

    expect(screen.queryAllByRole('button', { name: 'Describe' })).toHaveLength(offered ? 1 : 0);
  });

  it('ACC-02a: a completed account lands on Today after login', async () => {
    const api = fakeApi({ getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } })) });
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.click(await screen.findByRole('tab', { name: 'Log in' }));
    await userEvent.type(screen.getByLabelText('Email'), 'petar@mail.com');
    await userEvent.type(screen.getByLabelText('Password'), 'squat-every-day');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect((await screen.findAllByText(/2,210/)).length).toBeGreaterThan(0);
  });

  it('PRF-06d: a complete account with an older accepted disclaimer goes back to the questionnaire', async () => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'HEALTH', complete: true } })),
      getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'HEALTH', complete: true } })),
    });

    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    expect(await screen.findByRole('heading', { name: 'Before you start' })).toBeInTheDocument();
  });

  it('ACC-02e: logging out from Profile shows the login screen again', async () => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } })),
    });
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Profile' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(api.logOut).toHaveBeenCalled();
    expect(await screen.findByRole('heading', { name: 'Lose fat, keep your strength' })).toBeInTheDocument();
  });

  it('ACC-03a: after deletion the user is logged out and told the data is gone', async () => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } })),
    });
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Profile' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
    localStorage.setItem('pft.aiAllowed.petar@mail.com', 'yes');
    await userEvent.type(await screen.findByLabelText('Type your email to confirm'), 'Petar@mail.com');
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));

    expect(api.deleteAccount).toHaveBeenCalledWith('Petar@mail.com');
    expect(await screen.findByText('Your account and data were deleted.')).toBeInTheDocument();
    expect(localStorage.getItem('pft.aiAllowed.petar@mail.com')).toBeNull();
  });

  it('AUT-5: an account that can no longer be loaded shows the login screen', async () => {
    const api = fakeApi({
      restoreSession: vi.fn(async () => true),
      getAccount: vi.fn(async () => {
        throw new ApiError(401, 'UNAUTHORIZED');
      }),
    });

    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    expect(await screen.findByRole('heading', { name: 'Lose fat, keep your strength' })).toBeInTheDocument();
  });

  describe('PWA-5 to PWA-7: opening the app offline', () => {
    const completed = () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } });

    function copy(overrides: Partial<TodaySnapshot> = {}): TodaySnapshot {
      const date = belgradeToday();
      return {
        owner: 'petar@mail.com',
        disclaimerVersion: 1,
        savedAt: '2026-12-01T07:14:00.000Z',
        date,
        today: today({ date, day: { ...today().day, date } }),
        mealDay: mealDay({ date, today: date }),
        progress: progress({ today: date }),
        ...overrides,
      };
    }

    it('PWA-5: offline with a copy on this phone, Today opens from the copy and says so', async () => {
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={memoryTodayCache(copy())} isOnline={() => false} api={fakeApi()} loadApiStatus={up} />);

      expect(await screen.findByText('Offline, showing data from 08:14')).toBeInTheDocument();
      expect(await screen.findByText('Upper body')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
    });

    it('PWA-5: offline, the weight and the other tabs need a connection', async () => {
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={memoryTodayCache(copy())} isOnline={() => false} api={fakeApi()} loadApiStatus={up} />);

      expect(await screen.findByRole('region', { name: 'Sleep and weight' })).toHaveTextContent('Needs a connection');
      expect(screen.getAllByText('Needs a connection').length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Meals' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Today' })).toBeEnabled();
    });

    it('PWA-6: a copy from an earlier day is shown as last seen, never as today', async () => {
      const old = copy({ date: '2026-11-20', today: today({ date: '2026-11-20' }) });
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={memoryTodayCache(old)} isOnline={() => false} api={fakeApi()} loadApiStatus={up} />);

      expect(await screen.findByText('Offline, showing Friday, November 20 as last seen')).toBeInTheDocument();
    });

    it('PWA-5: offline without a copy shows sign-up', async () => {
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={memoryTodayCache()} isOnline={() => false} api={fakeApi()} loadApiStatus={up} />);

      expect(await screen.findByRole('heading', { name: 'Lose fat, keep your strength' })).toBeInTheDocument();
    });

    it('PWA-7: when the connection comes back the session is restored', async () => {
      let online = false;
      const restoreSession = vi.fn(async () => online);
      const api = fakeApi({ restoreSession, getAccount: vi.fn(async () => completed()) });
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={memoryTodayCache(copy())} isOnline={() => online} api={api} loadApiStatus={up} />);
      await screen.findByText('Offline, showing data from 08:14');

      online = true;
      window.dispatchEvent(new Event('online'));

      await vi.waitFor(() => expect(screen.queryByText(/^Offline/)).not.toBeInTheDocument());
      expect(await screen.findByRole('button', { name: 'Meals' })).toBeEnabled();
    });

    it('PWA-5: signed in, the Today reads are kept on this phone', async () => {
      const todayCache = memoryTodayCache();
      const api = fakeApi({ restoreSession: vi.fn(async () => true), getAccount: vi.fn(async () => completed()) });
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={todayCache} api={api} loadApiStatus={up} />);

      await screen.findByText('Upper body');

      await vi.waitFor(async () => expect((await todayCache.load())?.today).toBeDefined());
      expect((await todayCache.load())?.owner).toBe('petar@mail.com');
    });

    it('PWA-6: logging out removes the copy', async () => {
      const todayCache = memoryTodayCache(copy());
      const api = fakeApi({ restoreSession: vi.fn(async () => true), getAccount: vi.fn(async () => completed()) });
      await renderWithI18n(<App workoutStore={memoryStore()} todayCache={todayCache} api={api} loadApiStatus={up} />);

      await userEvent.click(await screen.findByRole('button', { name: 'Profile' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      await vi.waitFor(async () => expect(await todayCache.load()).toBeUndefined());
    });
  });

  it('PRIV-02b, UI-2: /privacy opens the privacy notice without logging in', async () => {
    const api = fakeApi();
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} path="/privacy" />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument();
    expect(api.restoreSession).not.toHaveBeenCalled();
  });

  it('SYNC-13: /help/step-sync opens the iPhone setup guide without logging in', async () => {
    const api = fakeApi();
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} path="/help/step-sync" />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Step sync on iPhone' })).toBeInTheDocument();
    expect(api.restoreSession).not.toHaveBeenCalled();
  });

  it('SRC-1: /sources opens the sources and licences page without logging in', async () => {
    const api = fakeApi();
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} path="/sources" />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Sources and licences' })).toBeInTheDocument();
    expect(api.restoreSession).not.toHaveBeenCalled();
  });
});
