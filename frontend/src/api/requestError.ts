const INVALID_REQUEST_STATUS = 400;
const UNAVAILABLE_STATUSES = [401, 404];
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

/** Tells whether an item is gone or belongs to someone else, which look the same to the user. */
export const isUnavailableError = (error: unknown): boolean => error instanceof RequestError && UNAVAILABLE_STATUSES.includes(error.status);

export const isConflictError = (error: unknown): boolean => hasStatus(error, CONFLICT_STATUS);
