import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell } from './AppShell';
import type { ApiStatus } from '../api/health';
import { createI18n } from '../i18n/i18n';
import type { Language } from '../i18n/language';

interface ShellOptions {
  language?: Language;
  systemPrefersDark?: boolean;
  apiStatus?: Promise<ApiStatus>;
}

async function renderShell({ language = 'en', systemPrefersDark = false, apiStatus = Promise.resolve('UP') }: ShellOptions = {}) {
  const i18n = await createI18n(language);
  render(<AppShell i18n={i18n} systemPrefersDark={systemPrefersDark} loadApiStatus={() => apiStatus} />);
}

describe('AppShell', () => {
  describe('SKL-08: language can be switched and is remembered', () => {
    it('SKL-08: switches all shell text and the page language to Serbian', async () => {
      await renderShell({ language: 'en' });
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your plan starts here');

      await userEvent.click(screen.getByRole('button', { name: 'Srpski' }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tvoj plan počinje ovde');
      expect(document.documentElement.lang).toBe('sr-Latn');
      expect(localStorage.getItem('pft.language')).toBe('sr-Latn');
    });

    it('SKL-08: switches back to English', async () => {
      await renderShell({ language: 'sr-Latn' });

      await userEvent.click(screen.getByRole('button', { name: 'English' }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your plan starts here');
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

  describe('SKL-10: shell shows whether the API is reachable', () => {
    it('SKL-10: says it is checking while the call is pending', async () => {
      await renderShell({ apiStatus: new Promise(() => {}) });

      expect(screen.getByRole('status')).toHaveTextContent('Checking the server');
    });

    it('SKL-10: says the server is reachable when the API is UP', async () => {
      await renderShell({ apiStatus: Promise.resolve('UP') });

      expect(await screen.findByText('Server is reachable')).toBeInTheDocument();
    });

    it('SKL-10: says the server is not reachable when the API is DOWN', async () => {
      await renderShell({ apiStatus: Promise.resolve('DOWN') });

      expect(await screen.findByText('Server is not reachable')).toBeInTheDocument();
    });
  });
});
