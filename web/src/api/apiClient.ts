import { ApiError, apiErrorFrom } from './ApiError';
import type { AiDraft, AiDraftConfirmation, AiDraftRequest } from './aiFoodLogTypes';
import type {
  ExerciseItem,
  ExerciseResult,
  OwnExerciseRequest,
  PlannedExercise,
  Today,
  WeekPlan,
  Workout,
  WorkoutRequest,
} from './gymTypes';
import type {
  DayKind,
  DinnerSuggestion,
  EntryChange,
  EntryRequest,
  Food,
  FoodEntry,
  MealDay,
  MealSuggestions,
  MealTemplate,
  MealType,
  MyMeal,
  MyMealRequest,
  Recipe,
} from './mealTypes';
import type { BarcodeLookup, LabelValues, MyFood, MyFoodRequest } from './scanTypes';
import type { NewStepSyncKey, StepSyncKeyStatus } from './stepSyncTypes';
import type { ChartRange, CheckIn, DayLog, DayLogRequest, Progress, WeekSummary } from './progressTypes';
import type {
  Account,
  BodyData,
  FoodChoice,
  GoalChoice,
  HealthChoice,
  ProfileAnswers,
  Session,
  Targets,
  TrainingRequest,
  Weekday,
} from './types';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Everything the screens need from the API. Screens get it as a prop, so tests can pass a fake. */
export interface PftApi {
  restoreSession(): Promise<boolean>;
  signUp(email: string, password: string): Promise<void>;
  logIn(email: string, password: string): Promise<void>;
  logOut(): Promise<void>;
  deleteAccount(confirmEmail: string): Promise<void>;
  exportMyData(): Promise<ExportFile>;
  getStepSyncKey(): Promise<StepSyncKeyStatus>;
  createStepSyncKey(): Promise<NewStepSyncKey>;
  revokeStepSyncKey(): Promise<void>;
  getAccount(): Promise<Account>;
  getProfile(): Promise<ProfileAnswers>;
  saveBody(body: BodyData): Promise<ProfileAnswers>;
  saveGoal(goal: GoalChoice): Promise<ProfileAnswers>;
  saveTraining(training: TrainingRequest): Promise<ProfileAnswers>;
  saveFood(food: FoodChoice): Promise<ProfileAnswers>;
  saveHealth(health: HealthChoice): Promise<ProfileAnswers>;
  previewTargets(goal: GoalChoice): Promise<Targets>;
  getTargets(): Promise<Targets>;
  completeOnboarding(): Promise<Targets>;
  getWeekPlan(date?: string): Promise<WeekPlan>;
  getToday(): Promise<Today>;
  moveTrainingDays(trainingDays: Weekday[]): Promise<WeekPlan>;
  setFollowPlan(followPlan: boolean): Promise<WeekPlan>;
  getSwapOptions(date: string, position: number): Promise<PlannedExercise[]>;
  listExercises(): Promise<ExerciseItem[]>;
  createOwnExercise(exercise: OwnExerciseRequest): Promise<ExerciseItem>;
  getLastResult(exerciseId: string): Promise<ExerciseResult | undefined>;
  listWorkouts(range: WorkoutRange): Promise<Workout[]>;
  getWorkout(id: string): Promise<Workout>;
  saveWorkout(id: string, workout: WorkoutRequest): Promise<Workout>;
  getProgress(range?: ChartRange): Promise<Progress>;
  saveDayLog(date: string, log: DayLogRequest): Promise<DayLog>;
  /** LOG-6: changes the values given and keeps the day's others. */
  changeDayLog(date: string, change: DayLogRequest): Promise<DayLog>;
  deleteDayLog(date: string): Promise<void>;
  getWeekSummary(weekStart: string): Promise<WeekSummary>;
  answerCheckIn(weekStart: string, accept: boolean): Promise<CheckIn>;
  searchFoods(query: string): Promise<Food[]>;
  getFoods(ids: string[]): Promise<Food[]>;
  getRecipe(recipeId: string): Promise<Recipe>;
  getMealDay(date: string): Promise<MealDay>;
  getMealSuggestions(date: string, mealType: MealType): Promise<MealSuggestions>;
  getDinnerSuggestion(date: string): Promise<DinnerSuggestion>;
  addFoodEntry(date: string, entry: EntryRequest): Promise<FoodEntry>;
  changeFoodEntry(entryId: string, change: EntryChange): Promise<FoodEntry>;
  deleteFoodEntry(entryId: string): Promise<void>;
  listMyMeals(): Promise<MyMeal[]>;
  addMyMeal(meal: MyMealRequest): Promise<MyMeal>;
  changeMyMeal(mealId: string, meal: MyMealRequest): Promise<MyMeal>;
  deleteMyMeal(mealId: string): Promise<void>;
  listMealTemplates(): Promise<MealTemplate[]>;
  saveMealTemplate(dayKind: DayKind, fromDate: string): Promise<MealTemplate>;
  deleteMealTemplate(dayKind: DayKind): Promise<void>;
  listMyFoods(): Promise<MyFood[]>;
  addMyFood(food: MyFoodRequest): Promise<MyFood>;
  changeMyFood(id: string, food: MyFoodRequest): Promise<MyFood>;
  deleteMyFood(id: string): Promise<void>;
  lookUpBarcode(code: string): Promise<BarcodeLookup>;
  parseLabel(text: string): Promise<LabelValues>;
  draftMealFromText(request: AiDraftRequest): Promise<AiDraft>;
  confirmMealDraft(confirmation: AiDraftConfirmation): Promise<FoodEntry[]>;
}

/** PRIV-01: the downloaded file with everything the app stores about me. */
export interface ExportFile {
  fileName: string;
  content: Blob;
}

const EXPORT_FALLBACK_NAME = 'pft-export.json';

/** PRIV-01b: the name the server gave in Content-Disposition, or a plain one. */
function fileNameOf(response: Response): string {
  const disposition = response.headers.get('Content-Disposition') ?? '';
  return /filename="([^"]+)"/.exec(disposition)?.[1] ?? EXPORT_FALLBACK_NAME;
}

/** SYNC-01 to SYNC-04: my step sync key in Profile. */
const STEP_SYNC_KEY_PATH = '/api/me/step-sync-key';

/** UFD: my foods. */
const AI_DRAFT_PATH = '/api/food-log/ai-draft';
const MY_FOODS_PATH = '/api/my-foods';

/** Workouts between two days (oldest first), or the latest ones (newest first). */
export type WorkoutRange = { from: string; to: string } | { latest: number };

function withQuery(path: string, query: Record<string, string | number | undefined>): string {
  const entries = Object.entries(query).filter((entry): entry is [string, string | number] => entry[1] !== undefined);
  return entries.length === 0 ? path : `${path}?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))}`;
}

/**
 * AUT-1 to AUT-4: keeps the access token in memory only, and on a 401 refreshes the session once through
 * the HttpOnly refresh cookie, then repeats the call. Calls go to /api on the web app's own address (AUT-6).
 */
export function createApiClient(fetcher: typeof fetch = fetch.bind(globalThis)): PftApi {
  let accessToken: string | null = null;
  let refreshing: Promise<boolean> | null = null;

  async function send<T>(method: Method, path: string, body?: unknown, mayRefresh = true): Promise<T> {
    const response = await call(method, path, body, mayRefresh);
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  async function download(path: string): Promise<ExportFile> {
    const response = await call('GET', path);
    return { fileName: fileNameOf(response), content: await response.blob() };
  }

  /** A successful response, after one session refresh on a 401; otherwise an ApiError. */
  async function call(method: Method, path: string, body?: unknown, mayRefresh = true): Promise<Response> {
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
      return call(method, path, body, false);
    }
    if (!response.ok) {
      throw await apiErrorFrom(response);
    }
    return response;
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
    exportMyData: () => download('/api/me/export'),
    getStepSyncKey: () => send('GET', STEP_SYNC_KEY_PATH),
    createStepSyncKey: () => send('POST', STEP_SYNC_KEY_PATH),
    revokeStepSyncKey: () => send('DELETE', STEP_SYNC_KEY_PATH),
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
    getWeekPlan: (date) => send('GET', withQuery('/api/plan/week', { date })),
    getToday: () => send('GET', '/api/plan/today'),
    moveTrainingDays: (trainingDays) => send('PUT', '/api/plan/schedule', { trainingDays }),
    setFollowPlan: (followPlan) => send('PUT', '/api/plan/follow', { followPlan }),
    getSwapOptions: (date, position) => send('GET', `/api/plan/sessions/${date}/exercises/${position}/alternatives`),
    listExercises: () => send('GET', '/api/exercises'),
    createOwnExercise: (exercise) => send('POST', '/api/exercises', exercise),
    getLastResult: async (exerciseId) =>
      (await send<{ lastResult?: ExerciseResult }>('GET', `/api/exercises/${encodeURIComponent(exerciseId)}/last-result`)).lastResult ??
      undefined,
    listWorkouts: (range) => send('GET', withQuery('/api/workouts', range)),
    getWorkout: (id) => send('GET', `/api/workouts/${id}`),
    saveWorkout: (id, workout) => send('PUT', `/api/workouts/${id}`, workout),
    getProgress: (range) => send('GET', withQuery('/api/progress', { range })),
    saveDayLog: (date, log) => send('PUT', `/api/progress/days/${date}`, log),
    changeDayLog: (date, change) => send('PATCH', `/api/progress/days/${date}`, change),
    deleteDayLog: (date) => send('DELETE', `/api/progress/days/${date}`),
    getWeekSummary: (weekStart) => send('GET', `/api/progress/weeks/${weekStart}`),
    answerCheckIn: (weekStart, accept) => send('PUT', '/api/progress/check-in', { weekStart, accept }),
    searchFoods: (query) => send('GET', withQuery('/api/foods', { query })),
    getFoods: async (ids) => (ids.length === 0 ? [] : send('GET', withQuery('/api/foods', { ids: ids.join(',') }))),
    getRecipe: (recipeId) => send('GET', `/api/recipes/${encodeURIComponent(recipeId)}`),
    getMealDay: (date) => send('GET', `/api/meals/days/${date}`),
    getMealSuggestions: (date, mealType) => send('GET', withQuery(`/api/meals/days/${date}/suggestions`, { mealType })),
    getDinnerSuggestion: (date) => send('GET', `/api/meals/days/${date}/dinner-suggestion`),
    addFoodEntry: (date, entry) => send('POST', `/api/meals/days/${date}/entries`, entry),
    changeFoodEntry: (entryId, change) => send('PUT', `/api/meals/entries/${entryId}`, change),
    deleteFoodEntry: (entryId) => send('DELETE', `/api/meals/entries/${entryId}`),
    listMyMeals: () => send('GET', '/api/my-meals'),
    addMyMeal: (meal) => send('POST', '/api/my-meals', meal),
    changeMyMeal: (mealId, meal) => send('PUT', `/api/my-meals/${encodeURIComponent(mealId)}`, meal),
    deleteMyMeal: (mealId) => send('DELETE', `/api/my-meals/${encodeURIComponent(mealId)}`),
    listMealTemplates: () => send('GET', '/api/meal-templates'),
    saveMealTemplate: (dayKind, fromDate) => send('PUT', `/api/meal-templates/${dayKind}`, { fromDate }),
    deleteMealTemplate: (dayKind) => send('DELETE', `/api/meal-templates/${dayKind}`),
    listMyFoods: () => send('GET', MY_FOODS_PATH),
    addMyFood: (food) => send('POST', MY_FOODS_PATH, food),
    changeMyFood: (id, food) => send('PUT', `${MY_FOODS_PATH}/${encodeURIComponent(id)}`, food),
    deleteMyFood: (id) => send('DELETE', `${MY_FOODS_PATH}/${encodeURIComponent(id)}`),
    lookUpBarcode: (code) => send('GET', `/api/barcodes/${encodeURIComponent(code)}`),
    parseLabel: async (text) => (await send<{ per100g: LabelValues }>('POST', '/api/foods/label-parse', { text })).per100g,
    draftMealFromText: (request) => send('POST', AI_DRAFT_PATH, request),
    confirmMealDraft: (confirmation) => send('POST', `${AI_DRAFT_PATH}/confirmation`, confirmation),
  };
}
