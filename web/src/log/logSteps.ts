import type { PftApi } from '../api/apiClient';
import type { MealsApi } from '../meals/mealsApi';

/** ORG-7e: the short forms for today. */
export type ShortForm = 'sleepWeight' | 'waist' | 'steps';
/** What the Log button has open: the menu, or one of the things it leads to. */
export type LogStep = 'menu' | 'describe' | 'scan' | 'search' | ShortForm | 'anotherDay';

export type LogApi = MealsApi & Pick<PftApi, 'getProgress' | 'changeDayLog' | 'saveDayLog' | 'deleteDayLog'>;

/** The translation key of each short form's name, which is also its row in the menu. */
export const SHORT_FORM_NAMES: Record<ShortForm, string> = { sleepWeight: 'log.sleepWeight', waist: 'log.waist', steps: 'log.steps' };

export function isShortForm(step: LogStep): step is ShortForm {
  return step in SHORT_FORM_NAMES;
}
