import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { entry, mealDay } from '../meals/mealsFixtures';
import { renderWithI18n } from '../test/renderWithI18n';
import { MealsList } from './MealsList';

const DAY = mealDay({
  eaten: { kcal: 480, proteinG: 42, fatG: 22, carbsG: 24 },
  entries: [entry({ eaten: true }), entry({ id: 'e2', mealType: 'LUNCH', nameEn: 'Chicken with rice' })],
});

async function renderList() {
  const onOpenMeals = vi.fn();
  await renderWithI18n(<MealsList day={DAY} onOpenMeals={onOpenMeals} />);
  return onOpenMeals;
}

describe('MealsList', () => {
  it('HOME-01e: shows one row per slot with its state, meals and kcal', async () => {
    await renderList();

    const breakfast = screen.getByRole('listitem', { name: 'Breakfast' });
    expect(within(breakfast).getByText('Breakfast · eaten')).toBeInTheDocument();
    expect(within(breakfast).getByText('Protein tortilla with eggs')).toBeInTheDocument();
    expect(within(breakfast).getByText('480 kcal')).toBeInTheDocument();
    expect(within(screen.getByRole('listitem', { name: 'Lunch' })).getByText('Lunch · planned')).toBeInTheDocument();
    expect(within(screen.getByRole('listitem', { name: 'Dinner' })).getByText('Dinner · not planned yet')).toBeInTheDocument();
  });

  it('HOME-01e: an empty slot offers to pick from the kcal left and opens Meals on that slot', async () => {
    const onOpenMeals = await renderList();

    const dinner = screen.getByRole('listitem', { name: 'Dinner' });
    expect(within(dinner).getByText('Pick from 1,730 kcal left')).toBeInTheDocument();
    await userEvent.click(within(dinner).getByRole('button', { name: 'Pick Dinner' }));

    expect(onOpenMeals).toHaveBeenCalledWith('DINNER');
  });

  it('HOME-01e: Add meal opens Meals on today', async () => {
    const onOpenMeals = await renderList();

    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }));

    expect(onOpenMeals).toHaveBeenCalledWith(undefined);
  });
});
