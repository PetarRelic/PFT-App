import type { PftApi } from '../api/apiClient';

/** The API calls the Dinner suggestion uses (DIN-9, DIN-10). */
export type DinnerApi = Pick<PftApi, 'getDinnerSuggestion' | 'addFoodEntry'>;
