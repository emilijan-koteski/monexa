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

export const isConflictError = (error: unknown): boolean =>
  error instanceof RequestError && error.status === CONFLICT_STATUS;
