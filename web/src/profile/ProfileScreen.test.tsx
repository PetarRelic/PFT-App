import { screen } from '@testing-library/react';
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
});

function renderProfile(api = fakeApi({ getProfile: vi.fn(async () => complete) })) {
  return renderWithI18n(
    <ProfileScreen api={api} email="petar@mail.com" disclaimerVersion={1} onLogOut={vi.fn()} onDeleted={vi.fn()} />,
  );
}

describe('ProfileScreen', () => {
  it('PRF-05a, PRF-05b: a changed weight is saved and the new daily target is shown', async () => {
    const api = fakeApi({
      getProfile: vi.fn(async () => complete),
      saveBody: vi.fn(async () => complete),
      getTargets: vi.fn(async () => ({ ...CAL_A_TARGETS, targetKcal: 2190 })),
    });
    await renderProfile(api);

    await userEvent.click((await screen.findAllByRole('button', { name: 'Edit' }))[0] as HTMLElement);
    await userEvent.clear(screen.getByLabelText('Current weight'));
    await userEvent.type(screen.getByLabelText('Current weight'), '93');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.saveBody).toHaveBeenCalledWith({ ...CAL_A_BODY, weightKg: 93 });
    expect(await screen.findByRole('status')).toHaveTextContent('Saved. Your new daily target is 2,190 kcal.');
  });

  it('ACC-03b: Delete stays disabled until the exact email is typed', async () => {
    await renderProfile();

    const confirm = await screen.findByLabelText('Type your email to confirm');
    await userEvent.type(confirm, 'petar@mail.co');
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeDisabled();

    await userEvent.type(confirm, 'm');
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeEnabled();
  });

  it('DIN-10b: the Food section has the Dinner suggestion time', async () => {
    await renderProfile();

    expect(await screen.findByRole('combobox', { name: 'Dinner suggestion from' })).toHaveValue('18:00');
  });

  it('PRF-06c: the disclaimer can be read from Profile', async () => {
    await renderProfile();

    await userEvent.click(await screen.findByRole('button', { name: 'Read the disclaimer' }));

    expect(screen.getByRole('heading', { name: 'Please read before you start' })).toBeInTheDocument();
  });

  it('PWA-2: Profile offers to install the app when the browser allows it', async () => {
    const install = vi.fn(async () => undefined);
    const offer = { kind: 'prompt', install } as const;
    await renderWithI18n(
      <PwaProvider install={{ current: () => offer, subscribe: () => () => undefined }} updates={NO_UPDATES}>
        <ProfileScreen api={fakeApi({ getProfile: vi.fn(async () => complete) })} email="petar@mail.com" disclaimerVersion={1} onLogOut={vi.fn()} onDeleted={vi.fn()} />
      </PwaProvider>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Install the app' }));

    expect(install).toHaveBeenCalled();
  });

  it('PRIV-01a, UI-1: Profile has the Your data card above Delete account', async () => {
    await renderProfile();

    const yourData = await screen.findByRole('heading', { name: 'Your data' });
    const deleteTitle = screen.getByRole('heading', { name: 'Delete account' });
    expect(yourData.compareDocumentPosition(deleteTitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download my data' })).toBeInTheDocument();
  });
});
