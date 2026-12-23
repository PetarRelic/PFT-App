import { lazy } from 'react';

/**
 * PERF-4: only the login screen and Today are in the start bundle. The other screens load when first opened, and
 * start loading in the background once Today is shown; a second import of the same file costs nothing.
 */
const loaders = {
  plan: () => import('../plan/PlanScreen').then((module) => ({ default: module.PlanScreen })),
  meals: () => import('../meals/MealsScreen').then((module) => ({ default: module.MealsScreen })),
  progress: () => import('../progress/ProgressScreen').then((module) => ({ default: module.ProgressScreen })),
  profile: () => import('../profile/ProfileScreen').then((module) => ({ default: module.ProfileScreen })),
  log: () => import('../log/LogFlow').then((module) => ({ default: module.LogFlow })),
  workout: () => import('../workout/WorkoutScreen').then((module) => ({ default: module.WorkoutScreen })),
};

export const PlanScreen = lazy(loaders.plan);
export const MealsScreen = lazy(loaders.meals);
export const ProgressScreen = lazy(loaders.progress);
export const ProfileScreen = lazy(loaders.profile);
export const LogFlow = lazy(loaders.log);
export const WorkoutScreen = lazy(loaders.workout);
export const Questionnaire = lazy(() => import('../onboarding/Questionnaire').then((module) => ({ default: module.Questionnaire })));

export function prefetchScreens() {
  Object.values(loaders).forEach((load) => void load());
}
export const PrivacyPage = lazy(() => import('../privacy/PrivacyPage').then((module) => ({ default: module.PrivacyPage })));
export const StepSyncGuide = lazy(() => import('../stepsync/StepSyncGuide').then((module) => ({ default: module.StepSyncGuide })));
export const SourcesPage = lazy(() => import('../sources/SourcesPage').then((module) => ({ default: module.SourcesPage })));
