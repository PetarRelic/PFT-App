import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { DEFAULT_CROP } from './crop';
import { myFood } from './scanFixtures';
import { ScanScreen, type ScanTools } from './ScanScreen';

const CODE = '8600043003055';
const SCN_A_TEXT = 'Energetska vrednost 1046 kJ / 250 kcal\nMasti 12 g\nProteini 32 g';
const SCN_A = { kcal: 250, proteinG: 32, fatG: 12, saturatedFatG: 7.5, carbsG: 3.2, sugarsG: 3.2, saltG: 1.1 };
const PHOTO = new File(['label'], 'label.jpg', { type: 'image/jpeg' });

function tools(overrides: Partial<ScanTools> = {}): ScanTools {
  return {
    openCamera: vi.fn(async () => {
      throw new DOMException('denied', 'NotAllowedError');
    }),
    barcodeReader: vi.fn(async () => ({ read: vi.fn(async () => undefined) })),
    readLabel: vi.fn(async (_photo: Blob, _box, onReading: () => void) => {
      onReading();
      return SCN_A_TEXT;
    }),
    photoUrl: vi.fn(() => 'blob:photo'),
    forgetPhoto: vi.fn(),
    ...overrides,
  };
}

async function renderScan({ api = fakeApi(), scanTools = tools(), onFound = vi.fn(), isOnline = (): boolean => true, readTimeoutMs = 20_000 } = {}) {
  await renderWithI18n(<ScanScreen api={api} tools={scanTools} onFound={onFound} onBack={vi.fn()} isOnline={isOnline} readTimeoutMs={readTimeoutMs} />);
  return { api, scanTools, onFound };
}

async function typeBarcode(code = CODE) {
  await userEvent.type(screen.getByLabelText('Type the barcode'), code);
  await userEvent.click(screen.getByRole('button', { name: 'Find' }));
}

async function readPhoto() {
  await userEvent.upload(screen.getByLabelText('Pick from gallery'), PHOTO);
  await userEvent.click(screen.getByRole('button', { name: 'Read the table' }));
}

describe('ScanScreen', () => {
  it('UI-13, BAR-1: opens on the Barcode step; without camera access it says to type the barcode or use a photo', async () => {
    await renderScan();

    expect(screen.getByRole('heading', { level: 1, name: 'Scan a food' })).toBeInTheDocument();
    expect(screen.getByText('Barcode', { selector: '[aria-current="step"]' })).toBeInTheDocument();
    expect(await screen.findByText('No camera access. Type the barcode or use a photo.')).toBeInTheDocument();
  });

  it('BAR-1, BAR-2, UFD-5: a barcode the camera reads that is already mine opens that food', async () => {
    const mine = myFood();
    const api = fakeApi({ lookUpBarcode: vi.fn(async () => ({ result: 'MINE' as const, code: CODE, myFood: mine })) });
    const stream = { getTracks: () => [{ stop: vi.fn() }] } as unknown as MediaStream;
    const { onFound } = await renderScan({
      api,
      scanTools: tools({ openCamera: vi.fn(async () => stream), barcodeReader: vi.fn(async () => ({ read: vi.fn(async () => CODE) })) }),
    });

    await waitFor(() => expect(onFound).toHaveBeenCalledWith(mine, 'mine'));
    expect(api.lookUpBarcode).toHaveBeenCalledWith(CODE);
  });

  it('BAR-3, BAR-6: a product Open Food Facts knows opens the Check step filled in, and saves with its barcode', async () => {
    const product = { name: 'Ajvar (Podravka)', per100g: { kcal: 120, proteinG: 1.5, fatG: 9, carbsG: 8 }, allergens: [] };
    const saved = myFood({ name: 'Ajvar (Podravka)' });
    const api = fakeApi({ lookUpBarcode: vi.fn(async () => ({ result: 'OFF' as const, code: CODE, product, missing: [] })), addMyFood: vi.fn(async () => saved) });
    const { onFound } = await renderScan({ api });

    await typeBarcode();

    expect(await screen.findByText('Check', { selector: '[aria-current="step"]' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Ajvar (Podravka)');
    expect(screen.getByText('Product data: Open Food Facts (ODbL)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));
    expect(api.addMyFood).toHaveBeenCalledWith(expect.objectContaining({ barcode: CODE, source: 'OFF', per100g: product.per100g }));
    expect(onFound).toHaveBeenCalledWith(saved, 'saved');
  });

  it('BAR-3, SCN-5: a product with gaps offers the label photo, whose values fill only the gaps', async () => {
    const product = { name: 'Tortilla', per100g: { kcal: 240, fatG: 11 }, allergens: [] };
    const api = fakeApi({
      lookUpBarcode: vi.fn(async () => ({ result: 'OFF' as const, code: CODE, product, missing: ['proteinG' as const, 'carbsG' as const] })),
      parseLabel: vi.fn(async () => SCN_A),
    });
    await renderScan({ api });

    await typeBarcode();
    expect(await screen.findByText(/without some values/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Photo the nutrition table' }));
    await readPhoto();

    expect(await screen.findByLabelText('Energy')).toHaveValue('240');
    expect(screen.getByLabelText('Fat')).toHaveValue('11');
    expect(screen.getByLabelText('Protein')).toHaveValue('32');
  });

  it('BAR-2, SCN-1 to SCN-3: a barcode nobody knows goes to the label photo, which is read on the phone and only its text sent', async () => {
    const api = fakeApi({ parseLabel: vi.fn(async () => SCN_A) });
    const { scanTools } = await renderScan({ api });

    await typeBarcode();
    expect(await screen.findByText(`${CODE} is not in Open Food Facts yet. Take a photo of the nutrition table instead.`)).toBeInTheDocument();
    expect(screen.getByText('Label photo', { selector: '[aria-current="step"]' })).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText('Pick from gallery'), PHOTO);
    expect(screen.getByText('Drag the corners so the box holds only the table.')).toBeInTheDocument();
    expect(screen.getByText('Read on your phone. The photo is not uploaded.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Read the table' }));

    expect(scanTools.readLabel).toHaveBeenCalledWith(PHOTO, DEFAULT_CROP, expect.any(Function));
    expect(api.parseLabel).toHaveBeenCalledWith(SCN_A_TEXT);
    expect(await screen.findByLabelText('Energy')).toHaveValue('250');
    await userEvent.type(screen.getByLabelText('Name'), 'Protein tortilla');
    await userEvent.click(screen.getByRole('button', { name: 'Save to my foods' }));
    expect(api.addMyFood).toHaveBeenCalledWith(expect.objectContaining({ barcode: CODE, source: 'SCAN', per100g: SCN_A }));
  });

  it('SCN-7: a label with none of the main values offers to type them, with the photo above the form', async () => {
    const api = fakeApi({ parseLabel: vi.fn(async () => ({ saltG: 1 })) });
    await renderScan({ api });

    await userEvent.click(screen.getByRole('button', { name: 'Skip to label photo' }));
    await readPhoto();
    expect(await screen.findByText("Couldn't read this label.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Type the values' }));

    expect(screen.getByRole('img', { name: 'Your photo of the label' })).toHaveAttribute('src', 'blob:photo');
    expect(screen.getByLabelText('Energy')).toHaveValue('');
  });

  it('SCN-7: a read that takes too long fails, and another photo can be tried', async () => {
    await renderScan({ scanTools: tools({ readLabel: vi.fn(() => new Promise<string>(() => undefined)) }), readTimeoutMs: 10 });

    await userEvent.click(screen.getByRole('button', { name: 'Skip to label photo' }));
    await readPhoto();
    expect(await screen.findByText("Couldn't read this label.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try another photo' }));

    expect(screen.getByLabelText('Pick from gallery')).toBeInTheDocument();
  });

  it('BAR-4: a busy lookup says to try again in a minute or photo the label', async () => {
    await renderScan({ api: fakeApi({ lookUpBarcode: vi.fn().mockRejectedValue(new ApiError(503, 'PRODUCT_LOOKUP_UNAVAILABLE')) }) });

    await typeBarcode();

    expect(await screen.findByText('Product lookup is busy. Try again in a minute, or photo the label.')).toBeInTheDocument();
  });

  it('UFD-1a: a wrong barcode is explained', async () => {
    await renderScan({ api: fakeApi({ lookUpBarcode: vi.fn().mockRejectedValue(new ApiError(400, 'INVALID_INPUT')) }) });

    await typeBarcode('1234');

    expect(await screen.findByText('That is not a valid barcode. Check the digits.')).toBeInTheDocument();
  });

  it('SCN-8: offline, scanning says it needs a connection', async () => {
    await renderScan({ isOnline: () => false });

    expect(screen.getByText('Scanning needs a connection.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Type the barcode')).not.toBeInTheDocument();
  });
});
