/** Wishlist route. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { SiteShell } from '@/features/shell/SiteShell';
import { WishlistView } from '@/features/shop/WishlistView';

export const metadata: Metadata = {
  title: 'Wishlist · Araaha Jewels',
  robots: { index: false },
};

export default function WishlistPage(): ReactElement {
  return (
    <SiteShell>
      <WishlistView />
    </SiteShell>
  );
}
