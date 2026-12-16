/** Presentation: the two-row header after the reference. Transparent over the film, solid once past it or while the shop panel is open. */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import { NAV_LINKS, SHOP_MENU, SHOP_MENU_EXTRAS } from './content';

const PRODUCT_HREF = '/products/arc-band';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function Icon({
  name,
}: {
  name: 'calendar' | 'search' | 'account' | 'bag' | 'menu';
}): ReactElement {
  const size = name === 'calendar' ? 17 : 22;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      {...STROKE}
    >
      {name === 'calendar' && (
        <>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M4 10h16M9 3v4M15 3v4" />
        </>
      )}
      {name === 'search' && (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </>
      )}
      {name === 'account' && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </>
      )}
      {name === 'bag' && (
        <>
          <path d="M3 4h2.5l2.2 11h11l2.3-8H7" />
          <circle cx="9.5" cy="19.5" r="1.3" />
          <circle cx="17.5" cy="19.5" r="1.3" />
        </>
      )}
      {name === 'menu' && <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

/** Watches the film's end so the header turns solid where the page content starts. */
export function Header(): ReactElement {
  const [isSolid, setIsSolid] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect((): (() => void) => {
    const film = document.querySelector<HTMLElement>('.ah-film');
    function update(): void {
      const end = film
        ? film.offsetTop + film.offsetHeight - window.innerHeight
        : 0;
      setIsSolid(window.scrollY > Math.max(0, end));
    }
    const firstId = requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return (): void => {
      cancelAnimationFrame(firstId);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const className = [
    'ah-header',
    (isSolid || isMenuOpen) && 'is-solid',
    isMenuOpen && 'is-open',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header
      className={className}
      onMouseLeave={(): void => setIsMenuOpen(false)}
    >
      <div className="ah-header-top">
        <div className="ah-header-left">
          <button type="button" className="ah-header-menu" aria-label="Menu">
            <Icon name="menu" />
          </button>
          <a className="ah-header-small" href="#custom">
            <Icon name="calendar" />
            <span>custom</span>
          </a>
          <a className="ah-header-small" href="#lab-grown">
            lab-grown
          </a>
        </div>
        <a className="ah-logo" href="#main" aria-label="Araaha Jewels home">
          Araaha
        </a>
        <div className="ah-header-right">
          <a className="ah-header-small ah-header-about" href="#everyday">
            about
          </a>
          <button type="button" aria-label="Search">
            <Icon name="search" />
          </button>
          <button
            type="button"
            aria-label="Account"
            className="ah-header-account"
          >
            <Icon name="account" />
          </button>
          <button type="button" aria-label="Bag, 0 items">
            <Icon name="bag" />
          </button>
        </div>
      </div>
      <nav className="ah-nav" aria-label="Main navigation">
        {NAV_LINKS.map((link): ReactElement =>
          link.menu ? (
            <a
              key={link.label}
              href={link.href}
              aria-expanded={isMenuOpen}
              className={isMenuOpen ? 'is-active' : undefined}
              onMouseEnter={(): void => setIsMenuOpen(true)}
              onFocus={(): void => setIsMenuOpen(true)}
            >
              <span>{link.label}</span>
            </a>
          ) : (
            <a
              key={link.label}
              href={link.href}
              onMouseEnter={(): void => setIsMenuOpen(false)}
            >
              <span>{link.label}</span>
            </a>
          ),
        )}
      </nav>
      <div className="ah-mega" hidden={!isMenuOpen}>
        {SHOP_MENU.map((column): ReactElement => (
          <div key={column.title} className="ah-mega-column">
            <p className="ah-mega-title">{column.title}</p>
            {column.links.map((item): ReactElement => (
              <Link key={item} href={PRODUCT_HREF}>
                {item}
              </Link>
            ))}
          </div>
        ))}
        <div className="ah-mega-column ah-mega-extras">
          {SHOP_MENU_EXTRAS.map((item): ReactElement => (
            <Link key={item} href={PRODUCT_HREF}>
              {item}
            </Link>
          ))}
        </div>
        <Link className="ah-mega-feature" href={PRODUCT_HREF}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/ah-rings.webp" alt="" />
          <span>Rings</span>
        </Link>
      </div>
    </header>
  );
}
