import type { PftApi } from '../api/apiClient';

/** The API calls the Progress tab and the Today card use. */
export type ProgressApi = Pick<PftApi, 'getProgress' | 'saveDayLog' | 'changeDayLog' | 'deleteDayLog' | 'getWeekSummary' | 'answerCheckIn'>;
