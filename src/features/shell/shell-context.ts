/** UI adapter: lets any component open the bag or the search panel, or play the add-to-bag moment, that the shell owns. */
'use client';

import { createContext, useContext } from 'react';

import type { BagFlightRun } from './BagFlight';

export interface ShellControls {
  readonly openBag: () => void;
  readonly openSearch: () => void;
  /** Flies the given product photo into a box and on to the bag icon. Pass null to play the box alone. */
  readonly flyToBag: (source: HTMLImageElement | null) => BagFlightRun;
}

export const ShellContext = createContext<ShellControls>({
  openBag: () => undefined,
  openSearch: () => undefined,
  flyToBag: () => ({ finished: Promise.resolve(), cancel: () => undefined }),
});

export function useShell(): ShellControls {
  return useContext(ShellContext);
}
