import type { FieldError, ProblemCode } from './types';

/** A problem response from the API, or NETWORK when no answer came. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ProblemCode | 'NETWORK' | 'UNKNOWN';
  readonly errors: FieldError[];

  constructor(status: number, code: ApiError['code'], errors: FieldError[] = []) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  hasRule(rule: FieldError['rule']): boolean {
    return this.errors.some((error) => error.rule === rule);
  }
}

interface ProblemBody {
  code?: ProblemCode;
  errors?: FieldError[];
}

export async function apiErrorFrom(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ProblemBody;
    return new ApiError(response.status, body.code ?? 'UNKNOWN', body.errors ?? []);
  } catch {
    return new ApiError(response.status, 'UNKNOWN');
  }
}
