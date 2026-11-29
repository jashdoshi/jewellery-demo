/** Landing route: composes the jewellery narrative through its public feature API. */
import type { ReactElement } from 'react';

import { Hero } from '@/features/hero';

/** Renders the ATELIER ÉLAN landing page. */
export default function HomePage(): ReactElement {
  return <Hero />;
}
