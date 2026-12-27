import { Language } from '../enums/Language.ts';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  LANGUAGE: 'language',
  DRAWER_STATE: 'drawerExpanded',
  REDIRECT_AFTER_LEGAL: 'redirectAfterLegal',
  RETURN_TO: 'returnTo',
  RELOADED_FOR_MISSING_PAGE: 'reloadedForMissingPage',
  SCROLL_POSITIONS: 'scrollPositions',
  INSTALL_NEVER_ASK: 'installNeverAsk',
  INSTALL_ASKED_AT: 'installAskedAt',
} as const;

/** Reads or writes something the app can do without, so blocked or full browser storage is not an error. */
function attempt<T>(access: () => T, otherwise: T): T {
  try {
    return access();
  } catch {
    return otherwise;
  }
}

export const localStorageUtils = {
  getAccessToken: (): string | null => localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
  setAccessToken: (token: string): void => localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token),
  removeAccessToken: (): void => localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),

  getRefreshToken: (): string | null => localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
  setRefreshToken: (token: string): void => localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token),
  removeRefreshToken: (): void => localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),

  getLanguage: (): Language => (localStorage.getItem(STORAGE_KEYS.LANGUAGE) as Language) || Language.EN,
  setLanguage: (lng: Language): void => localStorage.setItem(STORAGE_KEYS.LANGUAGE, lng),

  getDrawerState: (): string | null => localStorage.getItem(STORAGE_KEYS.DRAWER_STATE),
  setDrawerState: (state: string): void => localStorage.setItem(STORAGE_KEYS.DRAWER_STATE, state),

  getInstallNeverAsk: (): boolean =>
    attempt(() => localStorage.getItem(STORAGE_KEYS.INSTALL_NEVER_ASK) !== null, false),
  setInstallNeverAsk: (neverAsk: boolean): void =>
    attempt(() => {
      if (neverAsk) {
        localStorage.setItem(STORAGE_KEYS.INSTALL_NEVER_ASK, 'true');
      } else {
        localStorage.removeItem(STORAGE_KEYS.INSTALL_NEVER_ASK);
      }
    }, undefined),
};

const CONTROL_CHARACTERS = /\p{Cc}/u;

export const isSafeReturnPath = (path: string | null): path is string =>
  path !== null &&
  path.startsWith('/') &&
  !path.startsWith('//') &&
  !path.startsWith('/\\') &&
  !CONTROL_CHARACTERS.test(path);

export const sessionStorageUtils = {
  setRedirectAfterLegal: (path: string): void => {
    sessionStorage.setItem(STORAGE_KEYS.REDIRECT_AFTER_LEGAL, path);
  },
  getRedirectAfterLegal: (): string | null => {
    return sessionStorage.getItem(STORAGE_KEYS.REDIRECT_AFTER_LEGAL);
  },
  clearRedirectAfterLegal: (): void => {
    sessionStorage.removeItem(STORAGE_KEYS.REDIRECT_AFTER_LEGAL);
  },

  setReturnTo: (path: string): void => {
    sessionStorage.setItem(STORAGE_KEYS.RETURN_TO, path);
  },
  getReturnTo: (): string | null => {
    const path = sessionStorage.getItem(STORAGE_KEYS.RETURN_TO);
    return isSafeReturnPath(path) ? path : null;
  },
  clearReturnTo: (): void => {
    sessionStorage.removeItem(STORAGE_KEYS.RETURN_TO);
  },

  setReloadedForMissingPage: (): void => {
    sessionStorage.setItem(STORAGE_KEYS.RELOADED_FOR_MISSING_PAGE, 'true');
  },
  hasReloadedForMissingPage: (): boolean => {
    return sessionStorage.getItem(STORAGE_KEYS.RELOADED_FOR_MISSING_PAGE) !== null;
  },
  clearReloadedForMissingPage: (): void => {
    sessionStorage.removeItem(STORAGE_KEYS.RELOADED_FOR_MISSING_PAGE);
  },

  setScrollPositions: (positions: (number | null)[]): void => {
    sessionStorage.setItem(STORAGE_KEYS.SCROLL_POSITIONS, JSON.stringify(positions));
  },
  getScrollPositions: (): (number | null)[] => {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SCROLL_POSITIONS) ?? '[]');
  },

  getInstallAskedAt: (): number | null =>
    attempt(() => Number(sessionStorage.getItem(STORAGE_KEYS.INSTALL_ASKED_AT)) || null, null),
  setInstallAskedAt: (time: number): void =>
    attempt(() => sessionStorage.setItem(STORAGE_KEYS.INSTALL_ASKED_AT, String(time)), undefined),
};
