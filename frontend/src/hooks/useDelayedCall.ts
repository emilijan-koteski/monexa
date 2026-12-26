import { useCallback, useEffect, useRef } from 'react';

const TYPING_PAUSE_MS = 300;

/** Runs only the last of several quick calls, once the typing pauses, and none after the component is gone. */
export function useDelayedCall() {
  const timer = useRef<number>(undefined);

  const cancel = useCallback(() => window.clearTimeout(timer.current), []);

  const schedule = useCallback((call: () => void, delay = TYPING_PAUSE_MS) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(call, delay);
  }, []);

  useEffect(() => cancel, [cancel]);

  return { schedule, cancel };
}
