import { type RefObject, useEffect, useState } from 'react';

const STEP_SELECTOR = '[data-scroll-step]';
const EVERYTHING_ABOVE_READING_LINE = '100000px 0px -38% 0px';

/** Counts the marked elements inside a container that have been scrolled past the line where people read. */
export function usePassedCount(containerRef: RefObject<HTMLElement | null>): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const passed = new Set<Element>();
    const observer = new IntersectionObserver(
      (changes) => {
        changes.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) {
            passed.add(target);
          } else {
            passed.delete(target);
          }
        });
        setCount(passed.size);
      },
      { root: document, rootMargin: EVERYTHING_ABOVE_READING_LINE },
    );
    containerRef.current?.querySelectorAll(STEP_SELECTOR).forEach((step) => observer.observe(step));

    return () => observer.disconnect();
  }, [containerRef]);

  return count;
}
