import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { MyFoodsPanel } from './MyFoodsPanel';
import { myFood } from './scanFixtures';
import type { ScanTools } from './scanTools';

const TORTILLA = myFood();
const AJVAR = myFood({ id: 'f2', foodId: 'my:f2', name: 'Ajvar', per100g: { kcal: 120, proteinG: 1.5, fatG: 9, carbsG: 8 }, servingG: undefined, barcode: undefined, source: 'OFF' });

const noCamera: ScanTools = {
  openCamera: vi.fn(async () => {
    throw new Error('no camera');
  }),
  barcodeReader: vi.fn(),
  readLabel: vi.fn(),
  photoUrl: vi.fn(() => 'blob:photo'),
  forgetPhoto: vi.fn(),
};

async function openPanel(api = fakeApi({ listMyFoods: vi.fn(async () => [AJVAR, TORTILLA]) })) {
  const onCover = vi.fn();
  await renderWithI18n(<MyFoodsPanel api={api} onCover={onCover} scanTools={noCamera} />);
  return { api, onCover };
}

describe('MyFoodsPanel', () => {
  it('UFD-7, UI-15: lists my foods with kcal per 100 g and the serving', async () => {
    await openPanel();

    const list = await screen.findByRole('list', { name: 'My foods' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((row) => row.querySelector('span')?.textContent)).toEqual(['Ajvar', 'Protein tortilla']);
    expect(within(rows[1] as HTMLElement).getByText('250 kcal / 100 g · serving 40 g')).toBeInTheDocument();
  });

  it('AIL-11: a food the AI estimated is tagged', async () => {
    await openPanel(fakeApi({ listMyFoods: vi.fn(async () => [AJVAR, myFood({ source: 'AI_ESTIMATE' })]) }));

    expect(await screen.findAllByText('AI estimate')).toHaveLength(1);
  });

  it('UFD-7: with no foods yet it says where they come from', async () => {
    await openPanel(fakeApi());

    expect(await screen.findByText('Foods you scan or add show up here.')).toBeInTheDocument();
  });

  it('UFD-7, UI-15: Add by hand opens the same form, saves the food as manual and goes back to the list', async () => {
    const { api } = await openPanel(fakeApi());

    await userEvent.click(await screen.findByRole('button', { name: 'Add by hand' }));
    expect(screen.getByLabelText('Fat')).not.toHaveAccessibleDescription('not found');
    await userEvent.type(screen.getByLabelText('Name'), 'Kuvana jaja');
    for (const [field, value] of [['Energy', '143'], ['Protein', '12.6'], ['Fat', '9.5'], ['Carbohydrate', '0.7']] as const) {
      await userEvent.type(screen.getByLabelText(field), value);
    }
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(api.addMyFood).toHaveBeenCalledWith(expect.objectContaining({ name: 'Kuvana jaja', source: 'MANUAL', per100g: { kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7 } }));
    expect(await screen.findByRole('button', { name: 'Add by hand' })).toBeInTheDocument();
    expect(api.listMyFoods).toHaveBeenCalledTimes(2);
  });

  it('UFD-4: editing a food saves the changes to it', async () => {
    const { api } = await openPanel();

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Protein tortilla' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Edit food' })).toBeInTheDocument();
    const name = screen.getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Tortilla');
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));

    expect(api.changeMyFood).toHaveBeenCalledWith('f1', expect.objectContaining({ name: 'Tortilla', barcode: '8600043003055', source: 'SCAN' }));
  });

  it('UFD-4a: a delete asks first, then removes the food', async () => {
    const { api } = await openPanel();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ajvar' }));
    expect(screen.getByText('Delete Ajvar? Days you logged keep it.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(api.deleteMyFood).toHaveBeenCalledWith('f2');
  });

  it('UFD-4a: a food one of my meals uses is not deleted, and the meal is named', async () => {
    await openPanel(fakeApi({ listMyFoods: vi.fn(async () => [TORTILLA]), deleteMyFood: vi.fn().mockRejectedValue(new ApiError(409, 'MY_FOOD_IN_USE', [], 'Breakfast wrap')) }));

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Protein tortilla' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Used in Breakfast wrap. Remove it from that meal first.');
  });

  it('UI-14: Scan opens the Scan a food screen, and its back button returns to the list', async () => {
    const { onCover } = await openPanel();

    await userEvent.click(await screen.findByRole('button', { name: 'Scan' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Scan a food' })).toBeInTheDocument();
    expect(onCover).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('list', { name: 'My foods' })).toBeInTheDocument();
    expect(onCover).toHaveBeenLastCalledWith(false);
  });

  it('UFD-5: a scanned barcode I already have opens that food to edit', async () => {
    await openPanel(fakeApi({ listMyFoods: vi.fn(async () => [TORTILLA]), lookUpBarcode: vi.fn(async () => ({ result: 'MINE' as const, code: '8600043003055', myFood: TORTILLA })) }));

    await userEvent.click(await screen.findByRole('button', { name: 'Scan' }));
    await userEvent.type(screen.getByLabelText('Type the barcode'), '8600043003055');
    await userEvent.click(screen.getByRole('button', { name: 'Find' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Edit food' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Protein tortilla');
  });
});
