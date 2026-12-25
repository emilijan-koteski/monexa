import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/** Search parameters of the page, with a setter that changes only the given ones, null removing one, and adds no history entry. */
export function useMergedSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const mergeSearchParams = useCallback((changes: Record<string, string | null>) => {
    const merged = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([name, value]) => (value === null ? merged.delete(name) : merged.set(name, value)));
    setSearchParams(merged, { replace: true });
  }, [setSearchParams]);

  return [searchParams, mergeSearchParams] as const;
}
