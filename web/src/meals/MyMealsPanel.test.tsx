import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { food, mealDay, myMeal } from './mealsFixtures';
import { MealsScreen } from './MealsScreen';

const OATS = food({ id: 'oats', nameSr: 'Ovsene pahuljice', nameEn: 'Rolled oats', category: 'GRAINS', per100g: { kcal: 379, proteinG: 13.2, fatG: 6.5, carbsG: 57.8, fiberG: 10.1 }, allergens: ['GLUTEN'], unit: undefined });

async function openMyMeals(api = fakeApi()) {
  await renderWithI18n(<MealsScreen api={api} today="2026-12-01" account="petar@mail.com" />);
  await userEvent.click(await screen.findByRole('button', { name: 'My meals' }));
  return api;
}

describe('My meals and templates', () => {
  it('UI-8, MEAL-09a: a new meal is made from foods with grams, with live totals for one serving', async () => {
    const api = await openMyMeals(fakeApi({ searchFoods: vi.fn(async (query: string) => (query.startsWith('ov') ? [OATS] : [food()])) }));

    await userEvent.click(screen.getByRole('button', { name: 'New meal' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Moja kaša');
    await userEvent.click(screen.getByLabelText('Breakfast'));
    await userEvent.type(screen.getByLabelText('Add a food'), 'ov');
    await userEvent.click(await screen.findByRole('button', { name: /Rolled oats/ }));
    await userEvent.type(screen.getByLabelText('Add a food'), 'ja');
    await userEvent.click(await screen.findByRole('button', { name: /Egg/ }));
    const oatsGrams = screen.getByLabelText('Grams of Rolled oats');
    await userEvent.clear(oatsGrams);
    await userEvent.type(oatsGrams, '60');

    expect(screen.getByText('299 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.addMyMeal).toHaveBeenCalledWith({
      name: 'Moja kaša',
      mealTypes: ['BREAKFAST'],
      ingredients: [
        { foodId: 'oats', grams: 60 },
        { foodId: 'egg', grams: 50 },
      ],
    });
    expect(await screen.findByRole('heading', { name: 'My meals' })).toBeInTheDocument();
  });

  it('MEAL-09a: Save waits for a name, a meal type and a food', async () => {
    await openMyMeals();

    await userEvent.click(screen.getByRole('button', { name: 'New meal' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Prazno');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('MEAL-09a: a meal is edited with its saved foods, and deleted', async () => {
    const api = await openMyMeals(fakeApi({ listMyMeals: vi.fn(async () => [myMeal()]) }));

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Moja tortilja' }));
    expect(await screen.findByLabelText('Grams of Egg')).toHaveValue('120');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.changeMyMeal).toHaveBeenCalledWith('m1', { name: 'Moja tortilja', mealTypes: ['BREAKFAST'], ingredients: [{ foodId: 'egg', grams: 120 }] });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Moja tortilja' }));
    expect(api.deleteMyMeal).toHaveBeenCalledWith('m1');
  });

  it('MEAL-10c: shows the saved templates and deletes one', async () => {
    const template = { dayKind: 'TRAINING' as const, entries: [] };
    const api = await openMyMeals(fakeApi({ listMealTemplates: vi.fn(async () => [template]) }));

    const templates = screen.getByRole('region', { name: 'Day templates' });
    expect(await within(templates).findByText('Meals: 0')).toBeInTheDocument();
    expect(within(templates).getByText('Not saved')).toBeInTheDocument();
    await userEvent.click(within(templates).getByRole('button', { name: 'Delete Training day template' }));

    expect(api.deleteMealTemplate).toHaveBeenCalledWith('TRAINING');
  });

  it('UI-8: Back returns to the day', async () => {
    const api = await openMyMeals(fakeApi({ getMealDay: vi.fn(async () => mealDay()) }));

    await userEvent.click(screen.getByRole('button', { name: 'Back to meals' }));

    expect(await screen.findByRole('region', { name: 'Calories left' })).toBeInTheDocument();
    expect(api.getMealDay).toHaveBeenCalled();
  });
});
