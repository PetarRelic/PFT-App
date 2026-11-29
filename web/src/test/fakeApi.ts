import type { PftApi } from '../api/apiClient';
import type { Account, BodyData, ProfileAnswers, Targets } from '../api/types';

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
    ...overrides,
  };
  return api as PftApi & Record<keyof PftApi, ReturnType<typeof vi.fn>>;
}
