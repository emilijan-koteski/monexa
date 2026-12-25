const INVALID_REQUEST_STATUS = 400;
const NOT_FOUND_STATUS = 404;
const CONFLICT_STATUS = 409;

export class RequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
  }
}

/** Reads the server's message from a failed response and keeps the status, so callers can translate known errors. */
export const toRequestError = async (response: Response, fallbackMessage: string): Promise<RequestError> => {
  const body = await response.json().catch(() => null);
  return new RequestError(body?.message || body?.error || fallbackMessage, response.status);
};

const hasStatus = (error: unknown, status: number): boolean => error instanceof RequestError && error.status === status;

export const isInvalidRequestError = (error: unknown): boolean => hasStatus(error, INVALID_REQUEST_STATUS);

export const isNotFoundError = (error: unknown): boolean => hasStatus(error, NOT_FOUND_STATUS);

export const isConflictError = (error: unknown): boolean => hasStatus(error, CONFLICT_STATUS);
