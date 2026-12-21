import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { DinnerSuggestionScreen } from './DinnerSuggestionScreen';
import { dinnerSuggestion, suggestedDinner, topUp } from './dinnerFixtures';

function setUp(overrides: Parameters<typeof fakeApi>[0] = {}, language: 'en' | 'sr-Latn' = 'en') {
  const api = fakeApi(overrides);
  const onBack = vi.fn();
  const onSeeAll = vi.fn();
  const onAdded = vi.fn();
  renderWithI18n(<DinnerSuggestionScreen api={api} date="2026-12-01" onBack={onBack} onSeeAll={onSeeAll} onAdded={onAdded} />, language);
  return { api, onBack, onSeeAll, onAdded };
}

const dinnerCards = async () => within(await screen.findByRole('list', { name: 'Dinners' })).getAllByRole('listitem');

describe('DinnerSuggestionScreen', () => {
  it('DIN-10c: shows what is left for dinner, carbs marked for low carb', async () => {
    setUp();

    expect(await screen.findByRole('heading', { level: 1, name: 'Dinner suggestion' })).toBeInTheDocument();
    const left = screen.getByRole('region', { name: 'Left for dinner' });
    expect(within(left).getByText('650')).toBeInTheDocument();
    expect(within(left).getByText('75 g')).toBeInTheDocument();
    expect(within(left).getByText('25 g')).toBeInTheDocument();
    expect(within(left).getByText('carbs (low carb)')).toBeInTheDocument();
    expect(screen.getByText('Best 3 for what is left, most protein first.')).toBeInTheDocument();
  });

  it('DIN-3, DIN-5, DIN-6: each dinner shows its portion, values, carbs over and top-up', async () => {
    setUp();

    const [first, , third] = await dinnerCards();
    expect(within(first as HTMLElement).getByText('1.25 × serving')).toBeInTheDocument();
    expect(within(first as HTMLElement).getByRole('heading', { name: 'Grilled turkey with vegetables' })).toBeInTheDocument();
    expect(within(first as HTMLElement).getByText('With 70 g Canned tuna in water: 60 kcal, 14 g protein')).toBeInTheDocument();
    expect(within(third as HTMLElement).getByText('+43 g carbs')).toBeInTheDocument();
  });

  it('DIN-6a: Other top-up swaps to the next one and back to the first', async () => {
    const user = userEvent.setup();
    setUp();

    const [first] = await dinnerCards();
    await user.click(within(first as HTMLElement).getByRole('button', { name: 'Other top-up' }));
    expect(within(first as HTMLElement).getByText('With 60 g Low-fat cottage cheese: 42 kcal, 8 g protein')).toBeInTheDocument();
    await user.click(within(first as HTMLElement).getByRole('button', { name: 'Other top-up' }));
    expect(within(first as HTMLElement).getByText('With 70 g Canned tuna in water: 60 kcal, 14 g protein')).toBeInTheDocument();
  });

  it('DIN-6a: a dinner with one top-up has no Other top-up button', async () => {
    setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ dinners: [suggestedDinner({ topUps: [topUp()] })] })) });

    const [only] = await dinnerCards();
    expect(within(only as HTMLElement).queryByRole('button', { name: 'Other top-up' })).not.toBeInTheDocument();
  });

  it('DIN-9: Add plans the dinner at its portion and the shown top-up in grams, both in the dinner slot', async () => {
    const user = userEvent.setup();
    const { api, onAdded } = setUp();

    const [first] = await dinnerCards();
    await user.click(within(first as HTMLElement).getByRole('button', { name: 'Other top-up' }));
    await user.click(within(first as HTMLElement).getByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' }));

    expect(api.addFoodEntry).toHaveBeenNthCalledWith(1, '2026-12-01', { mealType: 'DINNER', kind: 'RECIPE', refId: 'grilled-turkey-vegetables', amount: 1.25 });
    expect(api.addFoodEntry).toHaveBeenNthCalledWith(2, '2026-12-01', { mealType: 'DINNER', kind: 'FOOD', refId: 'cottage-cheese', amount: 60 });
    expect(await screen.findByText('Dinner planned. You can still change it on Meals.')).toBeInTheDocument();
    expect(within(first as HTMLElement).getByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' })).toHaveTextContent('Added');
    expect(onAdded).toHaveBeenCalled();
  });

  it('DIN-9: a dinner without a top-up is added alone', async () => {
    const user = userEvent.setup();
    const { api } = setUp();

    const [, second] = await dinnerCards();
    await user.click(within(second as HTMLElement).getByRole('button', { name: 'Add Cauliflower, cheese and egg bake to dinner' }));

    expect(api.addFoodEntry).toHaveBeenCalledTimes(1);
  });

  it('DIN-9: when adding fails, it says so and nothing is marked added', async () => {
    const user = userEvent.setup();
    setUp({ addFoodEntry: vi.fn(async () => Promise.reject(new Error('offline'))) });

    const [first] = await dinnerCards();
    await user.click(within(first as HTMLElement).getByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' }));

    expect(await screen.findByText("Couldn't save that. Try again.")).toBeInTheDocument();
    expect(screen.queryByText('Dinner planned. You can still change it on Meals.')).not.toBeInTheDocument();
  });

  it('DIN-e: with a dinner planned it says so and shows the options only on request', async () => {
    const user = userEvent.setup();
    setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ dinnerPlanned: true })) });

    expect(await screen.findByText('Dinner planned')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Dinners' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show options anyway' }));
    expect(await dinnerCards()).toHaveLength(3);
  });

  it('DIN-7: a light dinner lists top-up foods alone, each added in grams', async () => {
    const user = userEvent.setup();
    const light = [topUp({ grams: 210 }), topUp({ foodId: 'greek-yogurt', nameSr: 'Grčki jogurt, posni', nameEn: 'Greek yogurt, nonfat', grams: 280 })];
    const { api } = setUp({
      getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ status: 'LIGHT', left: { kcal: 200, proteinG: 30, carbsG: 40 }, dinners: [], light })),
    });

    expect(await screen.findByText('Less than 250 kcal left, so here is a light dinner.')).toBeInTheDocument();
    const cards = await dinnerCards();
    expect(within(cards[1] as HTMLElement).getByText('280 g')).toBeInTheDocument();
    await user.click(within(cards[1] as HTMLElement).getByRole('button', { name: 'Add Greek yogurt, nonfat to dinner' }));
    expect(api.addFoodEntry).toHaveBeenCalledWith('2026-12-01', { mealType: 'DINNER', kind: 'FOOD', refId: 'greek-yogurt', amount: 280 });
  });

  it('DIN-8: at target it says so and suggests nothing', async () => {
    setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ status: 'AT_TARGET', left: { kcal: -40, proteinG: 0, carbsG: 0 }, dinners: [] })) });

    expect(await screen.findByText("You have reached today's calories.")).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Dinners' })).not.toBeInTheDocument();
  });

  it('DIN-7a: when nothing fits it points to all dinners', async () => {
    const user = userEvent.setup();
    const { onSeeAll } = setUp({ getDinnerSuggestion: vi.fn(async () => dinnerSuggestion({ status: 'NOTHING_FITS', dinners: [] })) });

    expect(await screen.findByText('No dinner fits what is left today.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See all dinners' }));
    expect(onSeeAll).toHaveBeenCalled();
  });

  it('DIN-10c: Back leaves the screen', async () => {
    const user = userEvent.setup();
    const { onBack } = setUp();

    await user.click(await screen.findByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('DIN-10c: a failed load can be tried again', async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(dinnerSuggestion());
    setUp({ getDinnerSuggestion: load });

    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await dinnerCards()).toHaveLength(3);
  });

  it('SKL-06: shows the dinner in Serbian', async () => {
    setUp({}, 'sr-Latn');

    const [first] = within(await screen.findByRole('list', { name: 'Večere' })).getAllByRole('listitem');
    expect(within(first as HTMLElement).getByRole('heading', { name: 'Ćuretina sa povrćem sa roštilja' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Predlog za večeru' })).toBeInTheDocument();
  });
});

