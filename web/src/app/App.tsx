import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ApiStatus } from '../api/health';
import type { PftApi } from '../api/apiClient';
import type { Account } from '../api/types';
import { useApiStatus } from '../api/useApiStatus';
import { AuthScreen } from '../auth/AuthScreen';
import { Questionnaire } from '../onboarding/Questionnaire';
import { ApiStatusBadge } from '../shell/ApiStatusBadge';
import type { LocalWorkoutStore } from '../workout/localWorkouts';
import { Home } from './Home';

type View = { kind: 'starting' } | { kind: 'signedOut'; notice?: string } | { kind: 'signedIn'; account: Account };
interface AppProps {
  api: PftApi;
  loadApiStatus: () => Promise<ApiStatus>;
  /** Where workouts are kept on the phone (WRK-2). */
  workoutStore: LocalWorkoutStore;
}

/**
 * Chooses the screen from the session: sign-up or login when signed out (ACC-01, ACC-02), the questionnaire
 * until it is complete and valid (PRF-00a, PRF-06d), then Today, Plan and Profile.
 */
export function App({ api, loadApiStatus, workoutStore }: AppProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>({ kind: 'starting' });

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
    <Home
      api={api}
      email={account.email}
      disclaimerVersion={account.currentDisclaimerVersion}
      workoutStore={workoutStore}
      onLogOut={() => void logOut()}
      onDeleted={() => setView({ kind: 'signedOut', notice: t('profile.deleted') })}
    />
  );
}

function ApiStatusBadgeLoader({ loadApiStatus }: { loadApiStatus: () => Promise<ApiStatus> }) {
  return <ApiStatusBadge status={useApiStatus(loadApiStatus)} />;
}
