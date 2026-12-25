/** Presentation: the red footer. The house and its links, above the giant wordmark and its loupe. */
import Link from 'next/link';
import type { ReactElement } from 'react';

import { Loupe } from './Loupe';
import { FOOTER_COLUMNS, SHOWROOM } from './nav';

export function Footer(): ReactElement {
  return (
    <footer className="ah-footer">
      <div className="ah-footer-top">
        <div className="ah-footer-house">
          <h2>Worthy of every milestone</h2>
          <p>Araaha is a brand of Soni Ladhubhai Jewellers, Mumbai.</p>
          <address className="ah-footer-address">
            <a href={SHOWROOM.mapsHref} target="_blank" rel="noreferrer">
              {SHOWROOM.lines.map((line): ReactElement => (
                <span key={line}>{line}</span>
              ))}
            </a>
          </address>
          <Link className="ah-footer-start" href="/custom">
            Start a custom piece
            <svg viewBox="0 0 10 16" width="8" height="13" aria-hidden="true">
              <path d="M1.5 1.5 8 8l-6.5 6.5" />
            </svg>
          </Link>
        </div>
        <nav aria-label="Footer">
          {FOOTER_COLUMNS.map((column): ReactElement => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              {column.links.map((item): ReactElement => (
                <Link key={item.label} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <Loupe />
      <p className="ah-footer-legal" suppressHydrationWarning>
        © {new Date().getFullYear()} Araaha Jewels
      </p>
    </footer>
  );
}
