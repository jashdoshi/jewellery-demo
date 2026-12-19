/** Presentation: the family's story, from the client's brand-story form, until the owner writes her own in Shopify. The photograph fills the first screen; the generations follow as an editorial timeline. */
import Link from 'next/link';
import type { ReactElement } from 'react';

import { LINEAGE } from '@/features/home/content';

export function OurStory(): ReactElement {
  return (
    <article className="ah-story">
      <header className="ah-story-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/ah-heritage.webp"
          alt="A brass gold scale and a family ledger on an old shop counter."
          fetchPriority="high"
        />
        <div className="ah-story-hero-copy">
          <h1>Five generations of craft</h1>
          <p>
            From Rajasthan to Mumbai, one family of goldsmiths. Araaha is the
            path it takes next.
          </p>
        </div>
      </header>
      <ol className="ah-story-timeline">
        {LINEAGE.map((step): ReactElement => (
          <li key={step.name}>
            <p className="ah-story-when">{step.year}</p>
            <div>
              <h2>{step.name}</h2>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="ah-story-close">
        <p>
          When you buy something for yourself, or for someone you love, you
          should know you&rsquo;re worth it.
        </p>
        <div className="ah-story-actions">
          <Link className="ah-button" href="/collections/all">
            Shop the collection
          </Link>
          <Link className="ah-button ah-button--quiet" href="/custom">
            Start a custom piece
          </Link>
        </div>
      </section>
    </article>
  );
}
