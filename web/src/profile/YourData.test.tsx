import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import type { ExportFile } from '../api/apiClient';
import { renderWithI18n } from '../test/renderWithI18n';
import { YourData } from './YourData';

const FILE: ExportFile = { fileName: 'pft-export-2026-12-01.json', content: new Blob(['{}']) };

describe('YourData', () => {
  it('PRIV-01a, UI-1: the card explains the file and links to the privacy notice', async () => {
    await renderWithI18n(<YourData exportMyData={vi.fn(async () => FILE)} save={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Your data' })).toBeInTheDocument();
    expect(screen.getByText('One file with your profile, workouts, weights, meals and check-ins.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute('href', '/privacy');
  });

  it('SRC-1: links to the sources and licences page next to the privacy notice', async () => {
    await renderWithI18n(<YourData exportMyData={vi.fn(async () => FILE)} save={vi.fn()} />);

    expect(screen.getByRole('link', { name: 'Sources and licences' })).toHaveAttribute('href', '/sources');
  });

  it('PRIV-01, PRIV-01b: pressing Download my data saves the file from the API', async () => {
    const save = vi.fn();
    await renderWithI18n(<YourData exportMyData={vi.fn(async () => FILE)} save={save} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }));

    expect(save).toHaveBeenCalledWith(FILE);
  });

  it('PRIV-01h: while the file is made the button says Preparing and is disabled', async () => {
    await renderWithI18n(<YourData exportMyData={() => new Promise(() => {})} save={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }));

    expect(screen.getByRole('button', { name: 'Preparing…' })).toBeDisabled();
  });

  it('PRIV-01h: a failed download says so, saves nothing and can be tried again', async () => {
    const save = vi.fn();
    const exportMyData = vi.fn().mockRejectedValueOnce(new ApiError(500, 'UNKNOWN')).mockResolvedValueOnce(FILE);
    await renderWithI18n(<YourData exportMyData={exportMyData} save={save} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't download. Try again");
    expect(save).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }));
    expect(save).toHaveBeenCalledWith(FILE);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('PRIV-01h: without a connection it says the download needs one', async () => {
    await renderWithI18n(<YourData exportMyData={vi.fn().mockRejectedValue(new ApiError(0, 'NETWORK'))} save={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Needs a connection');
  });

  it('UI-3: the card is in Serbian too', async () => {
    await renderWithI18n(<YourData exportMyData={vi.fn(async () => FILE)} save={vi.fn()} />, 'sr-Latn');

    expect(screen.getByRole('button', { name: 'Preuzmi moje podatke' })).toBeInTheDocument();
  });
});
