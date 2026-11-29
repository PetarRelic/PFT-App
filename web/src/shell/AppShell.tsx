import type { i18n } from 'i18next';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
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
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 pt-5 pb-8 sm:pt-10">
        <Header
          nextLanguage={nextLanguage}
          onSwitchLanguage={switchLanguage}
          theme={theme}
          onSwitchTheme={switchTheme}
        />
        <main className="flex flex-col gap-4">{children}</main>
      </div>
    </I18nextProvider>
  );
}
