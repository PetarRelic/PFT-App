import type { i18n } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import type { ApiStatus } from '../api/health';
import { useApiStatus } from '../api/useApiStatus';
import { useLanguage } from '../i18n/useLanguage';
import { useTheme } from '../theme/useTheme';
import { ApiStatusBadge } from './ApiStatusBadge';
import { Header } from './Header';
import { Welcome } from './Welcome';

interface AppShellProps {
  i18n: i18n;
  systemPrefersDark: boolean;
  loadApiStatus: () => Promise<ApiStatus>;
}

export function AppShell({ i18n, systemPrefersDark, loadApiStatus }: AppShellProps) {
  const { nextLanguage, switchLanguage } = useLanguage(i18n);
  const { theme, switchTheme } = useTheme(systemPrefersDark);
  const apiStatus = useApiStatus(loadApiStatus);

  return (
    <I18nextProvider i18n={i18n}>
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 pt-5 pb-8 sm:pt-10">
        <Header
          nextLanguage={nextLanguage}
          onSwitchLanguage={switchLanguage}
          theme={theme}
          onSwitchTheme={switchTheme}
        />
        <main className="flex flex-col gap-4">
          <Welcome />
          <ApiStatusBadge status={apiStatus} />
        </main>
      </div>
    </I18nextProvider>
  );
}
