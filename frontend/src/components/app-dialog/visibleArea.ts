const MIN_KEYBOARD_HEIGHT = 100;
const SETTLE_DELAY_MS = 150;
const FIELD_MARGIN = 12;
const TYPED_FIELDS = 'input, textarea, [contenteditable="true"]';

interface CoveredEdges {
  top: number;
  bottom: number;
}

const NOTHING_COVERED: CoveredEdges = { top: 0, bottom: 0 };

const focusedField = (dialog: HTMLElement): HTMLElement | null => {
  const focused = document.activeElement;
  return focused instanceof HTMLElement && dialog.contains(focused) && focused.matches(TYPED_FIELDS) ? focused : null;
};

/** Measures what the keyboard covers and what the browser moved off the top. Chrome reports that move only as offsetTop, Safari also in the dialog's own position, so it must not be added up. */
const measureCoveredEdges = (dialog: HTMLElement, viewport: VisualViewport): CoveredEdges => {
  if (!focusedField(dialog)) {
    return NOTHING_COVERED;
  }
  const area = dialog.getBoundingClientRect();
  const covered = Math.round(area.height - viewport.height * viewport.scale);
  if (covered < MIN_KEYBOARD_HEIGHT) {
    return NOTHING_COVERED;
  }
  const movedUp = viewport.scale > 1 ? 0 : Math.round(Math.max(viewport.offsetTop, -area.top, 0));
  const top = Math.min(movedUp, covered);
  return { top, bottom: covered - top };
};

const scrollingParent = (element: HTMLElement, dialog: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement;
  while (parent && parent !== dialog) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
};

/** Scrolls the dialog's own content only: the browser's scrollIntoView could move the page behind it as well. */
const revealFocusedField = (dialog: HTMLElement): void => {
  const field = focusedField(dialog);
  const scroller = field && scrollingParent(field, dialog);
  if (!field || !scroller) {
    return;
  }
  const box = (field.closest('.MuiFormControl-root') ?? field).getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  const aboveView = box.top - FIELD_MARGIN - view.top;
  const belowView = box.bottom + FIELD_MARGIN - view.bottom;
  if (aboveView < 0) {
    scroller.scrollTop += aboveView;
  } else if (belowView > 0) {
    scroller.scrollTop += Math.min(aboveView, belowView);
  }
};

/** Open suggestion lists only follow their field on a window resize, which a phone's keyboard does not cause. */
const repositionOpenLists = (): void => {
  window.dispatchEvent(new Event('resize'));
};

/** Keeps an open dialog inside the part of the screen that the phone's keyboard leaves free. Pass it as the dialog's ref. */
export function followVisibleArea(dialog: HTMLElement | null): () => void {
  const viewport = window.visualViewport;
  if (!dialog || !viewport) {
    return () => {};
  }

  let current = NOTHING_COVERED;
  let settleTimer = 0;

  const update = () => {
    const next = measureCoveredEdges(dialog, viewport);
    if (next.top === current.top && next.bottom === current.bottom) {
      return;
    }
    current = next;
    dialog.style.setProperty('--covered-top', `${next.top}px`);
    dialog.style.setProperty('--covered-bottom', `${next.bottom}px`);
    revealFocusedField(dialog);
    repositionOpenLists();
  };

  const updateWhenSettled = () => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(update, SETTLE_DELAY_MS);
  };

  const updateNowAndWhenSettled = () => {
    update();
    updateWhenSettled();
  };

  viewport.addEventListener('resize', updateNowAndWhenSettled);
  viewport.addEventListener('scroll', updateNowAndWhenSettled);
  window.addEventListener('resize', updateNowAndWhenSettled);
  dialog.addEventListener('focusin', updateWhenSettled);
  dialog.addEventListener('focusout', updateWhenSettled);
  updateWhenSettled();

  return () => {
    window.clearTimeout(settleTimer);
    viewport.removeEventListener('resize', updateNowAndWhenSettled);
    viewport.removeEventListener('scroll', updateNowAndWhenSettled);
    window.removeEventListener('resize', updateNowAndWhenSettled);
    dialog.removeEventListener('focusin', updateWhenSettled);
    dialog.removeEventListener('focusout', updateWhenSettled);
  };
}
