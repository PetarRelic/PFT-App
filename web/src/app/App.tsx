import { Suspense, useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { ApiStatus } from '../api/health';
import type { PftApi } from '../api/apiClient';
import type { Account } from '../api/types';
import { useApiStatus } from '../api/useApiStatus';
import { forgetAiConsent } from '../aiFood/aiConsent';
import { AuthScreen } from '../auth/AuthScreen';
import { offlineApi, rememberingApi } from '../offline/offlineApi';
import { memoryTodayCache, type TodayCache, type TodaySnapshot } from '../offline/todayCache';
import { ApiStatusBadge } from '../shell/ApiStatusBadge';
import { ShowHeader } from '../shell/ShowHeader';
import { GUIDE_PATH } from '../stepsync/stepSyncText';
import type { LocalWorkoutStore } from '../workout/localWorkouts';
import { Home } from './Home';
import { SOURCES_PATH } from '../sources/sourcesPath';
import { PrivacyPage, Questionnaire, SourcesPage, StepSyncGuide } from './lazyScreens';

type View =
  | { kind: 'starting' }
  | { kind: 'signedOut'; notice?: string }
  | { kind: 'signedIn'; account: Account }
  | { kind: 'offline'; snapshot: TodaySnapshot };
interface AppProps {
  api: PftApi;
  loadApiStatus: () => Promise<ApiStatus>;
  /** Where workouts are kept on the phone (WRK-2). */
  workoutStore: LocalWorkoutStore;
  /** Where the last Today data is kept to open offline (PWA-5, PWA-6). */
  todayCache?: TodayCache;
  isOnline?: () => boolean;
  /** The address path; /privacy, /sources and the step sync guide open without a session (PRIV-02b, SRC-1, SYNC-13). */
  path?: string;
}

/** Pages anyone can open without a session. */
const PUBLIC_PAGES: Record<string, ComponentType> = {
  '/privacy': PrivacyPage,
  [SOURCES_PATH]: SourcesPage,
  [GUIDE_PATH]: StepSyncGuide,
};

/** The privacy notice (PRIV-02b), the sources page (SRC-1) and the step sync guide (SYNC-13), otherwise the app for the current session. */
export function App({ path = window.location.pathname, ...props }: AppProps) {
  const { t } = useTranslation();
  const PublicPage = PUBLIC_PAGES[path];
  if (PublicPage) {
    return (
      <Suspense fallback={<p className="text-muted">{t('common.loading')}</p>}>
        <ShowHeader />
        <PublicPage />
      </Suspense>
    );
  }
  return <SessionApp {...props} />;
}

/**
 * Chooses the screen from the session: sign-up or login when signed out (ACC-01, ACC-02), the questionnaire
 * until it is complete and valid (PRF-00a, PRF-06d), then Today, Plan and Profile. Offline with a copy of Today on
 * this phone, Today opens from the copy until the connection comes back (PWA-5, PWA-7).
 */
function SessionApp({ api, loadApiStatus, workoutStore, todayCache: givenCache, isOnline = () => navigator.onLine }: Omit<AppProps, 'path'>) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>({ kind: 'starting' });
  const [fallbackCache] = useState(memoryTodayCache);
  const todayCache = givenCache ?? fallbackCache;

  const loadAccount = useCallback(async () => {
    try {
      setView({ kind: 'signedIn', account: await api.getAccount() });
    } catch {
      setView({ kind: 'signedOut' });
    }
  }, [api]);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    void api.restoreSession().then(async (restored) => {
      if (restored) {
        await loadAccount();
        return;
      }
      const snapshot = isOnline() ? undefined : await todayCache.load().catch(() => undefined);
      setView(snapshot ? { kind: 'offline', snapshot } : { kind: 'signedOut' });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isOnline is read once per attempt
  }, [api, loadAccount, todayCache, attempt]);

  useEffect(() => {
    if (view.kind !== 'offline') return undefined;
    const retry = () => setAttempt((current) => current + 1);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [view.kind]);

  const forget = useCallback(() => void todayCache.clear().catch(() => undefined), [todayCache]);

  const logOut = useCallback(async () => {
    await api.logOut().catch(() => undefined);
    forget();
    setView({ kind: 'signedOut' });
  }, [api, forget]);

  const signedInEmail = view.kind === 'signedIn' ? view.account.email : undefined;
  const signedInDisclaimer = view.kind === 'signedIn' ? view.account.currentDisclaimerVersion : 0;
  const homeApi = useMemo(
    () => (signedInEmail ? rememberingApi(api, todayCache, { email: signedInEmail, disclaimerVersion: signedInDisclaimer }) : api),
    [api, todayCache, signedInEmail, signedInDisclaimer],
  );

  if (view.kind === 'starting') {
    return <p className="text-muted">{t('common.loading')}</p>;
  }
  if (view.kind === 'signedOut') {
    return (
      <>
        <ShowHeader />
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

  if (view.kind === 'offline') {
    const { snapshot } = view;
    return (
      <Home
        api={offlineApi(api, snapshot)}
        email={snapshot.owner}
        disclaimerVersion={snapshot.disclaimerVersion}
        workoutStore={workoutStore}
        offline={{ savedAt: snapshot.savedAt, date: snapshot.date }}
        onLogOut={() => void logOut()}
        onDeleted={() => setView({ kind: 'signedOut' })}
      />
    );
  }

  const { account } = view;
  if (!account.onboarding.complete || account.onboarding.nextStep !== 'SUMMARY') {
    return (
      <Suspense fallback={<p className="text-muted">{t('common.loading')}</p>}>
        <ShowHeader />
        <Questionnaire
          api={api}
          disclaimerVersion={account.currentDisclaimerVersion}
          onComplete={() => void loadAccount()}
          onLogOut={() => void logOut()}
        />
      </Suspense>
    );
  }

  return (
    <Home
      api={homeApi}
      email={account.email}
      disclaimerVersion={account.currentDisclaimerVersion}
      canDescribeMeals={account.entitlements?.includes('AI_FOOD_LOG')}
      workoutStore={workoutStore}
      onLogOut={() => void logOut()}
      onDeleted={() => {
        forget();
        forgetAiConsent(account.email);
        setView({ kind: 'signedOut', notice: t('profile.deleted') });
      }}
    />
  );
}

function ApiStatusBadgeLoader({ loadApiStatus }: { loadApiStatus: () => Promise<ApiStatus> }) {
  return <ApiStatusBadge status={useApiStatus(loadApiStatus)} />;
}
