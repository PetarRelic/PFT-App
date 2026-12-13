import { screen } from '@testing-library/react';
import { renderWithI18n } from '../test/renderWithI18n';
import { SourcesPage } from './SourcesPage';

describe('SourcesPage', () => {
  it('SRC-2: credits the food data with its licences and links', async () => {
    await renderWithI18n(<SourcesPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Sources and licences' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'USDA FoodData Central' })).toHaveAttribute('href', 'https://fdc.nal.usda.gov/');
    expect(screen.getByRole('link', { name: 'Open Food Facts' })).toHaveAttribute('href', 'https://world.openfoodfacts.org/');
    expect(screen.getByText(/Open Database License \(ODbL\)/)).toBeInTheDocument();
  });

  it('SRC-2: credits the software that reads labels and barcodes on the phone', async () => {
    await renderWithI18n(<SourcesPage />);

    for (const name of ['Tesseract.js', 'barcode-detector', 'zxing-wasm']) {
      expect(screen.getByRole('link', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
    }
    expect(screen.getAllByText(/Apache 2\.0/).length).toBeGreaterThan(0);
  });

  it('SRC-1, UI-2: has a way back and is in Serbian too', async () => {
    await renderWithI18n(<SourcesPage />, 'sr-Latn');

    expect(screen.getByRole('heading', { level: 1, name: 'Izvori i licence' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nazad u aplikaciju' })).toHaveAttribute('href', '/');
  });
});
