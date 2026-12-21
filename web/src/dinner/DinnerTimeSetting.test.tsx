import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { savedCardTime } from './dinnerCardRules';
import { DinnerTimeSetting } from './DinnerTimeSetting';

describe('DinnerTimeSetting', () => {
  beforeEach(() => localStorage.clear());

  it('DIN-10b: shows 18:00 by default with the times from 12:00 to 23:00', async () => {
    await renderWithI18n(<DinnerTimeSetting />);

    const select = screen.getByRole('combobox', { name: 'Dinner suggestion from' });
    expect(select).toHaveValue('18:00');
    expect(screen.getAllByRole('option')).toHaveLength(23);
    expect(screen.getByText('Today shows the Dinner suggestion once lunch is eaten, or from this time. Saved on this phone.')).toBeInTheDocument();
  });

  it('DIN-10b: a picked time is saved on this phone', async () => {
    await renderWithI18n(<DinnerTimeSetting />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Dinner suggestion from' }), '16:30');

    expect(savedCardTime()).toBe('16:30');
    expect(screen.getByRole('combobox', { name: 'Dinner suggestion from' })).toHaveValue('16:30');
  });
});
