import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DinnerSuggestion } from '../api/mealTypes';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { DinnerIdeas } from './DinnerIdeas';
import { DinnerToday } from './DinnerToday';
import { dinnerSuggestion, suggestedDinner, topUp } from './dinnerFixtures';

interface SetUp {
  suggestion?: DinnerSuggestion;
  api?: Parameters<typeof fakeApi>[0];
  canSwapTopUp?: boolean;
  language?: 'en' | 'sr-Latn';
}

async function setUp({ suggestion = dinnerSuggestion(), api: overrides = {}, canSwapTopUp = true, language = 'en' }: SetUp = {}) {
  const api = fakeApi(overrides);
  const onAdded = vi.fn();
  await renderWithI18n(<DinnerIdeas api={api} date="2026-12-01" suggestion={suggestion} canSwapTopUp={canSwapTopUp} onAdded={onAdded} />, language);
  return { api, onAdded };
}

const cards = () => within(screen.getByRole('list', { name: 'Dinners' })).getAllByRole('listitem');
const card = (index: number) => within(cards()[index] as HTMLElement);
const addTurkey = () => screen.getByRole('button', { name: 'Add Grilled turkey with vegetables to dinner' });

describe('DinnerIdeas', () => {
  it('DIN-3, DIN-5, DIN-6: each dinner shows its portion, values, carbs over and top-up', async () => {
    await setUp();

    expect(card(0).getByText('1.25 × serving')).toBeInTheDocument();
    expect(card(0).getByRole('heading', { name: 'Grilled turkey with vegetables' })).toBeInTheDocument();
    expect(card(0).getByText('With 70 g Canned tuna in water: 60 kcal, 14 g protein')).toBeInTheDocument();
    expect(card(2).getByText('+43 g carbs')).toBeInTheDocument();
  });

  it('DIN-6a: Other top-up swaps to the next one and back to the first', async () => {
    await setUp();

    await userEvent.click(card(0).getByRole('button', { name: 'Other top-up' }));
    expect(card(0).getByText('With 60 g Low-fat cottage cheese: 42 kcal, 8 g protein')).toBeInTheDocument();
    await userEvent.click(card(0).getByRole('button', { name: 'Other top-up' }));
    expect(card(0).getByText('With 70 g Canned tuna in water: 60 kcal, 14 g protein')).toBeInTheDocument();
  });

  it('DIN-6a: a dinner with one top-up has no Other top-up button', async () => {
    await setUp({ suggestion: dinnerSuggestion({ dinners: [suggestedDinner({ topUps: [topUp()] })] }) });

    expect(screen.queryByRole('button', { name: 'Other top-up' })).not.toBeInTheDocument();
  });

  it('ORG-2c: without swapping, the top-up is still shown and added', async () => {
    const { api } = await setUp({ canSwapTopUp: false });

    expect(screen.queryByRole('button', { name: 'Other top-up' })).not.toBeInTheDocument();
    await userEvent.click(addTurkey());
    expect(api.addFoodEntry).toHaveBeenCalledTimes(2);
  });

  it('DIN-9: Add plans the dinner at its portion and the shown top-up in grams, once', async () => {
    const { api, onAdded } = await setUp();

    await userEvent.click(card(0).getByRole('button', { name: 'Other top-up' }));
    await userEvent.click(addTurkey());

    expect(api.addFoodEntry).toHaveBeenNthCalledWith(1, '2026-12-01', { mealType: 'DINNER', kind: 'RECIPE', refId: 'grilled-turkey-vegetables', amount: 1.25 });
    expect(api.addFoodEntry).toHaveBeenNthCalledWith(2, '2026-12-01', { mealType: 'DINNER', kind: 'FOOD', refId: 'cottage-cheese', amount: 60 });
    expect(onAdded).toHaveBeenCalled();
    expect(addTurkey()).toBeDisabled();
  });

  it('DIN-9: a dinner without a top-up is added alone', async () => {
    const { api } = await setUp();

    await userEvent.click(screen.getByRole('button', { name: 'Add Cauliflower, cheese and egg bake to dinner' }));

    expect(api.addFoodEntry).toHaveBeenCalledTimes(1);
  });

  it('DIN-9: when adding fails, it says so and it can be tried again', async () => {
    const { onAdded } = await setUp({ api: { addFoodEntry: vi.fn(async () => Promise.reject(new Error('offline'))) } });

    await userEvent.click(addTurkey());

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save that. Try again.");
    expect(addTurkey()).toBeEnabled();
    expect(onAdded).not.toHaveBeenCalled();
  });

  it('DIN-7: a light dinner lists top-up foods alone, each added in grams', async () => {
    const light = [topUp({ grams: 210 }), topUp({ foodId: 'greek-yogurt', nameEn: 'Greek yogurt, nonfat', grams: 280 })];
    const { api } = await setUp({ suggestion: dinnerSuggestion({ status: 'LIGHT', dinners: [], light }) });

    expect(screen.getByText('Less than 250 kcal left, so here is a light dinner.')).toBeInTheDocument();
    expect(card(1).getByText('280 g')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add Greek yogurt, nonfat to dinner' }));
    expect(api.addFoodEntry).toHaveBeenCalledWith('2026-12-01', { mealType: 'DINNER', kind: 'FOOD', refId: 'greek-yogurt', amount: 280 });
  });

  it.each([
    ['AT_TARGET', "You have reached today's calories."],
    ['NOTHING_FITS', 'No dinner fits what is left today.'],
  ] as const)('ORG-2d, DIN-8, DIN-7a: %s is one line', async (status, text) => {
    await setUp({ suggestion: dinnerSuggestion({ status, dinners: [] }) });

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('SKL-06: shows the dinner in Serbian', async () => {
    await setUp({ language: 'sr-Latn' });

    expect(screen.getByRole('heading', { name: 'Ćuretina sa povrćem sa roštilja' })).toBeInTheDocument();
  });
});

describe('DinnerToday', () => {
  it('ORG-2a: shows what is left, the dinners and See all dinners', async () => {
    const onSeeAll = vi.fn();
    await renderWithI18n(<DinnerToday api={fakeApi()} date="2026-12-01" suggestion={dinnerSuggestion()} onAdded={vi.fn()} onSeeAll={onSeeAll} />);

    expect(screen.getByText('650 kcal and 75 g protein left')).toBeInTheDocument();
    expect(cards()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Other top-up' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See all dinners' }));
    expect(onSeeAll).toHaveBeenCalled();
  });
});
