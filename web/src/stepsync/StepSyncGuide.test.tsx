import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { StepSyncGuide } from './StepSyncGuide';

const ORIGIN = 'https://pft-web-x2hy.onrender.com';

describe('StepSyncGuide', () => {
  it('SYNC-13, SYNC-14: the guide lists the steps in order, with the Shortcuts action names in English', async () => {
    await renderWithI18n(<StepSyncGuide origin={ORIGIN} copy={vi.fn()} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Step sync on iPhone' })).toBeInTheDocument();
    const steps = screen.getAllByRole('listitem');
    expect(steps.length).toBeGreaterThanOrEqual(7);
    expect(steps[2]).toHaveTextContent('Find Health Samples');
    expect(steps[3]).toHaveTextContent('Calculate Statistics');
    expect(steps[4]).toHaveTextContent('Get Contents of URL');
    expect(screen.getByText(/Time of Day/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Optional: morning backup' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the app' })).toHaveAttribute('href', '/');
  });

  it('SYNC-14a: the address and the header name can be copied', async () => {
    const copy = vi.fn(async () => undefined);
    await renderWithI18n(<StepSyncGuide origin={ORIGIN} copy={copy} />);

    expect(screen.getByText(`${ORIGIN}/api/sync/steps`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copy address' }));
    await userEvent.click(screen.getByRole('button', { name: 'Copy header name' }));

    expect(copy).toHaveBeenNthCalledWith(1, `${ORIGIN}/api/sync/steps`);
    expect(copy).toHaveBeenNthCalledWith(2, 'Authorization');
  });

  it('SYNC-13: the guide is in Serbian too, with the action names unchanged', async () => {
    await renderWithI18n(<StepSyncGuide origin={ORIGIN} copy={vi.fn()} />, 'sr-Latn');

    expect(screen.getByRole('heading', { level: 1, name: 'Sinhronizacija koraka na iPhone-u' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[2]).toHaveTextContent('Find Health Samples');
  });
});
