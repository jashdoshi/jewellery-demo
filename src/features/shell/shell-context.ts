/** UI adapter: lets any component open the bag or the search panel that the shell owns. */
'use client';

import { createContext, useContext } from 'react';

export interface ShellControls {
  readonly openBag: () => void;
  readonly openSearch: () => void;
}

export const ShellContext = createContext<ShellControls>({
  openBag: () => undefined,
  openSearch: () => undefined,
});

export function useShell(): ShellControls {
  return useContext(ShellContext);
}
