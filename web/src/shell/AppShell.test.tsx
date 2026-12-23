import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useTranslation } from 'react-i18next';
import { AppShell } from './AppShell';
import { ShowHeader } from './ShowHeader';
import { createI18n } from '../i18n/i18n';
import type { Language } from '../i18n/language';
import { AppearanceSetting } from '../profile/AppearanceSetting';
import { LanguageSetting } from '../profile/LanguageSetting';
import { fakeSystemDark } from '../test/fakeSystemDark';

function Headline() {
  const { t } = useTranslation();
  return <h1>{t('auth.headline')}</h1>;
}

interface ShellOptions {
  language?: Language;
  systemDark?: ReturnType<typeof fakeSystemDark>;
  signedIn?: boolean;
}

/** Signed out, the header shows; signed in, the same choices are in Profile (ORG-5f). */
async function renderShell({ language = 'en', systemDark = fakeSystemDark(), signedIn = false }: ShellOptions = {}) {
  const i18n = await createI18n(language);
  render(
    <AppShell i18n={i18n} systemDark={systemDark}>
      {signedIn ? (
        <>
          <LanguageSetting />
          <AppearanceSetting />
        </>
      ) : (
        <ShowHeader />
      )}
      <Headline />
    </AppShell>,
  );
}

const theme = () => document.documentElement.dataset.theme;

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

    it('ORG-5c, SKL-08: Profile chooses the language too, for all text and the page', async () => {
      await renderShell({ signedIn: true });
      expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();

      await userEvent.click(screen.getByRole('radio', { name: 'Srpski' }));

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Skini salo, zadrži snagu');
      expect(document.documentElement.lang).toBe('sr-Latn');
      expect(localStorage.getItem('pft.language')).toBe('sr-Latn');
    });
  });

  describe('SKL-09: theme follows the system and can be switched', () => {
    it('SKL-09: starts in the system theme', async () => {
      await renderShell({ systemDark: fakeSystemDark(true) });

      expect(theme()).toBe('dark');
    });

    it('SKL-09: switching the theme flips it and remembers the choice', async () => {
      await renderShell();

      await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

      expect(theme()).toBe('dark');
      expect(localStorage.getItem('pft.theme')).toBe('dark');
      expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
    });

    it("ORG-5d: follows the phone's theme at once, and keeps a choice made before", async () => {
      const systemDark = fakeSystemDark();
      await renderShell({ systemDark, signedIn: true });
      expect(screen.getByRole('radio', { name: 'Same as phone' })).toBeChecked();
      expect(theme()).toBe('light');

      act(() => systemDark.turn(true));
      expect(theme()).toBe('dark');

      await userEvent.click(screen.getByRole('radio', { name: 'Light' }));
      expect(theme()).toBe('light');
      act(() => systemDark.turn(false));
      act(() => systemDark.turn(true));
      expect(theme()).toBe('light');
      expect(localStorage.getItem('pft.theme')).toBe('light');

      await userEvent.click(screen.getByRole('radio', { name: 'Same as phone' }));
      expect(theme()).toBe('dark');
      expect(localStorage.getItem('pft.theme')).toBe('system');
    });

    it('SKL-09, ORG-5d: a remembered theme wins over the system theme', async () => {
      localStorage.setItem('pft.theme', 'light');

      await renderShell({ systemDark: fakeSystemDark(true) });

      expect(theme()).toBe('light');
    });
  });

  it('ORG-5f: a screen that does not ask for the header has none', async () => {
    await renderShell({ signedIn: true });

    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByText('Personal Fitness Trainer')).not.toBeInTheDocument();
  });

  it('A11Y-4: the first link skips to the content, without a step in the history (ORG-6a)', async () => {
    await renderShell();

    await userEvent.tab();

    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('');
  });
});
