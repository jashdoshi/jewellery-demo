/** Presentation: line icons for the promise row, drawn to match the shape icons. */
import type { ReactElement } from 'react';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** One 40 × 40 icon per promise, in the order the promises are listed. */
export function PromiseIcon({ index }: { index: number }): ReactElement {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <g {...STROKE}>
        {index === 0 && (
          <>
            <path d="M20 5l12 5v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z" />
            <path d="M14 20l4 4 8-8" />
          </>
        )}
        {index === 1 && (
          <>
            <rect x="7" y="8" width="26" height="20" rx="2" />
            <path d="M12 15h16M12 20h10" />
            <circle cx="27" cy="29" r="4" />
            <path d="M25 32l-1 5 3-2 3 2-1-5" />
          </>
        )}
        {index === 2 && (
          <>
            <path d="M10 5h20v30l-4-3-3 3-3-3-3 3-3-3-4 3z" />
            <path d="M15 13h10M15 18h10M15 23h6" />
          </>
        )}
        {index === 3 && (
          <>
            <path d="M5 21l7-7 6 3 4-3 6 1 7 6" />
            <path d="M12 14l-3 9 8 8c1 1 3 1 4 0l9-9" />
            <path d="M18 25l4 4M21 22l4 4" />
          </>
        )}
      </g>
    </svg>
  );
}
