/** Application shell: provides metadata and global visual tokens. */
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'Araaha Jewels | Fine jewellery, five generations in the making',
  description:
    'Gold, silver and lab-grown diamond jewellery from the house of Soni Ladhubhai Jewellers, Mumbai. Hallmarked, certified and priced line by line.',
};

/** Wraps every route in the semantic document shell. */
export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
