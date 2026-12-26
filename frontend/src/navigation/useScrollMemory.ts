import { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { currentIndex } from './appHistory';
import { keepScroll, resetScroll, restoreScroll, wasLeft } from './scrollMemory';

/** Opens new screens at the top and old ones where they were left. The first screen stays where people scrolled it while the app loaded. */
export function useScrollMemory() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef<string | null>(null);

  useLayoutEffect(() => {
    const isSameScreen = previousPathname.current === location.pathname;
    const isFirstVisit = previousPathname.current === null && !wasLeft(currentIndex());
    previousPathname.current = location.pathname;
    if (isSameScreen || isFirstVisit) {
      keepScroll(currentIndex());
    } else if (navigationType === NavigationType.Pop) {
      restoreScroll(currentIndex());
    } else {
      resetScroll(currentIndex());
    }
  }, [location, navigationType]);
}
