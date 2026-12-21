import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { entry, food, mealDay, suggested, suggestions } from './mealsFixtures';
import { myFood } from '../scan/scanFixtures';
import { foodOf } from '../scan/myFoodText';
import type { ScanTools } from '../scan/scanTools';
import { MealsScreen } from './MealsScreen';

const TODAY = '2026-12-01';

const NO_CAMERA: ScanTools = {
  openCamera: vi.fn(async () => {
    throw new Error('no camera');
  }),
  barcodeReader: vi.fn(),
  readLabel: vi.fn(),
  photoUrl: vi.fn(() => 'blob:photo'),
  forgetPhoto: vi.fn(),
};

async function openMeals(api = fakeApi()) {
  await renderWithI18n(<MealsScreen api={api} today={TODAY} />);
  await screen.findByRole('region', { name: 'Calories left' });
  return api;
}

describe('MealsScreen', () => {
  it('UI-6, SUG-1, PRF-04j: shows kcal left, the meal type tabs, the filter line and suggestions for the first meal', async () => {
    const api = await openMeals();

    const card = screen.getByRole('region', { name: 'Calories left' });
    expect(within(card).getByText('2,210')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Snack']);
    expect(screen.getByRole('tab', { name: 'Breakfast' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Filtered for you: no fish except canned tuna in water')).toBeInTheDocument();
    expect(await screen.findByText('Salata sa tunjevinom i pasuljem')).toBeInTheDocument();
    expect(screen.getAllByText('Fits')).toHaveLength(2);
    expect(api.getMealSuggestions).toHaveBeenCalledWith(TODAY, 'BREAKFAST');
  });

  it('MEAL-02b: the add button puts a suggestion in the chosen meal type and reloads the day', async () => {
    const api = await openMeals();

    await userEvent.click(screen.getByRole('tab', { name: 'Lunch' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add Canned tuna and white bean salad to lunch' }));

    expect(api.getMealSuggestions).toHaveBeenLastCalledWith(TODAY, 'LUNCH');
    expect(api.addFoodEntry).toHaveBeenCalledWith(TODAY, { mealType: 'LUNCH', kind: 'RECIPE', refId: 'tuna-bean-salad', amount: 1 });
    expect(api.getMealDay).toHaveBeenCalledTimes(2);
  });

  it('MEAL-03a, MEAL-02c, DAY-5: an entry is marked eaten, made bigger and removed, and shows an allergen warning', async () => {
    const tortilla = entry({ allergenWarning: true });
    const api = await openMeals(fakeApi({ getMealDay: vi.fn(async () => mealDay({ entries: [tortilla] })) }));
    expect(screen.getByRole('tab', { name: 'Lunch' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('tab', { name: 'Breakfast' }));
    const list = screen.getByRole('list', { name: 'In this meal' });

    expect(within(list).getByText('Has one of your allergens')).toBeInTheDocument();
    expect(within(list).getByText('1 × serving')).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('button', { name: 'Mark eaten' }));
    await userEvent.click(within(list).getByRole('button', { name: 'More of Protein tortilla with eggs' }));
    await userEvent.click(within(list).getByRole('button', { name: 'Remove Protein tortilla with eggs' }));

    expect(api.changeFoodEntry).toHaveBeenCalledWith('e1', { mealType: 'BREAKFAST', amount: 1, eaten: true });
    expect(api.changeFoodEntry).toHaveBeenCalledWith('e1', { mealType: 'BREAKFAST', amount: 1.25, eaten: false });
    expect(api.deleteFoodEntry).toHaveBeenCalledWith('e1');
  });

  it('MEAL-7, MEAL-8: shows the status and missing protein of a planned day', async () => {
    const planned = { kcal: 1200, proteinG: 90, fatG: 40, carbsG: 80, status: 'UNDER_FLOOR' as const, kcalLeft: 1010, kcalOver: 0, proteinMissingG: 56 };
    await openMeals(fakeApi({ getMealDay: vi.fn(async () => mealDay({ planned, entries: [entry({ mealType: 'LUNCH' })] })) }));

    expect(screen.getByText('Under the safe minimum of 1,500 kcal. Add more food.')).toBeInTheDocument();
    expect(screen.getByText('Add about 56 g protein')).toBeInTheDocument();
    expect(screen.getByText('Protein left 72 g · Fat 58 g · Carbs 90 g')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Breakfast' })).toHaveAttribute('aria-selected', 'true');
  });

  it('SUG-4: Show all lists every meal with Fits or how much it goes over', async () => {
    await openMeals();

    await userEvent.click(await screen.findByRole('button', { name: 'Show all (3)' }));

    expect(screen.getByText('+140 kcal over')).toBeInTheDocument();
    expect(screen.getByText('Junetina u gulašu sa pireom')).toBeInTheDocument();
  });

  it('SUG-6: with no match it says so, shows the closest meals and the dislikes hint', async () => {
    const noMatch = suggestions({ top: [], noMatch: true, closest: [suggested({ fits: false, kcalOver: 60 })], dislikesRemovedSome: true });
    await openMeals(fakeApi({ getMealSuggestions: vi.fn(async () => noMatch) }));

    expect(await screen.findByText('No meal fits what is left today.')).toBeInTheDocument();
    expect(screen.getByText('Too strict? Check your disliked foods in Profile.')).toBeInTheDocument();
    expect(screen.getByText('+60 kcal over')).toBeInTheDocument();
  });

  it('UI-7, MEAL-04a: the recipe sheet shows ingredients for the portion and adds it as eaten', async () => {
    const api = await openMeals();

    await userEvent.click(await screen.findByRole('button', { name: /Salata sa tunjevinom i pasuljem/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Canned tuna and white bean salad' });
    expect(await within(sheet).findByText('Drain the tuna and beans.')).toBeInTheDocument();
    await userEvent.click(within(sheet).getByRole('button', { name: 'Bigger portion' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Bigger portion' }));

    expect(within(sheet).getAllByText('225 g')).toHaveLength(2);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add as eaten' }));
    expect(api.addFoodEntry).toHaveBeenCalledWith(TODAY, { mealType: 'BREAKFAST', kind: 'RECIPE', refId: 'tuna-bean-salad', amount: 1.5, eaten: true });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('UI-7: Save as my meal keeps the recipe ingredients for the portion', async () => {
    const api = await openMeals();

    await userEvent.click(await screen.findByRole('button', { name: /Salata sa tunjevinom i pasuljem/ }));
    const sheet = await screen.findByRole('dialog');
    await userEvent.click(await within(sheet).findByRole('button', { name: 'Save as my meal' }));

    expect(api.addMyMeal).toHaveBeenCalledWith({
      name: 'Canned tuna and white bean salad',
      mealTypes: ['LUNCH', 'DINNER'],
      ingredients: [
        { foodId: 'tuna-water', grams: 150 },
        { foodId: 'white-beans-canned', grams: 150 },
      ],
    });
    expect(within(sheet).getByText('Saved to my meals')).toBeInTheDocument();
  });

  it('FOOD-6, MEAL-03b: Log other food finds a food and logs grams as eaten, with household units', async () => {
    const api = await openMeals();

    await userEvent.click(screen.getByRole('button', { name: 'Log other food' }));
    const sheet = screen.getByRole('dialog', { name: 'Log other food' });
    await userEvent.type(within(sheet).getByLabelText('Find a food'), 'ja');
    await userEvent.click(await within(sheet).findByRole('button', { name: /Egg/ }));
    expect(within(sheet).getByLabelText('Amount')).toHaveValue('50');
    await userEvent.click(within(sheet).getByRole('button', { name: /3 × egg/ }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add as eaten' }));

    expect(api.searchFoods).toHaveBeenCalledWith('ja');
    expect(api.addFoodEntry).toHaveBeenCalledWith(TODAY, { mealType: 'BREAKFAST', kind: 'FOOD', refId: food().id, amount: 150, eaten: true });
  });

  it('UFD-3: my foods come first in the search, tagged Mine', async () => {
    await openMeals(fakeApi({ searchFoods: vi.fn(async () => [foodOf(myFood()), food()]) }));

    await userEvent.click(screen.getByRole('button', { name: 'Log other food' }));
    await userEvent.type(screen.getByLabelText('Find a food'), 'to');

    const results = await screen.findAllByRole('button', { name: /kcal \/ 100 g/ });
    expect(results[0]).toHaveTextContent('Protein tortilla');
    expect(within(results[0] as HTMLElement).getByText('Mine')).toBeInTheDocument();
    expect(within(results[1] as HTMLElement).queryByText('Mine')).not.toBeInTheDocument();
  });

  it('UI-14, UFD-3: Scan in Log other food comes back with the scanned food chosen and one serving filled in', async () => {
    const tortilla = myFood();
    const api = fakeApi({ lookUpBarcode: vi.fn(async () => ({ result: 'MINE' as const, code: '8600043003055', myFood: tortilla })) });
    await renderWithI18n(<MealsScreen api={api} today={TODAY} scanTools={NO_CAMERA} />);
    await screen.findByRole('button', { name: 'Log other food' });

    await userEvent.click(screen.getByRole('button', { name: 'Log other food' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Log other food' })).getByRole('button', { name: 'Scan' }));
    await userEvent.type(screen.getByLabelText('Type the barcode'), '8600043003055');
    await userEvent.click(screen.getByRole('button', { name: 'Find' }));

    const sheet = await screen.findByRole('dialog', { name: 'Log other food' });
    expect(within(sheet).getByText('Protein tortilla')).toBeInTheDocument();
    expect(within(sheet).getByLabelText('Amount')).toHaveValue('40');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add as eaten' }));
    expect(api.addFoodEntry).toHaveBeenCalledWith(TODAY, { mealType: 'BREAKFAST', kind: 'FOOD', refId: 'my:f1', amount: 40, eaten: true });
  });

  it('UFD-7: My foods opens the list of my foods next to My meals', async () => {
    await openMeals();

    await userEvent.click(screen.getByRole('button', { name: 'My foods' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'My foods' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to meals' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Meals' })).toBeInTheDocument();
  });

  it('DAY-3: days go 7 back and 7 ahead, and future days cannot be eaten', async () => {
    const api = await openMeals();

    await userEvent.click(screen.getByRole('button', { name: 'Next day' }));
    await screen.findByText('Wednesday, December 2');
    await userEvent.click(screen.getByRole('button', { name: 'Log other food' }));
    await userEvent.type(screen.getByLabelText('Find a food'), 'ja');
    await userEvent.click(await screen.findByRole('button', { name: /Egg/ }));

    expect(screen.getByRole('button', { name: 'Add as eaten' })).toBeDisabled();
    expect(api.getMealDay).toHaveBeenLastCalledWith('2026-12-02');
  });

  it('DAY-3: the next day button stops 7 days after today', async () => {
    await renderWithI18n(<MealsScreen api={fakeApi()} today={TODAY} />);

    for (let day = 0; day < 7; day++) {
      await userEvent.click(screen.getByRole('button', { name: 'Next day' }));
    }

    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
  });

  it('MEAL-10a: saves the day as the template of its kind', async () => {
    const api = await openMeals(fakeApi({ getMealDay: vi.fn(async () => mealDay({ entries: [entry()] })) }));

    await userEvent.click(screen.getByRole('button', { name: 'Save as training day template' }));

    expect(api.saveMealTemplate).toHaveBeenCalledWith('TRAINING', TODAY);
    expect(await screen.findByText('Saved. Your next training day starts with these meals.')).toBeInTheDocument();
  });

  it('MEAL-10b: says when the day came from a template', async () => {
    await openMeals(fakeApi({ getMealDay: vi.fn(async () => mealDay({ dayKind: 'REST', filledFromTemplate: true, entries: [entry()] })) }));

    expect(screen.getByText('Filled from your rest day template')).toBeInTheDocument();
  });

  it('SKL-06: shows the screen in Serbian', async () => {
    await renderWithI18n(<MealsScreen api={fakeApi()} today={TODAY} />, 'sr-Latn');

    expect(await screen.findByRole('tab', { name: 'Doručak' })).toBeInTheDocument();
    expect(await screen.findByText('Salata sa tunjevinom i pasuljem')).toBeInTheDocument();
  });

  describe('Dinner suggestion', () => {
    it('DIN-10c: the dinner tab has a Dinner suggestion button that opens the screen for the day shown', async () => {
      const api = await openMeals();

      expect(screen.queryByRole('button', { name: 'Dinner suggestion' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('tab', { name: 'Dinner' }));
      await userEvent.click(screen.getByRole('button', { name: 'Dinner suggestion' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Dinner suggestion' })).toBeInTheDocument();
      expect(api.getDinnerSuggestion).toHaveBeenCalledWith(TODAY);
    });

    it('DIN-10c: See all dinners and Back return to the dinner tab', async () => {
      await openMeals();
      await userEvent.click(screen.getByRole('tab', { name: 'Dinner' }));
      await userEvent.click(screen.getByRole('button', { name: 'Dinner suggestion' }));

      await userEvent.click(await screen.findByRole('button', { name: 'See all dinners' }));

      expect(screen.getByRole('tab', { name: 'Dinner' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.queryByRole('heading', { level: 1, name: 'Dinner suggestion' })).not.toBeInTheDocument();
    });

    it('DIN-9: adding a dinner loads the day again', async () => {
      const api = fakeApi();
      await openMeals(api);
      await userEvent.click(screen.getByRole('tab', { name: 'Dinner' }));
      await userEvent.click(screen.getByRole('button', { name: 'Dinner suggestion' }));

      await userEvent.click(await screen.findByRole('button', { name: 'Add Cauliflower, cheese and egg bake to dinner' }));

      await vi.waitFor(() => expect(api.getMealDay).toHaveBeenCalledTimes(2));
    });

    it('DIN-10c: opened from Today it starts on the Dinner suggestion, and Back goes back to Today', async () => {
      const onDinnerBack = vi.fn();
      await renderWithI18n(<MealsScreen api={fakeApi()} today={TODAY} initialSlot="DINNER" openDinner onDinnerBack={onDinnerBack} />);

      await userEvent.click(await screen.findByRole('button', { name: 'Back' }));

      expect(onDinnerBack).toHaveBeenCalled();
    });
  });
});
