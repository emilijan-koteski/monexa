import { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { currentIndex } from './appHistory';
import { keepScroll, resetScroll, restoreScroll } from './scrollMemory';

/** Starts every newly opened screen at the top and returns to the old position when going back. */
export function useScrollMemory() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef<string | null>(null);

  useLayoutEffect(() => {
    const isSameScreen = previousPathname.current === location.pathname;
    previousPathname.current = location.pathname;
    if (isSameScreen) {
      keepScroll(currentIndex());
    } else if (navigationType === NavigationType.Pop) {
      restoreScroll(currentIndex());
    } else {
      resetScroll(currentIndex());
    }
  }, [location, navigationType]);
}
