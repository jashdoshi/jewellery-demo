/** Presentation: the frame every page shares: fonts, header, footer, the bag drawer and the search panel. */
'use client';

import { useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { BagDrawer } from './BagDrawer';
import { BagFlight } from './BagFlight';
import type { BagFlightHandle } from './BagFlight';
import { sans, serif, wordmark } from './fonts';
import { Footer } from './Footer';
import { Header } from './Header';
import { SearchPanel } from './SearchPanel';
import { ShellContext } from './shell-context';
import '../home/home.css';
import './shop.css';
import '../shop/listing.css';
import './footer.css';
import './bag-flight.css';
import './type.css';

export function SiteShell({
  children,
  flush = false,
}: {
  children: ReactNode;
  flush?: boolean;
}): ReactElement {
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const flightRef = useRef<BagFlightHandle>(null);
  const bagButtonRef = useRef<HTMLButtonElement>(null);
  const controls = useMemo(
    () => ({
      openBag: () => setBagOpen(true),
      openSearch: () => setSearchOpen(true),
      flyToBag: (source: HTMLImageElement | null) =>
        flightRef.current?.play(source) ?? {
          finished: Promise.resolve(),
          cancel: () => undefined,
        },
    }),
    [],
  );
  return (
    <ShellContext.Provider value={controls}>
      <div
        className={`ah ${wordmark.variable} ${sans.variable} ${serif.variable}`}
      >
        <a className="ah-skip" href="#main">
          Skip to content
        </a>
        <Header bagButtonRef={bagButtonRef} />
        {/* Pages without the film start below the fixed header. */}
        <main id="main" className={flush ? undefined : 'ah-page'}>
          {children}
        </main>
        <Footer />
        <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
        <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />
        <BagFlight ref={flightRef} bagButtonRef={bagButtonRef} />
      </div>
    </ShellContext.Provider>
  );
}
