/** Custom route: send the workshop a photo or an idea. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { CustomPieceForm } from '@/features/forms/Forms';
import { SiteShell } from '@/features/shell/SiteShell';

export const metadata: Metadata = {
  title: 'A custom piece · Araaha Jewels',
  description: 'Send us a photo or an idea. Our karigars will make it.',
};

export default function CustomPage(): ReactElement {
  return (
    <SiteShell>
      <div className="ah-split-page">
        <figure className="ah-split-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/ah-loose.webp"
            alt="Loose lab-grown diamonds in several cuts on diamond paper, with tweezers and a loupe."
          />
        </figure>
        <div className="ah-split-copy">
          <h1>Have something in mind?</h1>
          <p className="ah-content-lede">
            Send us a photo or an idea. Our karigars will make it.
          </p>
          <CustomPieceForm />
        </div>
      </div>
    </SiteShell>
  );
}
