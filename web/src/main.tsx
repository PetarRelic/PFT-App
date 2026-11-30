import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApiClient } from './api/apiClient';
import { fetchApiStatus } from './api/health';
import { App } from './app/App';
import { detectLanguage } from './i18n/detectLanguage';
import { createI18n } from './i18n/i18n';
import { isLanguage } from './i18n/language';
import { indexedDbTodayCache } from './offline/todayCache';
import { preferences } from './preferences/preferences';
import { watchInstall } from './pwa/install';
import { PwaProvider } from './pwa/PwaContext';
import { NO_UPDATES, watchForUpdates } from './pwa/updates';
import { UpdateBar } from './pwa/PwaControls';
import { AppShell } from './shell/AppShell';
import { indexedDbStore } from './workout/localWorkouts';
import './styles/theme.css';

function startingLanguage() {
  const saved = preferences.savedLanguage();
  return isLanguage(saved) ? saved : detectLanguage(navigator.languages);
}

/** AUT-6: the API is called on the web app's own address; Render forwards /api to the API service. */
const api = createApiClient();
const loadApiStatus = () => fetchApiStatus('');
const workoutStore = indexedDbStore();
const todayCache = indexedDbTodayCache();

/** PWA-3, PWA-4: the service worker only exists in the built app; in development Vite serves fresh files. */
const updates =
  import.meta.env.PROD && 'serviceWorker' in navigator
    ? watchForUpdates(navigator.serviceWorker, () => window.location.reload())
    : NO_UPDATES;
const install = watchInstall(window);

const i18n = await createI18n(startingLanguage());
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <PwaProvider install={install} updates={updates}>
      <AppShell i18n={i18n} systemPrefersDark={systemPrefersDark}>
        <UpdateBar />
        <App api={api} loadApiStatus={loadApiStatus} workoutStore={workoutStore} todayCache={todayCache} />
      </AppShell>
    </PwaProvider>
  </StrictMode>,
);
