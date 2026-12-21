import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { DinnerCard } from './DinnerCard';
import { dinnerSuggestion, topUp } from './dinnerFixtures';

function setUp(overrides: Parameters<typeof fakeApi>[0] = {}) {
  const api = fakeApi(overrides);
  const onOpen = vi.fn();
  const onAdded = vi.fn();
  const view = renderWithI18n(<DinnerCard api={api} date="2026-12-01" onOpen={onOpen} onAdded={onAdded} />);
  return { api, onOpen, onAdded, view };
}

describe('DinnerCard', () => {
  it('DIN-10a: shows what is left and the best dinner with its top-up', async () => {
    setUp();

    const card = await screen.findByRole('region', { name: 'Dinner suggestion' });
    expect(within(card).getByText('650 kcal and 75 g protein left')).toBeInTheDocument();
    expect(within(card).getByRole('heading', { name: 'Grilled turkey with vegetables' })).toBeInTheDocument();
    expect(within(card).getByText('With 70 g Canned tuna in water: 60 kcal, 14 g protein')).toBeInTheDocument();
    expect(within(card).queryByText('Cauliflower, cheese and egg bake')).not.toBeInTheDocument();
  });

  it('DIN-9: Add plans the best dinner and its top-up', async () => {
    const user = userEvent.setup();
    const { api, onAdded } = setUp();

    await user.click(await screen.findByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' }));

    expect(api.addFoodEntry).toHaveBeenCalledTimes(2);
    expect(onAdded).toHaveBeenCalled();
  });

  it('DIN-10c: See more dinners opens the Dinner suggestion screen', async () => {
    const user = userEvent.setup();
    const { onOpen } = setUp();

    await user.click(await screen.findByRole('button', { name: 'See more dinners' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('DIN-7: for a light dinner it shows the first top-up food', async () => {
    setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ status: 'LIGHT', dinners: [], light: [topUp({ grams: 210 })] })) });

    expect(await screen.findByRole('heading', { name: 'Low-fat cottage cheese' })).toBeInTheDocument();
    expect(screen.getByText('210 g')).toBeInTheDocument();
  });

  it.each(['AT_TARGET', 'NOTHING_FITS'] as const)('DIN-10a: with %s the card is not shown', async (status) => {
    const load = vi.fn(async () => dinnerSuggestion({ status, dinners: [] }));
    setUp({ getDinnerSuggestion: load });

    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByRole('region', { name: 'Dinner suggestion' })).not.toBeInTheDocument();
  });

  it('DIN-10a: a failed load shows nothing, so Today stays calm', async () => {
    const load = vi.fn(async () => Promise.reject(new Error('down')));
    setUp({ getDinnerSuggestion: load });

    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Dinner suggestion' })).not.toBeInTheDocument();
  });
});
