import type { FieldError, ProblemCode } from './types';

/** A problem response from the API, or NETWORK when no answer came. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ProblemCode | 'NETWORK' | 'UNKNOWN';
  readonly errors: FieldError[];
  /** More about the problem, such as the my meals that use a food (UFD-4a). */
  readonly detail?: string;

  constructor(status: number, code: ApiError['code'], errors: FieldError[] = [], detail?: string) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.detail = detail;
  }

  hasRule(rule: FieldError['rule']): boolean {
    return this.errors.some((error) => error.rule === rule);
  }
}

interface ProblemBody {
  code?: ProblemCode;
  errors?: FieldError[];
  detail?: string;
}

export async function apiErrorFrom(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ProblemBody;
    return new ApiError(response.status, body.code ?? 'UNKNOWN', body.errors ?? [], body.detail);
  } catch {
    return new ApiError(response.status, 'UNKNOWN');
  }
}
