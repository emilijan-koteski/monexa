import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 900;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

/** Runs a number up or down to its new value instead of jumping there. */
export function useCountTo(target: number, animated: boolean): number {
  const [shown, setShown] = useState(target);
  const latest = useRef(target);

  useEffect(() => {
    const from = latest.current;
    const startedAt = performance.now();
    let frame = 0;

    const step = (now: number) => {
      const progress = animated ? Math.min(1, Math.max(0, now - startedAt) / DURATION_MS) : 1;
      latest.current = from + (target - from) * easeOut(progress);
      setShown(latest.current);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [target, animated]);

  return shown;
}
