/** Application shell: provides metadata and global visual tokens. */
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'JEMS N JEWELS — From Stone to Signature',
  description:
    'An emerald, transformed. Discover a scroll-driven journey from loose gemstone to a signature gold necklace.',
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
