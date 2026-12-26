import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { isWithinSection } from '../config/navigation';
import { sessionStorageUtils } from '../utils/storage';
import { HOME_PATH, currentIndex, findEntryBelow, markTraversal, seedHistoryFor } from './appHistory';

/** App navigation that keeps the phone's back gesture predictable: screens are popped rather than stacked twice. */
export function useAppNavigation() {
  const navigate = useNavigate();

  const goBack = useCallback((fallback: string) => {
    if (currentIndex() > 0) {
      markTraversal();
      navigate(-1);
      return;
    }
    navigate(fallback, { replace: true });
  }, [navigate]);

  const goBackTo = useCallback((path: string) => {
    const target = findEntryBelow(path);
    if (target === null) {
      navigate(path, { replace: true });
      return;
    }
    markTraversal();
    navigate(target - currentIndex());
  }, [navigate]);

  const goHome = useCallback(() => goBackTo(HOME_PATH), [goBackTo]);

  const openSection = useCallback((path: string) => {
    const { pathname } = window.location;
    if (path === HOME_PATH) {
      goHome();
    } else if (pathname === path) {
      navigate(path, { replace: true });
    } else if (isWithinSection(pathname, path)) {
      goBackTo(path);
    } else {
      navigate(path);
    }
  }, [navigate, goBackTo, goHome]);

  const openAfterSignIn = useCallback((address: string) => {
    sessionStorageUtils.clearReturnTo();
    seedHistoryFor(address);
    navigate(address, { replace: true });
  }, [navigate]);

  return { goBack, goBackTo, goHome, openSection, openAfterSignIn };
}
