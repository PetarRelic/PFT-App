import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import type { ApiStatus } from '../api/health';
import { account, answers, fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { memoryStore } from '../workout/localWorkouts';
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

    expect(await screen.findByRole('heading', { name: 'Your daily targets' })).toBeInTheDocument();
  });

  it('ACC-02a: a completed account lands on Today after login', async () => {
    const api = fakeApi({ getAccount: vi.fn(async () => account({ onboarding: { nextStep: 'SUMMARY', complete: true } })) });
    await renderWithI18n(<App workoutStore={memoryStore()} api={api} loadApiStatus={up} />);

    await userEvent.click(await screen.findByRole('tab', { name: 'Log in' }));
    await userEvent.type(screen.getByLabelText('Email'), 'petar@mail.com');
    await userEvent.type(screen.getByLabelText('Password'), 'squat-every-day');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Your daily targets' })).toBeInTheDocument();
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
    await userEvent.type(await screen.findByLabelText('Type your email to confirm'), 'Petar@mail.com');
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));

    expect(api.deleteAccount).toHaveBeenCalledWith('Petar@mail.com');
    expect(await screen.findByText('Your account and data were deleted.')).toBeInTheDocument();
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
});
