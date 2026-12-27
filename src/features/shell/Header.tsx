/** Presentation: the two-row header after the reference. Transparent over the film, solid once past it, on other pages, or while a menu is open. */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactElement, RefObject } from 'react';

import { useCart } from '@/features/commerce/use-cart';

import { NAV_LINKS, SHOP_MENU, SHOP_MENU_EXTRAS } from './nav';
import type { MenuPreview } from './nav';
import { useShell } from './shell-context';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function Icon({
  name,
}: {
  name: 'calendar' | 'search' | 'account' | 'bag' | 'menu' | 'close';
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
      {name === 'close' && <path d="M6 6l12 12M18 6L6 18" />}
    </svg>
  );
}

/** Watches the film's end so the header turns solid where the page content starts. */
interface HeaderProps {
  /** The bag button, so the add-to-bag moment knows where to fly. */
  readonly bagButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Header({ bagButtonRef }: HeaderProps): ReactElement {
  const pathname = usePathname();
  const [isSolid, setIsSolid] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  // The panel's photograph follows the pointer: each column and extra link shows its own.
  const [preview, setPreview] = useState<MenuPreview>(SHOP_MENU[0].preview);
  const { cart } = useCart();
  const { openBag, openSearch } = useShell();

  useEffect((): (() => void) => {
    const hero = document.querySelector<HTMLElement>('.ah-hero');
    function update(): void {
      // Pages without the hero film have content right under the header, so it is solid from the top.
      if (!hero) return setIsSolid(true);
      // Clear over the film, solid once the page below would scroll up under the nav.
      const headerHeight =
        document.querySelector('.ah-header')?.clientHeight ?? 0;
      setIsSolid(
        window.scrollY > hero.offsetTop + hero.offsetHeight - headerHeight,
      );
    }
    const firstId = requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return (): void => {
      cancelAnimationFrame(firstId);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname]);

  // Any navigation closes the menus.
  useEffect((): (() => void) => {
    const id = requestAnimationFrame((): void => {
      setIsMenuOpen(false);
      setIsMobileOpen(false);
    });
    return (): void => cancelAnimationFrame(id);
  }, [pathname]);

  const className = [
    'ah-header',
    (isSolid || isMenuOpen || isMobileOpen) && 'is-solid',
    isMenuOpen && 'is-open',
  ]
    .filter(Boolean)
    .join(' ');

  const bagLabel = `Bag, ${cart.count} ${cart.count === 1 ? 'item' : 'items'}`;
  const show = (next: MenuPreview | undefined) => (): void => {
    if (next) setPreview(next);
  };

  return (
    <header
      className={className}
      onMouseLeave={(): void => setIsMenuOpen(false)}
    >
      <div className="ah-header-top">
        <div className="ah-header-left">
          <button
            type="button"
            className="ah-header-menu"
            aria-label={isMobileOpen ? 'Close menu' : 'Menu'}
            aria-expanded={isMobileOpen}
            aria-controls="ah-mobile-menu"
            onClick={(): void => setIsMobileOpen((open) => !open)}
          >
            <Icon name={isMobileOpen ? 'close' : 'menu'} />
          </button>
          <Link className="ah-logo" href="/" aria-label="Araaha Jewels home">
            <span className="ah-logo-name">araaha</span>
            <span className="ah-logo-sub">Jewels</span>
          </Link>
        </div>
        <nav className="ah-nav" aria-label="Main navigation">
          {NAV_LINKS.map((item): ReactElement =>
            item.menu ? (
              <Link
                key={item.label}
                href={item.href}
                aria-expanded={isMenuOpen}
                className={isMenuOpen ? 'is-active' : undefined}
                onMouseEnter={(): void => setIsMenuOpen(true)}
                onFocus={(): void => setIsMenuOpen(true)}
              >
                <span>{item.label}</span>
              </Link>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className={pathname === item.href ? 'is-active' : undefined}
                onMouseEnter={(): void => setIsMenuOpen(false)}
              >
                <span>{item.label}</span>
              </Link>
            ),
          )}
        </nav>
        <div className="ah-header-right">
          <button type="button" aria-label="Search" onClick={openSearch}>
            <Icon name="search" />
          </button>
          <Link
            href="/account"
            aria-label="Account"
            className="ah-header-account ah-header-icon"
          >
            <Icon name="account" />
          </Link>
          <button
            type="button"
            ref={bagButtonRef}
            aria-label={bagLabel}
            className="ah-header-bag"
            onClick={openBag}
          >
            <Icon name="bag" />
            {cart.count > 0 && (
              <span className="ah-bag-count" aria-hidden="true">
                {cart.count}
              </span>
            )}
          </button>
        </div>
      </div>
      <div className="ah-mega" hidden={!isMenuOpen}>
        {SHOP_MENU.map((group): ReactElement => (
          <div
            key={group.title}
            className="ah-mega-column"
            onMouseEnter={show(group.preview)}
            onFocus={show(group.preview)}
          >
            <Link className="ah-mega-title" href={group.href}>
              {group.title}
            </Link>
            {group.links.map((item): ReactElement => (
              <Link key={item.label} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
        ))}
        <div className="ah-mega-column ah-mega-extras">
          {SHOP_MENU_EXTRAS.map((item): ReactElement => (
            <Link
              key={item.label}
              href={item.href}
              onMouseEnter={show(item.preview)}
              onFocus={show(item.preview)}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <Link className="ah-mega-feature" href={preview.href}>
          {/* Every preview is stacked and cross-faded, so a hover never waits for an image to load. */}
          {[
            ...SHOP_MENU.map((group) => group.preview),
            ...SHOP_MENU_EXTRAS.flatMap((item) =>
              item.preview ? [item.preview] : [],
            ),
          ].map((item): ReactElement => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.image}
              src={item.image}
              alt=""
              // Lazy: the panel is hidden until opened, and never shown on phones, so they never download these.
              loading="lazy"
              className={item.image === preview.image ? 'is-shown' : undefined}
            />
          ))}
          <span key={preview.label}>{preview.label}</span>
        </Link>
      </div>
      <nav
        id="ah-mobile-menu"
        className="ah-mobile-menu"
        aria-label="Menu"
        hidden={!isMobileOpen}
      >
        {SHOP_MENU.map((group): ReactElement => (
          <details key={group.title}>
            <summary>{group.title}</summary>
            {group.links.map((item): ReactElement => (
              <Link key={item.label} href={item.href}>
                {item.label}
              </Link>
            ))}
          </details>
        ))}
        {[
          ...SHOP_MENU_EXTRAS,
          { label: 'Our story', href: '/pages/our-story' },
          { label: 'Account', href: '/account' },
          { label: 'Wishlist', href: '/wishlist' },
        ].map((item): ReactElement => (
          <Link
            key={item.label}
            className="ah-mobile-menu-link"
            href={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
