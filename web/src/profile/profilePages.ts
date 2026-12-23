import type { OnboardingStep } from '../api/types';

/** ORG-5b: the answers of the questionnaire that can be changed here. ORG-8b: training has its own page on Training. */
export type AnswersPage = Exclude<OnboardingStep, 'SUMMARY' | 'TRAINING'>;
/** ORG-5a: what a Profile row opens. */
export type ProfilePage = AnswersPage | 'LANGUAGE' | 'APPEARANCE' | 'STEP_SYNC' | 'DINNER_TIME' | 'INSTALL' | 'DOWNLOAD' | 'LEGAL' | 'DELETE';

export const ANSWERS_PAGES: AnswersPage[] = ['GOAL', 'BODY', 'FOOD', 'HEALTH'];

/** The translation key of each page's title, which is also its row's name. */
export const PAGE_TITLES: Record<ProfilePage, string> = {
  GOAL: 'profile.sections.GOAL',
  BODY: 'profile.sections.BODY',
  FOOD: 'profile.sections.FOOD',
  HEALTH: 'profile.sections.HEALTH',
  LANGUAGE: 'language.label',
  APPEARANCE: 'theme.label',
  STEP_SYNC: 'stepSync.card.title',
  DINNER_TIME: 'profile.rows.dinner',
  INSTALL: 'profile.rows.install',
  DOWNLOAD: 'profile.yourData.download',
  LEGAL: 'profile.rows.legal',
  DELETE: 'profile.deleteTitle',
};

export function isAnswersPage(page: ProfilePage): page is AnswersPage {
  return ANSWERS_PAGES.some((answers) => answers === page);
}
