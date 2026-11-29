/** Product route: displays the configurable Arc Band and demo INR estimate. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { ProductPage } from '@/features/product';

export const metadata: Metadata = {
  title: 'The Arc Band — Jems N Jewels',
  description:
    'Choose your gold purity, colour and ring size. Explore a transparent, itemised demo price in INR.',
};

/** Renders the single product page. */
export default function ArcBandPage(): ReactElement {
  return <ProductPage />;
}
