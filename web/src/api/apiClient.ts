import { ApiError, apiErrorFrom } from './ApiError';
import type {
  Account,
  BodyData,
  FoodChoice,
  GoalChoice,
  HealthChoice,
  ProfileAnswers,
  Session,
  Targets,
  TrainingChoice,
} from './types';

type Method = 'GET' | 'POST' | 'PUT';

/** Everything the screens need from the API. Screens get it as a prop, so tests can pass a fake. */
export interface PftApi {
  restoreSession(): Promise<boolean>;
  signUp(email: string, password: string): Promise<void>;
  logIn(email: string, password: string): Promise<void>;
  logOut(): Promise<void>;
  deleteAccount(confirmEmail: string): Promise<void>;
  getAccount(): Promise<Account>;
  getProfile(): Promise<ProfileAnswers>;
  saveBody(body: BodyData): Promise<ProfileAnswers>;
  saveGoal(goal: GoalChoice): Promise<ProfileAnswers>;
  saveTraining(training: TrainingChoice): Promise<ProfileAnswers>;
  saveFood(food: FoodChoice): Promise<ProfileAnswers>;
  saveHealth(health: HealthChoice): Promise<ProfileAnswers>;
  previewTargets(goal: GoalChoice): Promise<Targets>;
  getTargets(): Promise<Targets>;
  completeOnboarding(): Promise<Targets>;
}

/**
 * AUT-1 to AUT-4: keeps the access token in memory only, and on a 401 refreshes the session once through
 * the HttpOnly refresh cookie, then repeats the call. Calls go to /api on the web app's own address (AUT-6).
 */
export function createApiClient(fetcher: typeof fetch = fetch.bind(globalThis)): PftApi {
  let accessToken: string | null = null;
  let refreshing: Promise<boolean> | null = null;

  async function send<T>(method: Method, path: string, body?: unknown, mayRefresh = true): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(path, {
        method,
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'NETWORK');
    }
    if (response.status === 401 && mayRefresh && !path.startsWith('/api/auth/') && (await refresh())) {
      return send<T>(method, path, body, false);
    }
    if (!response.ok) {
      throw await apiErrorFrom(response);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  function refresh(): Promise<boolean> {
    refreshing ??= send<Session>('POST', '/api/auth/refresh', undefined, false)
      .then((session) => {
        accessToken = session.accessToken;
        return true;
      })
      .catch(() => {
        accessToken = null;
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function startSession(path: string, email: string, password: string) {
    const session = await send<Session>('POST', path, { email, password }, false);
    accessToken = session.accessToken;
  }

  return {
    restoreSession: refresh,
    signUp: (email, password) => startSession('/api/auth/sign-up', email, password),
    logIn: (email, password) => startSession('/api/auth/login', email, password),
    logOut: async () => {
      try {
        await send<undefined>('POST', '/api/auth/logout', undefined, false);
      } finally {
        accessToken = null;
      }
    },
    deleteAccount: async (confirmEmail) => {
      await send<undefined>('POST', '/api/me/deletion', { confirmEmail });
      accessToken = null;
    },
    getAccount: () => send('GET', '/api/me'),
    getProfile: () => send('GET', '/api/profile'),
    saveBody: (body) => send('PUT', '/api/profile/body', body),
    saveGoal: (goal) => send('PUT', '/api/profile/goal', goal),
    saveTraining: (training) => send('PUT', '/api/profile/training', training),
    saveFood: (food) => send('PUT', '/api/profile/food', food),
    saveHealth: (health) => send('PUT', '/api/profile/health', health),
    previewTargets: (goal) => send('POST', '/api/targets/preview', goal),
    getTargets: () => send('GET', '/api/targets'),
    completeOnboarding: () => send('POST', '/api/onboarding/completion'),
  };
}
