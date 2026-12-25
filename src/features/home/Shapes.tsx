/** Presentation: line drawings of stone shapes for the Discover by Shape row. */
import type { ReactElement } from 'react';

import type { Shape } from './content';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.1,
} as const;

/** Draws one faceted stone outline in a 64 × 64 box. */
export function ShapeIcon({ shape }: { shape: Shape }): ReactElement {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      {shape === 'Round' && (
        <g {...STROKE}>
          <circle cx="32" cy="32" r="22" />
          <circle cx="32" cy="32" r="11" />
          <path d="M32 10v11M32 43v11M10 32h11M43 32h11M16.4 16.4l7.8 7.8M39.8 39.8l7.8 7.8M47.6 16.4l-7.8 7.8M24.2 39.8l-7.8 7.8" />
        </g>
      )}
      {shape === 'Oval' && (
        <g {...STROKE}>
          <ellipse cx="32" cy="32" rx="16" ry="24" />
          <ellipse cx="32" cy="32" rx="8" ry="12" />
          <path d="M32 8v12M32 44v12M16 32h8M40 32h8" />
        </g>
      )}
      {shape === 'Pear' && (
        <g {...STROKE}>
          <path d="M32 8C40 20 48 30 48 40a16 16 0 0 1-32 0c0-10 8-20 16-32z" />
          <path d="M32 22c4 6 8 11 8 17a8 8 0 0 1-16 0c0-6 4-11 8-17zM32 8v14M32 48v8" />
        </g>
      )}
      {shape === 'Heart' && (
        <g {...STROKE}>
          <path d="M32 54C18 43 10 35 10 24a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 11-8 19-22 30z" />
          <path d="M32 21v33M20 28l12 8 12-8" />
        </g>
      )}
      {shape === 'Emerald' && (
        <g {...STROKE}>
          <path d="M22 8h20l8 8v32l-8 8H22l-8-8V16z" />
          <path d="M26 16h12l4 4v24l-4 4H26l-4-4V20z" />
        </g>
      )}
      {shape === 'Princess' && (
        <g {...STROKE}>
          <rect x="12" y="12" width="40" height="40" />
          <path d="M12 12l40 40M52 12L12 52" />
          <rect x="22" y="22" width="20" height="20" />
        </g>
      )}
      {shape === 'Radiant' && (
        <g {...STROKE}>
          <path d="M22 8h20l6 6v36l-6 6H22l-6-6V14z" />
          <path d="M16 14l16 18 16-18M16 50l16-18 16 18M22 8l10 24 10-24M22 56l10-24 10 24" />
        </g>
      )}
      {shape === 'Cushion' && (
        <g {...STROKE}>
          <rect x="11" y="11" width="42" height="42" rx="13" />
          <rect x="22" y="22" width="20" height="20" rx="5" />
          <path d="M15 15l7 7M49 15l-7 7M15 49l7-7M49 49l-7-7" />
        </g>
      )}
      {shape === 'Marquise' && (
        <g {...STROKE}>
          <path d="M32 6c12 10 16 18 16 26s-4 16-16 26C20 48 16 40 16 32s4-16 16-26z" />
          <path d="M32 20c5 5 7 8 7 12s-2 7-7 12c-5-5-7-8-7-12s2-7 7-12zM32 6v14M32 44v14" />
        </g>
      )}
      {shape === 'Asscher' && (
        <g {...STROKE}>
          <path d="M22 10h20l12 12v20L42 54H22L10 42V22z" />
          <path d="M25 18h14l7 7v14l-7 7H25l-7-7V25z" />
          <path d="M28 25h8l3 3v8l-3 3h-8l-3-3v-8z" />
        </g>
      )}
    </svg>
  );
}
