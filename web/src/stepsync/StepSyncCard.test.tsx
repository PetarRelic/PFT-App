import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { StepSyncCard, type StepSyncKeyApi } from './StepSyncCard';

const NOW = new Date('2026-12-12T21:30:00Z');
const KEY = 'pft_steps_0123456789abcdefghijklmnopqrstuvwxyzABCDEFG';

function fakeKeyApi(overrides: Partial<StepSyncKeyApi> = {}): StepSyncKeyApi {
  return {
    getStepSyncKey: vi.fn(async () => ({ exists: false })),
    createStepSyncKey: vi.fn(async () => ({ key: KEY, createdAt: '2026-12-12T21:30:00Z' })),
    revokeStepSyncKey: vi.fn(async () => undefined),
    ...overrides,
  };
}

function renderCard(api = fakeKeyApi(), copy = vi.fn(async () => undefined), language: 'en' | 'sr-Latn' = 'en') {
  return renderWithI18n(<StepSyncCard api={api} copy={copy} now={() => NOW} />, language);
}

describe('StepSyncCard', () => {
  it('UI-11: without a key the card explains step sync and offers to create one', async () => {
    await renderCard();

    expect(screen.getByRole('heading', { name: 'Step sync' })).toBeInTheDocument();
    expect(await screen.findByText('Log your steps from iPhone Health every night, automatically.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create step sync key' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Revoke' })).not.toBeInTheDocument();
  });

  it('SYNC-01, UI-12: a new key is shown once with Copy and a link to the guide; closing hides it for good', async () => {
    const copy = vi.fn(async () => undefined);
    const api = fakeKeyApi({
      getStepSyncKey: vi.fn().mockResolvedValueOnce({ exists: false }).mockResolvedValue({ exists: true, createdAt: '2026-12-12T21:30:00Z' }),
    });
    await renderCard(api, copy);

    await userEvent.click(await screen.findByRole('button', { name: 'Create step sync key' }));

    const dialog = await screen.findByRole('dialog', { name: 'Your step sync key' });
    expect(within(dialog).getByText(KEY)).toBeInTheDocument();
    expect(within(dialog).getByText("Save it in your shortcut now. For your safety we can't show it again.")).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Open the setup guide' })).toHaveAttribute('href', '/help/step-sync');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Copy' }));
    expect(copy).toHaveBeenCalledWith(KEY);
    expect(await within(dialog).findByRole('status')).toHaveTextContent('Copied');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(KEY)).not.toBeInTheDocument();
    expect(await screen.findByText('Last sync: never')).toBeInTheDocument();
  });

  it('SYNC-11a, UI-11: with a key the card shows the last sync, the guide link, a new key and Revoke', async () => {
    await renderCard(fakeKeyApi({
      getStepSyncKey: vi.fn(async () => ({ exists: true, createdAt: '2026-12-10T10:00:00Z', lastUsedAt: '2026-12-11T22:00:00Z' })),
    }));

    expect(await screen.findByText('Last sync: yesterday, 23:00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Set up on iPhone' })).toHaveAttribute('href', '/help/step-sync');
    expect(screen.getByRole('button', { name: 'Create a new key' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revoke' })).toBeInTheDocument();
  });

  it('SYNC-03: a new key asks first, because the old one stops working', async () => {
    const api = fakeKeyApi({ getStepSyncKey: vi.fn(async () => ({ exists: true, createdAt: '2026-12-10T10:00:00Z' })) });
    await renderCard(api);

    await userEvent.click(await screen.findByRole('button', { name: 'Create a new key' }));
    expect(screen.getByText('The old key stops working. Your shortcut needs the new one.')).toBeInTheDocument();
    expect(api.createStepSyncKey).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, make a new key' }));

    expect(api.createStepSyncKey).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('dialog', { name: 'Your step sync key' })).toBeInTheDocument();
  });

  it('SYNC-04: Revoke asks first, then the card goes back to Create', async () => {
    const api = fakeKeyApi({
      getStepSyncKey: vi.fn().mockResolvedValueOnce({ exists: true, createdAt: '2026-12-10T10:00:00Z' }).mockResolvedValue({ exists: false }),
    });
    await renderCard(api);

    await userEvent.click(await screen.findByRole('button', { name: 'Revoke' }));
    expect(screen.getByText('Revoke the key? Your shortcut stops sending steps.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(api.revokeStepSyncKey).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Revoke' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, revoke' }));

    expect(api.revokeStepSyncKey).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Create step sync key' })).toBeInTheDocument();
  });

  it('UI-11: a failed call says so and the card stays usable', async () => {
    await renderCard(fakeKeyApi({ createStepSyncKey: vi.fn().mockRejectedValue(new Error('down')) }));

    await userEvent.click(await screen.findByRole('button', { name: 'Create step sync key' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again.');
    expect(screen.getByRole('button', { name: 'Create step sync key' })).toBeEnabled();
  });

  it('UI-11: the card is in Serbian too', async () => {
    await renderCard(fakeKeyApi(), vi.fn(), 'sr-Latn');

    expect(await screen.findByRole('button', { name: 'Napravi ključ za korake' })).toBeInTheDocument();
  });
});
