/**
 * Content layer: the questions shown on the FAQ page and the homepage. The owner writes her own in Shopify as `faq`
 * metaobjects, and those always win; until then these stand in. Like fallback-pages.ts, they only repeat what the
 * site already says (hallmarking, certificates, the price breakup, the showroom) and state no policy term: returns
 * point to the policy page the owner writes.
 */
import { SHOWROOM } from '@/features/shell/nav';

/** One question. Shopify answers are the owner's rich text (HTML); the stand-ins are plain text. */
export type FaqEntry = {
  readonly question: string;
  readonly group: string;
} & (
  | { readonly format: 'text'; readonly answer: string }
  | { readonly format: 'html'; readonly answerHtml: string }
);

/** How many questions the homepage shows before "All questions". */
export const HOME_FAQ_COUNT = 6;

const text = (group: string, question: string, answer: string): FaqEntry => ({
  group,
  question,
  answer,
  format: 'text',
});

export const FALLBACK_FAQS: readonly FaqEntry[] = [
  text(
    'Buying',
    'Is the gold hallmarked?',
    'Yes. Every gold piece is hallmarked, and its purity, such as 18KT, is written on the product page.',
  ),
  text(
    'Buying',
    'Are lab-grown diamonds real diamonds?',
    'Yes. A lab-grown diamond is a real diamond, with the same crystal, hardness and fire as a mined one; it is grown rather than mined. A certified stone has its certificate number on the product page.',
  ),
  text(
    'Buying',
    'How is the price worked out?',
    'Line by line: the metal at the day’s rate for its weight, the making charges, the stones and 3% GST. Open “Price breakup” on any product page to see every line.',
  ),
  text(
    'Buying',
    'Why does the price change from day to day?',
    'Gold and silver rates move every day. Our prices follow them, and are updated twice a day.',
  ),
  text(
    'Orders',
    'How long will my order take?',
    'Each product page says whether the piece is ready to ship or made to order, and how many days a made-to-order piece takes.',
  ),
  text(
    'Orders',
    'Can I add a gift note?',
    'Yes. Write it in your bag. It reaches us with your order.',
  ),
  text(
    'Orders',
    'Do you deliver to my pincode?',
    'Enter your pincode under “Deliver to” on any product page to check.',
  ),
  text(
    'Orders',
    'Can I return or exchange a piece?',
    'Our returns and exchange terms are on the Shipping and returns page, linked at the foot of every page.',
  ),
  text(
    'Sizing and custom pieces',
    'How do I find my ring size?',
    'Ring sizes here are Indian sizes. Measure the inside diameter of a ring that fits the same finger and send it to us on WhatsApp, and we will tell you the size. The Size guide has more.',
  ),
  text(
    'Sizing and custom pieces',
    'Can you make a custom piece?',
    'Yes. Send us a photo or an idea from the Custom page, and our karigars will make it.',
  ),
  text(
    'Sizing and custom pieces',
    'Can I see the pieces in person?',
    `Yes, at our showroom: ${SHOWROOM.lines.join(', ')}.`,
  ),
];

/** A question the owner wrote in Shopify; its answer is her rich text. */
export function fromShopify(faq: {
  readonly question: string;
  readonly answer: string;
  readonly group: string;
}): FaqEntry {
  return {
    question: faq.question,
    group: faq.group,
    answerHtml: faq.answer,
    format: 'html',
  };
}

/** The owner's questions when she has written any, otherwise the stand-ins. */
export function faqsOrFallback(
  owned: readonly FaqEntry[],
): readonly FaqEntry[] {
  return owned.length ? owned : FALLBACK_FAQS;
}
