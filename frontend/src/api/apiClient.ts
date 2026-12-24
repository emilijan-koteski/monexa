import { ENV } from '../config/env';
import { sessionStorageUtils } from '../utils/storage';
import { tokenUtils } from '../utils/tokenUtils';

const REFRESH_THRESHOLD_MS = 60 * 1000;
const REFRESH_LOCK_NAME = 'monexa-token-refresh';

type RefreshResult = 'refreshed' | 'rejected' | 'unavailable';

let pendingRefresh: Promise<RefreshResult> | null = null;

const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/logout', '/auth/tokens/renew', '/auth/forgot-password', '/auth/reset-password'];

const isAuthEndpoint = (url: string): boolean => {
  return AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
};

const requestNewTokens = async (): Promise<RefreshResult> => {
  const refreshToken = tokenUtils.getRefreshToken();

  if (!refreshToken || tokenUtils.isRefreshTokenExpired()) {
    return 'rejected';
  }

  try {
    const response = await fetch(`${ENV.API_BASE_URL}/auth/tokens/renew`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (response.status === 401) {
      return 'rejected';
    }
    if (!response.ok) {
      return 'unavailable';
    }

    const { data } = await response.json();
    tokenUtils.setTokens(data.accessToken, data.refreshToken);
    return 'refreshed';
  } catch {
    return 'unavailable';
  }
};

const withRefreshLock = async (refresh: () => Promise<RefreshResult>): Promise<RefreshResult> =>
  navigator.locks ? navigator.locks.request(REFRESH_LOCK_NAME, refresh) : refresh();

/** Renews the tokens in one tab at a time; a tab that waited reuses the tokens another tab has just stored. */
export const refreshAccessToken = async (): Promise<RefreshResult> => {
  const staleRefreshToken = tokenUtils.getRefreshToken();

  return withRefreshLock(async () => {
    const renewedElsewhere = tokenUtils.getRefreshToken() !== staleRefreshToken && !tokenUtils.isAccessTokenExpired();
    return renewedElsewhere ? 'refreshed' : requestNewTokens();
  });
};

const refreshOnce = (): Promise<RefreshResult> => {
  pendingRefresh ??= refreshAccessToken().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
};

const addAuthHeader = (init?: RequestInit): RequestInit => {
  const token = tokenUtils.getAccessToken();
  const existingHeaders = init?.headers instanceof Headers
    ? Object.fromEntries(init.headers.entries())
    : (init?.headers as Record<string, string>) || {};

  return {
    ...init,
    headers: {
      ...existingHeaders,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  };
};

const handleLogout = (): void => {
  tokenUtils.clearTokens();
  window.location.href = '/login';
};

const handleLegalRequired = (): void => {
  const { pathname, search } = window.location;
  if (pathname !== '/legal-acceptance') {
    sessionStorageUtils.setRedirectAfterLegal(pathname + search);
    window.location.href = '/legal-acceptance';
  }
};

/** Sends a request with a fresh access token. Only a refresh the server rejects signs the user out; being offline does not. */
export const apiClient = async (
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

  if (isAuthEndpoint(url)) {
    return fetch(input, init);
  }

  if (tokenUtils.isAccessTokenExpiringSoon(REFRESH_THRESHOLD_MS)) {
    const result = await refreshOnce();
    if (result === 'rejected' && tokenUtils.isAccessTokenExpired()) {
      handleLogout();
    }
  }

  const response = await fetch(input, addAuthHeader(init));

  if (ENV.LEGAL_COMPLIANCE_ENABLED && response.status === 451) {
    handleLegalRequired();
    return response;
  }

  if (response.status !== 401) {
    return response;
  }

  const result = await refreshOnce();
  if (result === 'refreshed') {
    return fetch(input, addAuthHeader(init));
  }
  if (result === 'rejected') {
    handleLogout();
  }
  return response;
};

export const createAuthHeaders = (): HeadersInit => {
  const token = tokenUtils.getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};
