/** Account route. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { SiteShell } from '@/features/shell/SiteShell';
import { AccountView } from '@/features/shop/AccountView';

export const metadata: Metadata = {
  title: 'Your account · Araaha Jewels',
  robots: { index: false },
};

export default function AccountPage(): ReactElement {
  return (
    <SiteShell>
      <AccountView />
    </SiteShell>
  );
}
