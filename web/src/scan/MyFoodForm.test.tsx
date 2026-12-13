import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { renderWithI18n } from '../test/renderWithI18n';
import { draftFor } from './myFoodForm';
import { MyFoodForm } from './MyFoodForm';
import { myFood } from './scanFixtures';

const SCN_A = { kcal: 250, proteinG: 32, fatG: 12, saturatedFatG: 7.5, carbsG: 3.2, sugarsG: 3.2, saltG: 1.1 };

async function renderForm({ values = SCN_A, save = vi.fn(async () => myFood()), onSaved = vi.fn(), barcode = undefined as string | undefined, source = 'SCAN' as const } = {}) {
  const initial = { ...draftFor(values, 'en', source), barcode };
  await renderWithI18n(<MyFoodForm initial={initial} save={save} onSaved={onSaved} markNotFound />);
  return { save, onSaved };
}

describe('MyFoodForm', () => {
  it('SCN-5, UI-13: opens with the read values; the ones not found are marked, with "Type it in"', async () => {
    await renderForm({ values: { kcal: 250, proteinG: 32 } as typeof SCN_A });

    expect(screen.getByLabelText('Energy')).toHaveValue('250');
    expect(screen.getByLabelText('Protein')).toHaveValue('32');
    expect(screen.getByLabelText('Fat')).toHaveValue('');
    expect(screen.getByLabelText('Fat')).toHaveAttribute('placeholder', 'Type it in');
    expect(screen.getByLabelText('Fat')).toHaveAccessibleDescription('not found');
    expect(screen.getByLabelText('Protein')).not.toHaveAccessibleDescription('not found');
  });

  it('UFD-1: Save to my foods sends the food with its barcode and calls back with the saved one', async () => {
    const saved = myFood();
    const { save, onSaved } = await renderForm({ barcode: '8600043003055', save: vi.fn(async () => saved) });

    expect(screen.getByText('Barcode 8600043003055 is saved with it, so the next scan finds it.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Name'), 'Protein tortilla');
    await userEvent.type(screen.getByLabelText('One serving'), '40');
    await userEvent.selectOptions(screen.getByLabelText('Food group'), 'GRAINS');
    await userEvent.click(screen.getByLabelText('Gluten'));
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(save).toHaveBeenCalledWith({ name: 'Protein tortilla', per100g: SCN_A, servingG: 40, barcode: '8600043003055', group: 'GRAINS', allergens: ['GLUTEN'], source: 'SCAN' });
    expect(onSaved).toHaveBeenCalledWith(saved);
  });

  it('UFD-1, UFD-2: a missing name or value is shown and nothing is saved', async () => {
    const { save } = await renderForm({ values: { kcal: 250 } as typeof SCN_A });

    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(save).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Type a name, up to 80 characters.');
    expect(screen.getByLabelText('Protein')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Check the marked fields.');
  });

  it('UFD-2a, SCN-6: numbers that do not add up save only after ticking The label says so', async () => {
    const { save } = await renderForm({ values: { ...SCN_A, kcal: 400 } });
    await userEvent.type(screen.getByLabelText('Name'), 'Odd bar');

    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText("These numbers don't add up. Check them against the label.")).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('The label says so'));
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ confirmedOdd: true }));
  });

  it('UFD-2a: when the API finds the numbers odd, the tick shows too', async () => {
    const save = vi.fn().mockRejectedValueOnce(new ApiError(400, 'FOOD_ENERGY_MISMATCH')).mockResolvedValueOnce(myFood());
    await renderForm({ save });
    await userEvent.type(screen.getByLabelText('Name'), 'Tortilla');

    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));
    await userEvent.click(await screen.findByLabelText('The label says so'));
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ confirmedOdd: true }));
  });

  it('UFD-5: a barcode already in my foods is explained', async () => {
    await renderForm({ barcode: '8600043003055', save: vi.fn().mockRejectedValue(new ApiError(409, 'BARCODE_TAKEN')) });
    await userEvent.type(screen.getByLabelText('Name'), 'Tortilla');

    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('One of your foods already has this barcode.');
  });

  it('UFD-8: the limit of 500 foods is explained', async () => {
    await renderForm({ save: vi.fn().mockRejectedValue(new ApiError(400, 'MY_FOODS_LIMIT')) });
    await userEvent.type(screen.getByLabelText('Name'), 'Tortilla');

    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You have 500 foods, the most the app keeps. Delete one first.');
  });

  it('BAR-6: a food from Open Food Facts credits it under the form', async () => {
    await renderForm({ source: 'OFF' as 'SCAN' });

    expect(screen.getByText('Product data: Open Food Facts (ODbL)')).toBeInTheDocument();
  });
});
