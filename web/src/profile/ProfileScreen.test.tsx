import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { answers, CAL_A_BODY, CAL_A_TARGETS, fakeApi } from '../test/fakeApi';
import { NO_UPDATES } from '../pwa/updates';
import { PwaProvider } from '../pwa/PwaContext';
import { renderWithI18n } from '../test/renderWithI18n';
import { ProfileScreen } from './ProfileScreen';

const complete = answers({
  onboarding: { nextStep: 'SUMMARY', complete: true },
  body: CAL_A_BODY,
  goal: { goalWeightKg: 85, pace: 'THREE_QUARTERS_PERCENT' },
  training: { daysPerWeek: 4, sessionMinutes: 60, experience: 'BEGINNER', equipment: ['BARBELL'] },
  food: { dietType: 'OMNIVORE', allergies: [], dislikedGroups: [], mealsPerDay: 4, carbStyle: 'LOW_CARB' },
});

async function renderProfile(api = fakeApi({ getProfile: vi.fn(async () => complete) })) {
  const onLogOut = vi.fn();
  await renderWithI18n(<ProfileScreen api={api} email="petar@mail.com" disclaimerVersion={1} onLogOut={onLogOut} onDeleted={vi.fn()} />);
  return { onLogOut };
}

const openPage = async (name: RegExp) => userEvent.click(await screen.findByRole('button', { name }));

describe('ProfileScreen', () => {
  it('PRF-05a, PRF-05b: a changed weight is saved and the new daily target is shown', async () => {
    const api = fakeApi({
      getProfile: vi.fn(async () => complete),
      saveBody: vi.fn(async () => complete),
      getTargets: vi.fn(async () => ({ ...CAL_A_TARGETS, targetKcal: 2190 })),
    });
    await renderProfile(api);

    await openPage(/^Body data/);
    await userEvent.clear(screen.getByLabelText('Current weight'));
    await userEvent.type(screen.getByLabelText('Current weight'), '93');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.saveBody).toHaveBeenCalledWith({ ...CAL_A_BODY, weightKg: 93 });
    expect(await screen.findByRole('status')).toHaveTextContent('Saved. Your new daily target is 2,190 kcal.');
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
  });

  it('ORG-5a: has my targets on top, then the three groups', async () => {
    await renderProfile();
    await screen.findByRole('heading', { name: 'My targets' });

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'My targets',
      'My goal and body',
      'App settings',
      'Account and privacy',
    ]);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  describe('ORG-5a to ORG-5c: opens every Profile row on its own page and shows its current value', () => {
    it.each([
      ['Goal and pace', '85 kg', 'Goal weight'],
      ['Body data', '95 kg', 'Current weight'],
      ['Food I eat', 'Low carb', 'Low carb'],
      ['Training', '4 days a week', 'Session length'],
      ['Health', '', 'I have kidney disease'],
      ['Language', 'English', 'Srpski'],
      ['Appearance', 'Same as phone', 'Dark'],
      ['Dinner ideas on Today', 'from 18:00', 'Show dinner ideas from'],
    ])('%s: %s', async (row, value, inside) => {
      await renderProfile();
      const button = await screen.findByRole('button', { name: `${row} ${value}`.trim() });

      await userEvent.click(button);

      expect(await screen.findByRole('heading', { level: 1, name: row })).toHaveFocus();
      expect((await screen.findAllByText(new RegExp(`^${inside}`))).length).toBeGreaterThan(0);
      await userEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(await screen.findByRole('button', { name: `${row} ${value}`.trim() })).toHaveFocus();
    });

    it('ORG-5c: Step sync says whether it is on, and opens its card', async () => {
      await renderProfile(fakeApi({ getProfile: vi.fn(async () => complete), getStepSyncKey: vi.fn(async () => ({ exists: true })) }));

      await openPage(/^Step sync On$/);

      expect(await screen.findByText('Last sync: never')).toBeInTheDocument();
    });

    it('ORG-5b: the training page holds the gym plan switch and the rest timer settings', async () => {
      await renderProfile();

      await openPage(/^Training/);

      expect(await screen.findByRole('switch', { name: "Follow the app's gym plan" })).toBeInTheDocument();
      expect(screen.getByRole('switch', { name: 'Sound at end of rest' })).toBeInTheDocument();
    });
  });

  it('ORG-5e, ACC-03b: deletes the account only from its own page, with the typed email', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => complete) });
    await renderProfile(api);
    await screen.findByRole('heading', { name: 'My targets' });
    expect(screen.queryByRole('button', { name: 'Delete my account' })).not.toBeInTheDocument();

    await openPage(/^Delete account$/);
    const confirm = await screen.findByLabelText('Type your email to confirm');
    await userEvent.type(confirm, 'petar@mail.co');
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeDisabled();
    await userEvent.type(confirm, 'm');
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));

    expect(api.deleteAccount).toHaveBeenCalledWith('petar@mail.com');
  });

  it('ORG-5e, PRF-06c, SRC-1: Privacy and legal has the privacy notice, the sources and the disclaimer', async () => {
    await renderProfile();

    await openPage(/^Privacy and legal$/);

    expect(screen.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Sources and licences' })).toHaveAttribute('href', '/sources');
    expect(screen.getByRole('heading', { name: 'Please read before you start' })).toBeInTheDocument();
  });

  it('ORG-5e, PRIV-01a: my email is shown, and Download my data opens its page', async () => {
    await renderProfile();

    expect(await screen.findByText('petar@mail.com')).toBeInTheDocument();
    await openPage(/^Download my data$/);

    expect(screen.getByText('One file with your profile, workouts, weights, meals and check-ins.')).toBeInTheDocument();
  });

  it('ORG-5e: Log out logs out', async () => {
    const { onLogOut } = await renderProfile();

    await openPage(/^Log out$/);

    expect(onLogOut).toHaveBeenCalled();
  });

  it('ORG-5f: the logo is at the bottom of Profile', async () => {
    await renderProfile();

    const logOut = await screen.findByRole('button', { name: 'Log out' });
    expect(logOut.compareDocumentPosition(screen.getByText('Personal Fitness Trainer')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('PWA-2, ORG-5c: Install is a row only when the phone offers it', async () => {
    const install = vi.fn(async () => undefined);
    const offer = { kind: 'prompt', install } as const;
    await renderWithI18n(
      <PwaProvider install={{ current: () => offer, subscribe: () => () => undefined }} updates={NO_UPDATES}>
        <ProfileScreen api={fakeApi({ getProfile: vi.fn(async () => complete) })} email="petar@mail.com" disclaimerVersion={1} onLogOut={vi.fn()} onDeleted={vi.fn()} />
      </PwaProvider>,
    );

    await openPage(/^Install on this phone$/);
    await userEvent.click(await screen.findByRole('button', { name: 'Install the app' }));
    expect(install).toHaveBeenCalled();
    cleanup();

    await renderProfile();
    await screen.findByRole('heading', { name: 'My targets' });
    expect(screen.queryByRole('button', { name: 'Install on this phone' })).not.toBeInTheDocument();
  });
});
