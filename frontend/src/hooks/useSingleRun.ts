import { useRef } from 'react';

/** Wraps an action so that calling it again while it still runs, as a double tap does, has no effect. */
export function useSingleRun<Args extends unknown[]>(action: (...args: Args) => void | Promise<void>): (...args: Args) => Promise<void> {
  const isRunning = useRef(false);

  return async (...args) => {
    if (isRunning.current) return;
    isRunning.current = true;
    try {
      await action(...args);
    } finally {
      isRunning.current = false;
    }
  };
}
