import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApiClient } from './api/apiClient';
import { fetchApiStatus } from './api/health';
import { App } from './app/App';
import { detectLanguage } from './i18n/detectLanguage';
import { createI18n } from './i18n/i18n';
import { isLanguage } from './i18n/language';
import { preferences } from './preferences/preferences';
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

const i18n = await createI18n(startingLanguage());
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <AppShell i18n={i18n} systemPrefersDark={systemPrefersDark}>
      <App api={api} loadApiStatus={loadApiStatus} workoutStore={workoutStore} />
    </AppShell>
  </StrictMode>,
);
