import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useTranslation } from 'react-i18next';
import { AppShell } from './AppShell';
import { createI18n } from '../i18n/i18n';
import type { Language } from '../i18n/language';

function Headline() {
  const { t } = useTranslation();
  return <h1>{t('auth.headline')}</h1>;
}

async function renderShell({ language = 'en', systemPrefersDark = false }: { language?: Language; systemPrefersDark?: boolean } = {}) {
  const i18n = await createI18n(language);
  render(
    <AppShell i18n={i18n} systemPrefersDark={systemPrefersDark}>
      <Headline />
    </AppShell>,
  );
}

describe('AppShell', () => {
  describe('SKL-08: language can be switched and is remembered', () => {
    it('SKL-08: switches all text and the page language to Serbian', async () => {
      await renderShell({ language: 'en' });
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lose fat, keep your strength');

      await userEvent.click(screen.getByRole('button', { name: 'Srpski' }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Skini salo, zadrži snagu');
      expect(document.documentElement.lang).toBe('sr-Latn');
      expect(localStorage.getItem('pft.language')).toBe('sr-Latn');
    });

    it('SKL-08: switches back to English', async () => {
      await renderShell({ language: 'sr-Latn' });

      await userEvent.click(screen.getByRole('button', { name: 'English' }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lose fat, keep your strength');
      expect(document.documentElement.lang).toBe('en');
      expect(localStorage.getItem('pft.language')).toBe('en');
    });
  });

  describe('SKL-09: theme follows the system and can be switched', () => {
    it('SKL-09: starts in the system theme', async () => {
      await renderShell({ systemPrefersDark: true });

      expect(document.documentElement.dataset.theme).toBe('dark');
    });

    it('SKL-09: switching the theme flips it and remembers the choice', async () => {
      await renderShell({ systemPrefersDark: false });

      await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(localStorage.getItem('pft.theme')).toBe('dark');
      expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
    });

    it('SKL-09: a remembered theme wins over the system theme', async () => {
      localStorage.setItem('pft.theme', 'light');

      await renderShell({ systemPrefersDark: true });

      expect(document.documentElement.dataset.theme).toBe('light');
    });
  });

  it('A11Y-4: the first link skips to the content', async () => {
    await renderShell();

    await userEvent.tab();

    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });
});
