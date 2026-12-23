/** Domain: how a price breakup names the metal line, shared by the product page and the homepage bill. */

/**
 * Names the metal as jewellers print it: purity, then colour for gold ("18KT yellow gold"), or the
 * metal alone for silver and platinum. Falls back to "Metal" when the piece has no metal recorded.
 *
 * @example metalLabel('gold', '18KT', 'yellow') // '18KT yellow gold'
 */
export function metalLabel(
  metal: string | undefined,
  purity: string,
  colour: string,
): string {
  if (!metal) return 'Metal';
  const name = metal === 'gold' ? `${colour} gold` : metal;
  return `${purity} ${name}`.replace(/\s+/g, ' ').trim();
}
