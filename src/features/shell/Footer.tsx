/** Presentation: the dark footer with the centred wordmark and three link columns. */
import Link from 'next/link';
import type { ReactElement } from 'react';

import { FOOTER_COLUMNS } from './nav';

export function Footer(): ReactElement {
  return (
    <footer className="ah-footer">
      <div className="ah-footer-brand">
        <p className="ah-footer-logo" aria-label="Araaha Jewels">
          <span className="ah-logo-name">araaha</span>
          <span className="ah-logo-sub">Jewels</span>
        </p>
        <p>A brand of Soni Ladhubhai Jewellers, Mumbai.</p>
      </div>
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
      <p className="ah-footer-legal">© 2027 Araaha Jewels</p>
    </footer>
  );
}
