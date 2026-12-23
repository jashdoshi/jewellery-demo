/** Presentation: the frame every page shares: fonts, header, footer, the bag drawer and the search panel. */
'use client';

import { useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { BagDrawer } from './BagDrawer';
import { sans, wordmark } from './fonts';
import { Footer } from './Footer';
import { Header } from './Header';
import { SearchPanel } from './SearchPanel';
import { ShellContext } from './shell-context';
import '../home/home.css';
import './shop.css';
import '../shop/listing.css';
import './footer.css';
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
  const controls = useMemo(
    () => ({
      openBag: () => setBagOpen(true),
      openSearch: () => setSearchOpen(true),
    }),
    [],
  );
  return (
    <ShellContext.Provider value={controls}>
      <div className={`ah ${wordmark.variable} ${sans.variable}`}>
        <a className="ah-skip" href="#main">
          Skip to content
        </a>
        <Header />
        {/* Pages without the film start below the fixed header. */}
        <main id="main" className={flush ? undefined : 'ah-page'}>
          {children}
        </main>
        <Footer />
        <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
        <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </ShellContext.Provider>
  );
}
