/**
 * Domain: the short label a product tile shows over its photo, such as "Most loved" or "New". The owner sets it in
 * Shopify by tagging the product `label:Most loved`; the words after the colon are shown as she wrote them.
 */

export const LABEL_TAG_PREFIX = 'label:';

/**
 * The product's label, from its tags.
 *
 * @param tags - the product's Shopify tags
 * @returns the first non-empty `label:` tag's words, or null when the product has none
 * @example productLabel(['rings', 'label:Most loved']) // 'Most loved'
 */
export function productLabel(tags: readonly string[]): string | null {
  for (const tag of tags) {
    if (!tag.toLowerCase().startsWith(LABEL_TAG_PREFIX)) continue;
    const words = tag.slice(LABEL_TAG_PREFIX.length).trim();
    if (words) return words;
  }
  return null;
}
