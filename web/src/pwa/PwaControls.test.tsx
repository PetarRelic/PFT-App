import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import type { Install, InstallOption } from './install';
import { PwaProvider } from './PwaContext';
import { InstallApp, UpdateBar } from './PwaControls';
import { NO_UPDATES, type Updates } from './updates';

function installWith(option: InstallOption): Install {
  return { current: () => option, subscribe: () => () => undefined };
}

describe('PwaControls', () => {
  it('PWA-2: Install the app opens the browser prompt', async () => {
    const install = vi.fn(async () => undefined);
    await renderWithI18n(
      <PwaProvider install={installWith({ kind: 'prompt', install })} updates={NO_UPDATES}>
        <InstallApp />
      </PwaProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Install the app' }));

    expect(install).toHaveBeenCalled();
  });

  it('PWA-2: on an iPhone it explains Share, then Add to Home Screen', async () => {
    await renderWithI18n(
      <PwaProvider install={installWith({ kind: 'ios' })} updates={NO_UPDATES}>
        <InstallApp />
      </PwaProvider>,
    );

    expect(screen.getByText('On iPhone: tap Share, then Add to Home Screen.')).toBeInTheDocument();
  });

  it('PWA-2: installed, nothing shows', async () => {
    await renderWithI18n(
      <PwaProvider install={installWith({ kind: 'none' })} updates={NO_UPDATES}>
        <InstallApp />
      </PwaProvider>,
    );

    expect(screen.queryByRole('heading', { name: 'Install the app' })).not.toBeInTheDocument();
  });

  it('PWA-4: a new version shows a bar, and Reload applies it', async () => {
    const apply = vi.fn();
    const updates: Updates = { subscribe: (listener) => (listener(apply), () => undefined) };
    await renderWithI18n(
      <PwaProvider install={installWith({ kind: 'none' })} updates={updates}>
        <UpdateBar />
      </PwaProvider>,
    );

    expect(screen.getByText('New version ready')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(apply).toHaveBeenCalled();
  });
});
