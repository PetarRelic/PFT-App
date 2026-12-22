import { ApiError } from '../api/ApiError';

/** AIL-8: what the user is told when the AI or the save did not work; each has a text in aiFood.problems. */
export type AiFoodProblem = 'limit' | 'unavailable' | 'paid' | 'offline' | 'myFoodsFull' | 'failed';

const PROBLEMS: Partial<Record<ApiError['code'], AiFoodProblem>> = {
  AI_LIMIT_REACHED: 'limit',
  AI_UNAVAILABLE: 'unavailable',
  PAID_FEATURE: 'paid',
  NETWORK: 'offline',
  MY_FOODS_LIMIT: 'myFoodsFull',
};

export function aiFoodProblemOf(error: unknown): AiFoodProblem {
  return (error instanceof ApiError && PROBLEMS[error.code]) || 'failed';
}
