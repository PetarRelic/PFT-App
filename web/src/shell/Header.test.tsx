import { screen } from '@testing-library/react';
import { Header } from './Header';
import { renderWithI18n } from '../test/renderWithI18n';

function renderHeader() {
  return renderWithI18n(<Header nextLanguage="sr-Latn" onSwitchLanguage={() => {}} theme="dark" onSwitchTheme={() => {}} />);
}

const APP_NAME = 'Personal Fitness Trainer';

describe('Header logo', () => {
  it('BRAND-3, BRAND-3a: shows the logo mark followed by the full app name', async () => {
    const { container } = await renderHeader();

    const brand = screen.getByText(APP_NAME).closest('[data-brand]');
    expect(brand).not.toBeNull();
    expect(brand?.querySelector('svg')).toBe(brand?.firstElementChild);
    expect(container.querySelector('header')?.firstElementChild).toBe(brand);
  });

  it('BRAND-4: hides the mark from screen readers so the name is read once', async () => {
    await renderHeader();

    const mark = screen.getByText(APP_NAME).closest('[data-brand]')?.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByText(APP_NAME)).toHaveLength(1);
  });
});
