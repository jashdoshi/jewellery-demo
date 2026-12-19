/** Owner route: the password-protected pricing panel. Kept out of search and separate from the storefront design. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { AdminLogin, AdminPanel } from '@/features/admin';
import { isAdmin } from '@/server/admin-auth';

export const metadata: Metadata = {
  title: 'Pricing panel · Araaha',
  robots: { index: false, follow: false },
};

export default async function AdminPage(): Promise<ReactElement> {
  const signedIn = await isAdmin().catch((): boolean => false);
  return signedIn ? <AdminPanel /> : <AdminLogin />;
}
