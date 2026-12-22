import { screen } from '@testing-library/react';
import { renderWithI18n } from '../test/renderWithI18n';
import { PrivacyPage } from './PrivacyPage';

describe('PrivacyPage', () => {
  it('PRIV-02a: says what is stored, why, where, who sees it, how long, my rights and that there are no trackers', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument();
    for (const heading of ['What we store', 'Why', 'Where it is kept', 'Who can see it', 'How long', 'Your rights', 'No ads or trackers']) {
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument();
    }
    expect(screen.getByText(/Frankfurt/)).toBeInTheDocument();
    expect(screen.getByText(/up to 90 days/)).toBeInTheDocument();
  });

  it('PRIV-02d: explains that step sync sends only the step count, with a key I can revoke', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 2, name: 'Step sync from iPhone' })).toBeInTheDocument();
    expect(screen.getByText(/one number a day, your step count/)).toBeInTheDocument();
  });

  it('PRIV-02e: explains that a label photo stays on the phone and only the barcode goes to Open Food Facts', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 2, name: 'Scanning food' })).toBeInTheDocument();
    expect(screen.getByText(/read on your phone and never uploaded/)).toBeInTheDocument();
    expect(screen.getByText(/foods you scanned or added/)).toBeInTheDocument();
  });

  it('PRIV-02, AIL: explains that only the meal text goes to Anthropic, and for how long', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByRole('heading', { level: 2, name: 'AI food logging' })).toBeInTheDocument();
    expect(screen.getByText(/that text is sent to Anthropic/)).toBeInTheDocument();
    expect(screen.getByText(/deletes it within 30 days/)).toBeInTheDocument();
  });

  it('PRIV-02f: names sleep among the things stored', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByText(/daily weight, waist, steps and sleep/)).toBeInTheDocument();
  });

  it('SRC-1: links to the sources and licences page', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByRole('link', { name: 'Sources and licences' })).toHaveAttribute('href', '/sources');
  });

  it('PRIV-02c, UI-2: shows when it was last updated and has a way back', async () => {
    await renderWithI18n(<PrivacyPage />);

    expect(screen.getByText('Last updated 22 December 2026')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the app' })).toHaveAttribute('href', '/');
  });

  it('UI-2, UI-3: the page is in Serbian too', async () => {
    await renderWithI18n(<PrivacyPage />, 'sr-Latn');

    expect(screen.getByRole('heading', { level: 1, name: 'Privatnost' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nazad u aplikaciju' })).toBeInTheDocument();
  });
});
