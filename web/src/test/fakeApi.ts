import type { PftApi } from '../api/apiClient';
import { aiDraft, loggedEntries } from '../aiFood/aiFoodFixtures';
import type { Account, BodyData, ProfileAnswers, Targets } from '../api/types';
import { dinnerSuggestion } from '../dinner/dinnerFixtures';
import { entry, food, mealDay, myMeal, recipe, suggestions } from '../meals/mealsFixtures';
import { myFood } from '../scan/scanFixtures';
import { progress, weekSummary } from '../progress/progressFixtures';
import { today, weekPlan } from '../workout/gymFixtures';

export const CAL_A_BODY: BodyData = { sex: 'MALE', birthDate: '1991-06-15', heightCm: 180, weightKg: 95, activityLevel: 'MODERATE' };

export const CAL_A_TARGETS: Targets = {
  targetKcal: 2210,
  expectedWeeklyLossKg: 0.67,
  goalDate: '2027-03-16',
  trainingDay: { kcal: 2210, proteinG: 162, fatG: 61, carbsG: 252 },
  restDay: { kcal: 2210, proteinG: 162, fatG: 61, carbsG: 252 },
  perMeal: { kcal: 552.5, proteinG: 40.5 },
  fiberG: 31,
  waterMl: 3325,
  flags: ['PACE_CAPPED'],
};

export function account(overrides: Partial<Account> = {}): Account {
  return {
    email: 'petar@mail.com',
    onboarding: { nextStep: 'BODY', complete: false },
    currentDisclaimerVersion: 1,
    ...overrides,
  };
}

export function answers(overrides: Partial<ProfileAnswers> = {}): ProfileAnswers {
  return { onboarding: { nextStep: 'BODY', complete: false }, ...overrides };
}

/** A PftApi whose every call is a vi.fn() with a harmless default answer. */
export function fakeApi(overrides: Partial<PftApi> = {}): PftApi & Record<keyof PftApi, ReturnType<typeof vi.fn>> {
  const profile = answers();
  const api: PftApi = {
    restoreSession: vi.fn(async () => false),
    signUp: vi.fn(async () => undefined),
    logIn: vi.fn(async () => undefined),
    logOut: vi.fn(async () => undefined),
    deleteAccount: vi.fn(async () => undefined),
    exportMyData: vi.fn(async () => ({ fileName: 'pft-export-2026-12-01.json', content: new Blob(['{}']) })),
    getStepSyncKey: vi.fn(async () => ({ exists: false })),
    createStepSyncKey: vi.fn(async () => ({ key: 'pft_steps_test', createdAt: '2026-12-01T08:00:00Z' })),
    revokeStepSyncKey: vi.fn(async () => undefined),
    getAccount: vi.fn(async () => account()),
    getProfile: vi.fn(async () => profile),
    saveBody: vi.fn(async () => profile),
    saveGoal: vi.fn(async () => profile),
    saveTraining: vi.fn(async () => profile),
    saveFood: vi.fn(async () => profile),
    saveHealth: vi.fn(async () => profile),
    previewTargets: vi.fn(async () => CAL_A_TARGETS),
    getTargets: vi.fn(async () => CAL_A_TARGETS),
    completeOnboarding: vi.fn(async () => CAL_A_TARGETS),
    getWeekPlan: vi.fn(async () => weekPlan()),
    getToday: vi.fn(async () => today()),
    moveTrainingDays: vi.fn(async () => weekPlan()),
    setFollowPlan: vi.fn(async (followPlan: boolean) => weekPlan({ followPlan })),
    getSwapOptions: vi.fn(async () => []),
    listExercises: vi.fn(async () => []),
    createOwnExercise: vi.fn(async ({ name, bodyweight }) => ({ id: 'own:1', nameEn: name, nameSr: name, bodyweight, own: true, secondaryMuscles: [] })),
    getLastResult: vi.fn(async () => undefined),
    listWorkouts: vi.fn(async () => []),
    getWorkout: vi.fn(async () => {
      throw new Error('not in this test');
    }),
    saveWorkout: vi.fn(async (id, request) => ({ ...request, id, late: false, deload: false })),
    getProgress: vi.fn(async () => progress()),
    saveDayLog: vi.fn(async (date, log) => ({ date, ...log })),
    changeDayLog: vi.fn(async (date, change) => ({ date, ...change })),
    deleteDayLog: vi.fn(async () => undefined),
    getWeekSummary: vi.fn(async (weekStart) => weekSummary({ weekStart })),
    answerCheckIn: vi.fn(async () => {
      throw new Error('not in this test');
    }),
    searchFoods: vi.fn(async () => [food()]),
    getFoods: vi.fn(async () => [food()]),
    getRecipe: vi.fn(async () => recipe()),
    getMealDay: vi.fn(async (date: string) => mealDay({ date })),
    getMealSuggestions: vi.fn(async (_date: string, mealType) => suggestions({ mealType })),
    getDinnerSuggestion: vi.fn(async () => dinnerSuggestion()),
    addFoodEntry: vi.fn(async (date, request) => entry({ ...request, date, eaten: request.eaten ?? false })),
    changeFoodEntry: vi.fn(async (id, change) => entry({ id, ...change })),
    deleteFoodEntry: vi.fn(async () => undefined),
    listMyMeals: vi.fn(async () => []),
    addMyMeal: vi.fn(async (meal) => myMeal({ name: meal.name, mealTypes: meal.mealTypes })),
    changeMyMeal: vi.fn(async (id, meal) => myMeal({ id, name: meal.name, mealTypes: meal.mealTypes })),
    deleteMyMeal: vi.fn(async () => undefined),
    listMealTemplates: vi.fn(async () => []),
    saveMealTemplate: vi.fn(async (dayKind) => ({ dayKind, entries: [] })),
    deleteMealTemplate: vi.fn(async () => undefined),
    listMyFoods: vi.fn(async () => []),
    addMyFood: vi.fn(async (request) => myFood(request)),
    changeMyFood: vi.fn(async (id, request) => myFood({ ...request, id, foodId: `my:${id}` })),
    deleteMyFood: vi.fn(async () => undefined),
    lookUpBarcode: vi.fn(async (code) => ({ result: 'NOT_FOUND' as const, code })),
    parseLabel: vi.fn(async () => ({})),
    draftMealFromText: vi.fn(async (request) => aiDraft({ mealType: request.mealType, date: request.date })),
    confirmMealDraft: vi.fn(async (confirmation) => loggedEntries(confirmation)),
    ...overrides,
  };
  return api as PftApi & Record<keyof PftApi, ReturnType<typeof vi.fn>>;
}
