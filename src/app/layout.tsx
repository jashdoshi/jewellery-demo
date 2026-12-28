/** Application shell: provides metadata, link previews, analytics, global visual tokens and the logo screen between pages. */
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';

import { Analytics } from '@/features/commerce/AnalyticsScripts';
import { ScreenCurtain } from '@/features/shell/ScreenCurtain';

import './globals.css';

const TITLE = 'Araaha Jewels | Fine jewellery, five generations in the making';
const DESCRIPTION =
  'Gold, silver and lab-grown diamond jewellery from the house of Soni Ladhubhai Jewellers, Mumbai. Hallmarked, certified and priced line by line.';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000',
  ),
  title: TITLE,
  description: DESCRIPTION,
  // WhatsApp and Instagram read Open Graph; a 1200×630 JPEG previews reliably in both.
  openGraph: {
    type: 'website',
    siteName: 'Araaha Jewels',
    locale: 'en_IN',
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: '/og.jpg',
        width: 1200,
        height: 630,
        alt: 'A gold oval pendant setting beside a lab-grown diamond',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/og.jpg'],
  },
};

/** Wraps every route in the semantic document shell. */
export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <html lang="en">
      <body>
        <ScreenCurtain />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
