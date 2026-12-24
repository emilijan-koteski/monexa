import { useSyncExternalStore } from 'react';
import { toApiDay } from '../utils/date';

const CHECK_INTERVAL_MS = 60_000;

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('focus', onChange);

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('focus', onChange);
  };
};

const getToday = () => toApiDay(new Date());

/** Today as yyyy-MM-dd. It moves on by itself at midnight and when the app comes back from the background. */
export const useToday = (): string => useSyncExternalStore(subscribe, getToday);
