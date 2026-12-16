/** Landing route: the Araaha Jewels homepage. The original emerald story stays in src/features/hero. */
import type { ReactElement } from 'react';

import { Home } from '@/features/home';

/** Renders the Araaha Jewels homepage. */
export default function HomePage(): ReactElement {
  return <Home />;
}
