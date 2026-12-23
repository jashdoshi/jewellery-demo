/** Domain layer: where short films sit between the products in a shop grid four columns wide. */

const COLUMNS = 4;
/** A film two rows tall leaves four product places beside it; three filled ones still look intended. */
const FEWEST_BESIDE_TALL = 3;

export type FilmShape = 'tall' | 'half' | 'band';

export type GridCell<Film> =
  | { readonly kind: 'product'; readonly index: number }
  | {
      readonly kind: 'film';
      readonly film: Film;
      readonly shape: FilmShape;
      readonly side: 'left' | 'right';
    };

/**
 * Lays out a page of products: a full row, then a film with products beside it, and so on. A
 * full-width film closes the page.
 *
 * @param count How many products there are.
 * @param films Films to place between products, used once each.
 * @param closing The film across the end, or null for none.
 */
export function layoutGrid<Film>(
  count: number,
  films: readonly Film[],
  closing: Film | null,
): GridCell<Film>[] {
  const cells: GridCell<Film>[] = [];
  let index = 0;
  const addProducts = (most: number): void => {
    for (const end = Math.min(count, index + most); index < end; index += 1)
      cells.push({ kind: 'product', index });
  };

  films.forEach((film, order): void => {
    addProducts(COLUMNS);
    const left = count - index;
    // One or two products alone: the film finishes their row.
    const isShortPage = order === 0 && count > 0 && count <= COLUMNS / 2;
    if (!left && !isShortPage) return;
    cells.push({
      kind: 'film',
      film,
      shape: left >= FEWEST_BESIDE_TALL ? 'tall' : 'half',
      side: isShortPage || order % 2 ? 'right' : 'left',
    });
    addProducts(COLUMNS);
  });
  addProducts(count);
  if (closing)
    cells.push({ kind: 'film', film: closing, shape: 'band', side: 'left' });
  return cells;
}
