import { useCallback, useEffect, useRef } from 'react';

/** Ref for the control that opens a dialog. It gets the focus back also when it is drawn anew before or after the dialog closes, where the dialog itself would lose it. */
export function useReturnFocus<Control extends HTMLElement>(dialogOpen: boolean) {
  const controlRef = useRef<Control>(null);
  const wasOpen = useRef(false);
  const hasReturned = useRef(false);

  useEffect(() => {
    hasReturned.current = wasOpen.current && !dialogOpen;
    wasOpen.current = dialogOpen;
    if (hasReturned.current) {
      controlRef.current?.focus();
    }
  }, [dialogOpen]);

  return useCallback((control: Control | null) => {
    controlRef.current = control;
    if (hasReturned.current && document.activeElement === document.body) {
      control?.focus({ preventScroll: true });
    }
  }, []);
}
