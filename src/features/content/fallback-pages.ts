/**
 * Content layer: what the footer pages say until the owner writes them in Shopify (Online Store → Pages,
 * Settings → Policies). Shopify's version always wins. Nothing here states a policy term; those are the owner's to write.
 */

export interface FallbackPage {
  readonly title: string;
  /** Paragraphs, or `[heading, paragraph]` pairs for a sectioned page. */
  readonly sections: readonly { heading?: string; body: string }[];
}

export const FALLBACK_PAGES: Readonly<Record<string, FallbackPage>> = {
  'size-guide': {
    title: 'Size guide',
    sections: [
      {
        heading: 'Rings',
        body: 'Ring sizes on this site are Indian sizes. The easiest way to find yours is to measure the inside diameter of a ring that already fits the same finger, and send it to us on WhatsApp. We will tell you the size.',
      },
      {
        body: 'Measure at the end of the day, when fingers are a little larger, and choose the larger size if you fall between two.',
      },
      {
        heading: 'Bangles and bracelets',
        body: 'Message us the inside diameter of a bangle you wear often and we will match it.',
      },
    ],
  },
  'jewellery-care': {
    title: 'Jewellery care',
    sections: [
      {
        body: 'Put your jewellery on last, after perfume, lotion and hair spray, and take it off first.',
      },
      {
        body: 'Store each piece on its own, in its pouch or box, so harder stones do not scratch softer metal.',
      },
      {
        body: 'Clean gold and diamonds with warm water, a drop of mild soap and a soft brush, then dry with a lint-free cloth.',
      },
      {
        body: 'Silver darkens with air. A silver polishing cloth brings it back.',
      },
    ],
  },
  'grievance-officer': {
    title: 'Grievance officer',
    sections: [
      {
        body: 'The name and contact details of our grievance officer will be published here before launch. Until then, write to us through the contact page.',
      },
    ],
  },
};

export const POLICY_TITLES: Readonly<Record<string, string>> = {
  'privacy-policy': 'Privacy policy',
  'refund-policy': 'Returns and refunds',
  'shipping-policy': 'Shipping and returns',
  'terms-of-service': 'Terms of service',
};
