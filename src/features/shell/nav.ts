/** Content layer: every navigation destination, so the header, menu and footer point at real pages. */

export function slug(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const collectionHref = (handle: string): string =>
  `/collections/${handle}`;

/** The header row. `menu` opens the full-width shop panel. */
export const NAV_LINKS = [
  { label: 'Shop', href: '/collections/all', menu: true },
  { label: 'Gold', href: '/collections/gold', menu: false },
  { label: 'Silver', href: '/collections/silver', menu: false },
  { label: 'Lab-grown', href: '/collections/lab-grown', menu: false },
  { label: 'Custom', href: '/custom', menu: false },
  { label: 'About', href: '/pages/our-story', menu: false },
] as const;

/** The photograph the shop panel shows for whatever is hovered. */
export interface MenuPreview {
  readonly image: string;
  readonly label: string;
  readonly href: string;
}

export interface MenuLink {
  readonly label: string;
  readonly href: string;
  readonly preview?: MenuPreview;
}

const link = (label: string, handle = slug(label)): MenuLink => ({
  label,
  href: collectionHref(handle),
});

const withPreview = (item: MenuLink, image: string): MenuLink => ({
  ...item,
  preview: { image, label: item.label, href: item.href },
});

export interface MenuColumn {
  readonly title: string;
  readonly href: string;
  readonly preview: MenuPreview;
  readonly links: readonly MenuLink[];
}

const column = (
  title: string,
  handle: string,
  image: string,
  links: readonly MenuLink[],
): MenuColumn => ({
  title,
  href: collectionHref(handle),
  preview: { image, label: title, href: collectionHref(handle) },
  links,
});

/** The shop panel: one column per family. Each link is a Shopify collection with the same handle. */
export const SHOP_MENU: readonly MenuColumn[] = [
  column('Rings', 'rings', '/images/ah-rings.webp', [
    link('Bands'),
    link('Solitaires'),
    link('Stackables'),
    link('All rings', 'rings'),
  ]),
  column('Earrings', 'earrings', '/images/ah-earrings.webp', [
    link('Studs'),
    link('Drops'),
    link('Hoops'),
    link('All earrings', 'earrings'),
  ]),
  column('Wristwear', 'wristwear', '/images/ah-bangles.webp', [
    link('Chains'),
    link('Cuffs'),
    link('Tennis'),
    link('Bangles'),
    link('All wristwear', 'wristwear'),
  ]),
  column('Necklaces', 'necklaces', '/images/ah-pendants.webp', [
    link('Pendants'),
    link('Fine chains'),
    link('Layered chains'),
    link('All necklaces', 'necklaces'),
  ]),
];

export const SHOP_MENU_EXTRAS: readonly MenuLink[] = [
  withPreview(link('Gold'), '/images/arc-band-yellow.webp'),
  withPreview(link('Silver'), '/images/arc-band-white.webp'),
  withPreview(link('Lab-grown diamonds', 'lab-grown'), '/images/ah-loose.webp'),
  withPreview(
    { label: 'Custom pieces', href: '/custom' },
    '/images/ah-karigar.webp',
  ),
];

/** Footer link columns. The footer grid lays out one column per entry. */
export const FOOTER_COLUMNS: readonly {
  title: string;
  links: readonly MenuLink[];
}[] = [
  {
    title: 'Jewellery',
    links: [
      link('Rings'),
      link('Earrings'),
      link('Necklaces'),
      link('Wristwear'),
      link('All jewellery', 'all'),
    ],
  },
  {
    title: 'Shop',
    links: [
      link('Gold'),
      link('Silver'),
      link('Lab-grown diamonds', 'lab-grown'),
      link('Gifts'),
      { label: 'Custom pieces', href: '/custom' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Size guide', href: '/pages/size-guide' },
      { label: 'Jewellery care', href: '/pages/jewellery-care' },
      { label: 'Shipping and returns', href: '/policies/shipping-policy' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our story', href: '/pages/our-story' },
      { label: 'My account', href: '/account' },
      { label: 'Wishlist', href: '/wishlist' },
      { label: 'Privacy', href: '/policies/privacy-policy' },
      { label: 'Terms', href: '/policies/terms-of-service' },
      { label: 'Grievance officer', href: '/pages/grievance-officer' },
    ],
  },
];

/** The showroom, shown in the footer. Lines break where the address reads naturally on a card. */
export const SHOWROOM = {
  lines: [
    'Shop No. 3, 175 Manekia Building',
    'Jail Road (E), Dongri',
    'Mumbai 400009',
  ],
  mapsHref:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(
      'Shop No. 3, 175 Manekia Building, Jail Road (E), Dongri, Mumbai 400009',
    ),
} as const;
