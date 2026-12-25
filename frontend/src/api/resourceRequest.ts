import { ENV } from '../config/env';
import type { ApiResponse } from '../types/responses';
import { apiClient, createAuthHeaders } from './apiClient';
import { toRequestError } from './requestError';

/** Makes a function that sends JSON requests below one API path and unwraps the data, throwing a RequestError on failure. */
export const createResourceRequest = (basePath: string) =>
  async <T>(path: string, method = 'GET', data?: unknown): Promise<T> => {
    const response = await apiClient(`${ENV.API_BASE_URL}${basePath}${path}`, {
      method,
      headers: createAuthHeaders(),
      body: data === undefined ? undefined : JSON.stringify(data),
    });

    if (!response.ok) {
      throw await toRequestError(response, `Request to ${basePath} failed`);
    }

    const result: ApiResponse<T> = await response.json();
    return result.data;
  };
