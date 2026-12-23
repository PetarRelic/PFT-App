import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mealDay } from '../meals/mealsFixtures';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { dinnerSuggestion } from './dinnerFixtures';
import { DinnerTab } from './DinnerTab';

const DAY = mealDay();

async function setUp(overrides: Parameters<typeof fakeApi>[0] = {}, day = DAY) {
  const onAdded = vi.fn();
  await renderWithI18n(<DinnerTab api={fakeApi(overrides)} day={day} onAdded={onAdded} others={(shown) => <p>others without {shown.length}</p>} />);
  return { onAdded };
}

describe('DinnerTab', () => {
  it('ORG-2b: starts with the best for tonight, then the others without repeating them', async () => {
    await setUp();

    expect(screen.getByRole('heading', { name: 'Best for tonight' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Other dinners' })).toBeInTheDocument();
    expect(screen.getByText('others without 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Other top-up' })).toBeInTheDocument();
  });

  it('ORG-2b: on another date it is the best for this day', async () => {
    await setUp({}, mealDay({ date: '2026-12-02' }));

    expect(await screen.findByRole('heading', { name: 'Best for this day' })).toBeInTheDocument();
  });

  it('ORG-2d, DIN-9: with a dinner planned it shows the options only on request', async () => {
    await setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ dinnerPlanned: true })) });

    expect(await screen.findByText('Dinner planned')).toBeInTheDocument();
    expect(screen.getByText('others without 0')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show options anyway' }));
    expect(screen.getByRole('list', { name: 'Dinners' })).toBeInTheDocument();
    expect(screen.getByText('others without 3')).toBeInTheDocument();
  });

  it('a failed load can be tried again, and the other dinners are there meanwhile', async () => {
    await setUp({ getDinnerSuggestion: vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(dinnerSuggestion()) });

    expect(await screen.findByText('others without 0')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('list', { name: 'Dinners' })).toBeInTheDocument();
  });
});
