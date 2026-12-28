/**
 * Domain: when the ivory logo screen covers the site. It opens every full page load (the intro) and covers each
 * change of page: a click on a link to another path on this site, a step back or forward, or a navigation started in
 * code (search, checkout). A change of query alone (filters, sort) is not a new page. Pure, so it is tested without
 * a browser.
 */

export const SCREEN_CURTAIN = {
  /** On a full page load the logo holds this long on the ivory screen before the screen fades... */
  introHoldMs: 650,
  /** ...over this long, so the intro is done in about a second. */
  introFadeMs: 450,
  /**
   * Between pages, the screen fades in over the old page this fast: a page fetched ahead arrives about 75ms after the
   * tap, by when the screen is nearly opaque, so the swap stays hidden. Back and forward show at once instead
   * (ScreenCurtain.tsx), because the browser puts the earlier page up in the same moment.
   */
  coverFadeMs: 150,
  /** It stays at least this long from the tap, so the logo registers rather than flickers on a fast page. */
  minCoverMs: 500,
  /** Then it fades to the new page over this long. */
  revealFadeMs: 380,
  /** If the new page has not arrived by then (a failed request), the screen lifts anyway: the site is never stuck. */
  failsafeMs: 6_000,
} as const;

/** Fired on window, with the destination as its detail, by navigations that start in code rather than from a link. */
export const SCREEN_CHANGE_EVENT = 'ah:screen-change';

/** Paths the screen leaves alone: the owner's tools are not part of the storefront. */
const UNCURTAINED_PREFIXES: readonly string[] = ['/admin'];

/** The parts of a click on a link that decide whether this page handles it, as opposed to a new tab or a download. */
export interface LinkClick {
  readonly button: number;
  readonly hasModifier: boolean;
  readonly target: string;
  readonly isDownload: boolean;
}

/** A plain left click that opens the link in this tab; anything else (new tab, download) leaves this page as it is. */
export function isPlainClick(click: LinkClick): boolean {
  const opensHere = click.target === '' || click.target === '_self';
  return (
    click.button === 0 && !click.hasModifier && opensHere && !click.isDownload
  );
}

/** One spelling per path, so `/faq/` and `/faq` are the same page. */
export function normalisePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

/** Whether the screen belongs on this path at all. */
export function isCurtained(pathname: string): boolean {
  const path = normalisePath(pathname);
  return !UNCURTAINED_PREFIXES.some(
    (prefix): boolean => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/**
 * Whether going to `destination` (absolute, or relative to `current`) changes page: same site, another path.
 *
 * @example isScreenChange('/faq', 'https://araaha.in/') // true
 * @example isScreenChange('/collections/all?sort=new', 'https://araaha.in/collections/all') // false
 */
export function isScreenChange(destination: string, current: string): boolean {
  let from: URL;
  let to: URL;
  try {
    from = new URL(current);
    to = new URL(destination, from);
  } catch {
    // An href the browser cannot resolve navigates nowhere, so there is nothing to cover.
    return false;
  }
  const isWeb = to.protocol === 'http:' || to.protocol === 'https:';
  return (
    isWeb &&
    to.origin === from.origin &&
    normalisePath(to.pathname) !== normalisePath(from.pathname) &&
    isCurtained(from.pathname) &&
    isCurtained(to.pathname)
  );
}

/** How much longer the screen must stay, given when it started covering, so it is up for at least `minCoverMs`. */
export function remainingCoverMs(startedAtMs: number, nowMs: number): number {
  return Math.max(0, SCREEN_CURTAIN.minCoverMs - (nowMs - startedAtMs));
}
