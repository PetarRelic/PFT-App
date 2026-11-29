import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ApiStatus } from '../api/health';
import type { PftApi } from '../api/apiClient';
import type { Account } from '../api/types';
import { useApiStatus } from '../api/useApiStatus';
import { AuthScreen } from '../auth/AuthScreen';
import { Questionnaire } from '../onboarding/Questionnaire';
import { ProfileScreen } from '../profile/ProfileScreen';
import { ApiStatusBadge } from '../shell/ApiStatusBadge';
import { TodayScreen } from '../today/TodayScreen';

type View = { kind: 'starting' } | { kind: 'signedOut'; notice?: string } | { kind: 'signedIn'; account: Account };
type Tab = 'today' | 'profile';

interface AppProps {
  api: PftApi;
  loadApiStatus: () => Promise<ApiStatus>;
}

/**
 * Chooses the screen from the session: sign-up or login when signed out (ACC-01, ACC-02), the questionnaire
 * until it is complete and valid (PRF-00a, PRF-06d), then Today and Profile.
 */
export function App({ api, loadApiStatus }: AppProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>({ kind: 'starting' });
  const [tab, setTab] = useState<Tab>('today');

  const loadAccount = useCallback(async () => {
    try {
      setView({ kind: 'signedIn', account: await api.getAccount() });
    } catch {
      setView({ kind: 'signedOut' });
    }
  }, [api]);

  useEffect(() => {
    void api.restoreSession().then((restored) => (restored ? loadAccount() : setView({ kind: 'signedOut' })));
  }, [api, loadAccount]);

  const logOut = useCallback(async () => {
    await api.logOut().catch(() => undefined);
    setTab('today');
    setView({ kind: 'signedOut' });
  }, [api]);

  if (view.kind === 'starting') {
    return <p className="text-muted">{t('common.loading')}</p>;
  }
  if (view.kind === 'signedOut') {
    return (
      <>
        {view.notice && (
          <p role="status" className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">
            {view.notice}
          </p>
        )}
        <AuthScreen
          signUp={async (email, password) => {
            await api.signUp(email, password);
            await loadAccount();
          }}
          logIn={async (email, password) => {
            await api.logIn(email, password);
            await loadAccount();
          }}
        />
        <ApiStatusBadgeLoader loadApiStatus={loadApiStatus} />
      </>
    );
  }

  const { account } = view;
  if (!account.onboarding.complete || account.onboarding.nextStep !== 'SUMMARY') {
    return (
      <Questionnaire
        api={api}
        disclaimerVersion={account.currentDisclaimerVersion}
        onComplete={() => void loadAccount()}
        onLogOut={() => void logOut()}
      />
    );
  }

  return (
    <>
      <nav aria-label={t('app.name')} className="grid grid-cols-2 gap-1 rounded-pill bg-surface-2 p-1">
        {(['today', 'profile'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-current={tab === item ? 'page' : undefined}
            onClick={() => setTab(item)}
            className="min-h-11 rounded-pill text-sm font-semibold aria-[current=page]:bg-surface aria-[current=page]:shadow-sm"
          >
            {t(`nav.${item}`)}
          </button>
        ))}
      </nav>
      {tab === 'today' ? (
        <TodayScreen loadTargets={api.getTargets} />
      ) : (
        <ProfileScreen
          api={api}
          email={account.email}
          disclaimerVersion={account.currentDisclaimerVersion}
          onLogOut={() => void logOut()}
          onDeleted={() => {
            setTab('today');
            setView({ kind: 'signedOut', notice: t('profile.deleted') });
          }}
        />
      )}
    </>
  );
}

function ApiStatusBadgeLoader({ loadApiStatus }: { loadApiStatus: () => Promise<ApiStatus> }) {
  return <ApiStatusBadge status={useApiStatus(loadApiStatus)} />;
}
