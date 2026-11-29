import { useEffect, useRef, useState } from 'react';
import type { Theme } from '@mui/material/styles';

/** Fades the last of a line to nothing, where it's cut off. */
export const fadeEnd = { textOverflow: 'clip', maskImage: (theme: Theme) => `linear-gradient(to right, black calc(100% - ${theme.spacing(4)}), transparent)` } as const;

/** Whether an element's one line is longer than the element, for `content`. */
export function useCutOff<T extends HTMLElement>(content: unknown) {
  const ref = useRef<T>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setCut(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [content]);
  return { ref, cut };
}
