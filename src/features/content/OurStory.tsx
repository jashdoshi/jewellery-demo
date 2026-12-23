/** Presentation: the family's story as short prose, until the owner writes her own in Shopify. The photograph fills the first screen; three paragraphs follow. */
import Link from 'next/link';
import type { ReactElement } from 'react';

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
          <p>From Rajasthan to Mumbai, one family of goldsmiths.</p>
        </div>
      </header>
      <div className="ah-story-prose">
        <p>
          Our family was making jewellery in Rajasthan before anyone thought to
          write it down. The craft has passed from hand to hand for five
          generations, each one teaching the next at the bench.
        </p>
        <p>
          In 1964, <strong>Ladhu Ramji Soni</strong>, the third generation,
          brought it to Mumbai. He made jewels for royal families and the first
          crown for the Shirdi Saibaba mandir. Soni Ladhubhai Jewellers, opened
          in 2000 and named for him, has since grown into two showrooms known
          for diamonds.
        </p>
        <p>
          Araaha is the fifth generation&rsquo;s step online. The name joins{' '}
          <em>raah</em>, the Hindi word for path, with <em>arha</em>, Sanskrit
          for worthy: the path this family takes next, and a reminder of what
          every piece is meant to say.
        </p>
      </div>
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
