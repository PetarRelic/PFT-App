import { screen } from '@testing-library/react';
import { Header } from './Header';
import { renderWithI18n } from '../test/renderWithI18n';

function renderHeader() {
  return renderWithI18n(<Header nextLanguage="sr-Latn" onSwitchLanguage={() => {}} theme="dark" onSwitchTheme={() => {}} />);
}

describe('Header logo', () => {
  it('BRAND-3: shows the logo mark followed by the app name', async () => {
    const { container } = await renderHeader();

    const brand = screen.getByText('PFT').closest('[data-brand]');
    expect(brand).not.toBeNull();
    expect(brand?.querySelector('svg')).toBe(brand?.firstElementChild);
    expect(container.querySelector('header')?.firstElementChild).toBe(brand);
  });

  it('BRAND-4: hides the mark from screen readers so the name is read once', async () => {
    await renderHeader();

    const mark = screen.getByText('PFT').closest('[data-brand]')?.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByText('PFT')).toHaveLength(1);
  });
});
