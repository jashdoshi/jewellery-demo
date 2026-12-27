/** Content layer: the short silent films between products. Each links to another page. */

export interface ShopFilm {
  readonly video: string;
  /** A 720p encode for phones, about a third of the size; the tile is never wider than the screen there. */
  readonly phoneVideo: string;
  readonly poster: string;
  readonly title: string;
  readonly action: string;
  readonly href: string;
  /** Which part stays in view when the frame is wider than the film. */
  readonly focus: string;
}

const film = (
  name: string,
  details: Omit<ShopFilm, 'video' | 'phoneVideo' | 'poster'>,
): ShopFilm => ({
  video: `/films/${name}.mp4`,
  phoneVideo: `/films/${name}-phone.mp4`,
  poster: `/films/${name}.jpg`,
  ...details,
});

const GRID_FILMS: readonly ShopFilm[] = [
  film('fire', {
    title: 'Lab-grown diamonds',
    action: 'Explore now',
    href: '/collections/lab-grown',
    focus: 'center',
  }),
  film('worn', {
    title: 'Necklaces',
    action: 'Discover the collection',
    href: '/collections/necklaces',
    focus: 'center bottom',
  }),
];

export const CLOSING_FILM: ShopFilm = film('drawn', {
  title: 'Drawn from gold, by hand',
  action: 'Start a custom piece',
  href: '/custom',
  focus: 'center 70%',
});

/** The films for one collection; never one that links to the page it is on. */
export const filmsFor = (collection: string): readonly ShopFilm[] =>
  GRID_FILMS.filter(
    (item): boolean => item.href !== `/collections/${collection}`,
  );
