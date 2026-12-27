/** Checkout route: the preview checkout until Shopify is connected. Never indexed. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { CheckoutView } from '@/features/checkout/CheckoutView';

export const metadata: Metadata = {
  title: 'Checkout · Araaha Jewels',
  robots: { index: false, follow: false },
};

export default function CheckoutPage(): ReactElement {
  return <CheckoutView />;
}
