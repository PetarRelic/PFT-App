import type { i18n } from 'i18next';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { otherLanguage } from '../i18n/language';
import { chooseLanguage, useLanguage } from '../i18n/useLanguage';
import { AppearanceContext } from '../theme/AppearanceContext';
import { oppositeTheme, type SystemDark } from '../theme/theme';
import { useTheme } from '../theme/useTheme';
import { Header } from './Header';
import { HeaderContext } from './ShowHeader';

interface AppShellProps {
  i18n: i18n;
  /** The phone's dark mode, followed while the appearance is Same as phone (ORG-5d). */
  systemDark: SystemDark;
  children: ReactNode;
}

/** The frame of every screen, with the header on the screens that ask for it (ORG-5f). It applies the language and the theme (SKL-08, SKL-09). */
export function AppShell({ i18n, systemDark, children }: AppShellProps) {
  const nextLanguage = otherLanguage(useLanguage(i18n));
  const { theme, appearance, chooseAppearance } = useTheme(systemDark);
  const [headerShown, setHeaderShown] = useState(false);

  return (
    <I18nextProvider i18n={i18n}>
      <SkipLink />
      {/* A11Y-9: a screen marked data-fills-screen (the Workout) gets exactly the window's height and scrolls inside itself. */}
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),16px)] pb-8 sm:pt-8 has-[[data-fills-screen]]:h-dvh has-[[data-fills-screen]]:pb-0">
        {headerShown && (
          <Header
            nextLanguage={nextLanguage}
            onSwitchLanguage={() => void chooseLanguage(i18n, nextLanguage)}
            theme={theme}
            onSwitchTheme={() => chooseAppearance(oppositeTheme(theme))}
          />
        )}
        <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col gap-4 focus:outline-none">
          <HeaderContext value={setHeaderShown}>
            <AppearanceContext value={{ appearance, chooseAppearance }}>{children}</AppearanceContext>
          </HeaderContext>
        </main>
      </div>
    </I18nextProvider>
  );
}

/** Moves the focus itself: a jump to #main would add a step for Back (ORG-6a). */
function focusMain(event: MouseEvent) {
  event.preventDefault();
  document.getElementById('main')?.focus();
}

/** A11Y-4: the first stop for the keyboard jumps past the header. */
function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      onClick={focusMain}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-pill focus:bg-ink focus:px-4 focus:py-3 focus:font-semibold focus:text-bg"
    >
      {t('nav.skip')}
    </a>
  );
}
