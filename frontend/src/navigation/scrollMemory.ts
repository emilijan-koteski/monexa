import { sessionStorageUtils } from '../utils/storage';

const RESTORE_TIMEOUT_MS = 5000;
const TOLERANCE_PX = 1;
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

let positions: (number | null)[] = [];
let activeIndex = 0;
let stopRestoring: (() => void) | null = null;

const rememberPosition = () => {
  if (!stopRestoring) {
    positions[activeIndex] = Math.max(0, window.scrollY);
  }
};

const savePositions = () => {
  if (document.visibilityState === 'hidden') {
    sessionStorageUtils.setScrollPositions(positions);
  }
};

/** Takes scroll restoration over from the browser, which scrolls before the previous screen is back and lands too high. */
export function startScrollMemory(): void {
  window.history.scrollRestoration = 'manual';
  positions = sessionStorageUtils.getScrollPositions();
  window.addEventListener('scroll', rememberPosition, { passive: true });
  document.addEventListener('visibilitychange', savePositions);
}

/** Tells whether a screen was left somewhere before, as when the page is reloaded. */
export const wasLeft = (index: number): boolean => typeof positions[index] === 'number';

/** Follows the history when the screen stays the same, as when a dialog opens or a filter changes. */
export function keepScroll(index: number): void {
  activeIndex = index;
  rememberPosition();
}

/** Starts a newly opened screen at the top. */
export function resetScroll(index: number): void {
  stopRestoring?.();
  activeIndex = index;
  window.scrollTo(0, 0);
  rememberPosition();
}

const isAtPageEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - TOLERANCE_PX;

/** Returns to where a screen was left and holds that position while its content loads, until the user scrolls or taps. */
export function restoreScroll(index: number): void {
  const target = positions[index] ?? 0;
  if (target === 0) {
    resetScroll(index);
    return;
  }
  stopRestoring?.();
  activeIndex = index;
  let heldAt = 0;

  const hold = () => {
    window.scrollTo(0, target);
    heldAt = window.scrollY;
  };
  const release = () => {
    stopRestoring?.();
    rememberPosition();
  };
  const releaseIfMoved = () => {
    if (Math.abs(window.scrollY - heldAt) > TOLERANCE_PX && !isAtPageEnd()) {
      release();
    }
  };
  const observer = new ResizeObserver(hold);
  const timer = setTimeout(release, RESTORE_TIMEOUT_MS);

  stopRestoring = () => {
    stopRestoring = null;
    observer.disconnect();
    clearTimeout(timer);
    document.body.style.overflowAnchor = '';
    window.removeEventListener('scroll', releaseIfMoved);
    USER_INPUT_EVENTS.forEach((type) => window.removeEventListener(type, release));
  };
  document.body.style.overflowAnchor = 'none';
  window.addEventListener('scroll', releaseIfMoved, { passive: true });
  USER_INPUT_EVENTS.forEach((type) => window.addEventListener(type, release, { passive: true }));
  observer.observe(document.body);
  hold();
}
