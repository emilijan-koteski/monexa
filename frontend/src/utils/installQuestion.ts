import { HOME_PATH } from '../navigation/appHistory';
import { localStorageUtils, sessionStorageUtils } from './storage';

export const INSTALL_PARAM = 'install';

const VISIT_MS = 60 * 60 * 1000;
const QUIET_MS = 1500;
const CHECK_INTERVAL_MS = 250;
const OPEN_LAYERS = [
  '.MuiModal-root:not(.MuiModal-hidden)',
  '.MuiPopper-root',
  '.Toastify__toast',
  '[role="dialog"]',
  '[role="menu"]',
  '[role="listbox"]',
].join();
const TYPED_FIELDS = 'input, textarea, select, [contenteditable="true"]';

let askedSincePageLoad = false;

/** Tells whether the user may be asked: not after "Don't ask again" and only once in a visit. */
export function mayAskToInstall(): boolean {
  const askedAt = sessionStorageUtils.getInstallAskedAt();
  const askedThisVisit = askedSincePageLoad || (askedAt !== null && Math.abs(Date.now() - askedAt) < VISIT_MS);
  return !askedThisVisit && !localStorageUtils.getInstallNeverAsk();
}

export function rememberInstallQuestion(): void {
  askedSincePageLoad = true;
  sessionStorageUtils.setInstallAskedAt(Date.now());
}

const isBusy = (): boolean =>
  document.visibilityState === 'hidden' ||
  document.querySelector(OPEN_LAYERS) !== null ||
  document.activeElement?.matches(TYPED_FIELDS) === true;

/** The link that opens the install dialog on the device that follows it. */
export const installLink = (): string => `${window.location.origin}${HOME_PATH}?${INSTALL_PARAM}=1`;

/** Runs something once the page is loaded, no dialog, menu or toast is open and the user neither types nor taps for a moment. */
export function whenPageIsQuiet(isLoading: () => boolean, run: () => void): () => void {
  let quietSince = Date.now();
  const restart = () => {
    quietSince = Date.now();
  };
  const timer = window.setInterval(() => {
    if (isBusy() || isLoading()) {
      restart();
    } else if (Date.now() - quietSince >= QUIET_MS) {
      stop();
      run();
    }
  }, CHECK_INTERVAL_MS);
  const stop = () => {
    window.clearInterval(timer);
    window.removeEventListener('pointerdown', restart, true);
  };
  window.addEventListener('pointerdown', restart, true);
  return stop;
}
