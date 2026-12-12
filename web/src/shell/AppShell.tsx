import type { i18n } from 'i18next';
import type { ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useLanguage } from '../i18n/useLanguage';
import { useTheme } from '../theme/useTheme';
import { Header } from './Header';

interface AppShellProps {
  i18n: i18n;
  systemPrefersDark: boolean;
  children: ReactNode;
}

/** The frame of every screen: header with language and theme switches (SKL-08, SKL-09, PRF-05d). */
export function AppShell({ i18n, systemPrefersDark, children }: AppShellProps) {
  const { nextLanguage, switchLanguage } = useLanguage(i18n);
  const { theme, switchTheme } = useTheme(systemPrefersDark);

  return (
    <I18nextProvider i18n={i18n}>
      <SkipLink />
      {/* A11Y-9: a screen marked data-fills-screen (the Workout) gets exactly the window's height and scrolls inside itself. */}
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),16px)] pb-8 sm:pt-8 has-[[data-fills-screen]]:h-dvh has-[[data-fills-screen]]:pb-0">
        <Header
          nextLanguage={nextLanguage}
          onSwitchLanguage={switchLanguage}
          theme={theme}
          onSwitchTheme={switchTheme}
        />
        <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col gap-4 focus:outline-none">
          {children}
        </main>
      </div>
    </I18nextProvider>
  );
}

/** A11Y-4: the first stop for the keyboard jumps past the header. */
function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-pill focus:bg-ink focus:px-4 focus:py-3 focus:font-semibold focus:text-bg"
    >
      {t('nav.skip')}
    </a>
  );
}
