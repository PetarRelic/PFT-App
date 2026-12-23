import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DayLogRequest } from '../api/progressTypes';
import { progress } from '../progress/progressFixtures';
import type { Language } from '../i18n/language';
import { renderWithI18n } from '../test/renderWithI18n';
import { SleepWeightLine } from './SleepWeightLine';

async function renderLine(logged: DayLogRequest, { readOnly = false, language = 'en' }: { readOnly?: boolean; language?: Language } = {}) {
  const onOpen = vi.fn();
  await renderWithI18n(<SleepWeightLine progress={progress({ days: [{ date: '2026-12-01', ...logged }] })} onOpen={onOpen} readOnly={readOnly} />, language);
  return onOpen;
}

describe('SleepWeightLine', () => {
  it.each([
    [{ sleepHours: 7.5, weightKg: 92.4 }, 'Slept 7.5 h, 92.4 kg'],
    [{ sleepHours: 7.25 }, 'Slept 7.25 h'],
    [{ weightKg: 92.4 }, '92.4 kg'],
    [{ sleepQuality: 4 }, 'Sleep quality 4'],
    [{ sleepHours: 7, sleepQuality: 4 }, 'Slept 7 h'],
  ])('ORG-1c: leaves out a missing value: %j', async (logged, text) => {
    const onOpen = await renderLine(logged);

    expect(screen.getByText(text)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit sleep and weight' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('ORG-1c: with neither logged it offers Add', async () => {
    const onOpen = await renderLine({ steps: 900 });

    expect(screen.getByText('Sleep and weight not logged')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add sleep and weight' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('PWA-5: offline it can be read but not changed', async () => {
    await renderLine({ weightKg: 92.4 }, { readOnly: true });

    expect(screen.getByText('92.4 kg')).toBeInTheDocument();
    expect(screen.getByText('Needs a connection')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('UI-3: in Serbian', async () => {
    await renderLine({ sleepHours: 7.5, weightKg: 92.4 }, { language: 'sr-Latn' });

    expect(screen.getByText('San 7,5 h, 92,4 kg')).toBeInTheDocument();
  });
});
