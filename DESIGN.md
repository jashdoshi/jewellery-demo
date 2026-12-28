# JEMS N JEWELS

Reference: supplied 6.109-second video. The website inside the laptop is the implementation target.

- Light ivory page (#fffdf9), beige kept for one or two bands, near-black type, deep red (#8c111c) footer and primary buttons, berry for the wordmark only, richly refracting emerald and reflective yellow gold.
- Two typefaces in six styles (display, title, subtitle, label, body, small), all set in `src/features/shell/type.css`, one voice each. Newsreader, light and in sentence case, names things: headings and the names on cards and tiles (chosen as the nearest free match to the Apris headings on houseofquadri.com). Jost in letter-spaced capitals is for what is pressed or used to navigate: buttons, menus, form legends, shape names. Plain Jost is for what is read: descriptions, prices, product names on tiles. Bodoni Moda is for the araaha wordmark only.
- Thin 80px desktop header, centered wordmark, collection links to the left, functional information menu to the right.
- One pinned viewport spans the stone, setting, necklace and worn portrait phases.
- Generous negative space and soft ground shadow; no cards or decorative gradients.
- Responsive height based on the small viewport, capped pixel density, shared chain-link geometry.
- Reduced motion uses a static final portrait and normal document flow.

- The logo screen (`src/features/shell/ScreenCurtain.tsx`): the berry wordmark alone on the ivory page. Every full page load opens on it for about a second, and it covers each change of page: it fades in on the tap, holds at least half a second and fades to the new page. Back and forward show it at once. Same-page changes (filters, sort), new tabs and the owner's /admin are left alone, and it lifts by itself after six seconds if a page never arrives.

- Product page: large sticky ring photograph beside a white configurator; square option buttons, discreet metal swatches and a ruled, itemised INR price breakdown.

The hero now seats the emerald before revealing the chain. The chain grows symmetrically from the bail along a fixed, collision-free path; the entire necklace shares one transform during the pullback. Scroll damping is independent of display refresh rate. The rendered pendant aligns to the photographed pendant before a coordinated crossfade.

- Footer, after kinnstudio.com: flat red, links on the right, a giant tone-on-tone "araaha" shown whole. The letters are filled with micro-engraving that a gold loupe makes readable; it follows the pointer, on desktop only.
- Homepage photos (`public/images/home/`): no faces. Category tiles show the pieces worn. In the shop grid each product shows on its own on a pale grey backdrop (rgb 222 220 218) and fades to it worn on hover (mouse only). Other sections show pieces in real settings: velvet box on terracotta, rope spools, arms on a teak chair. Generated with Higgsfield as stand-ins until the shop photographs its own pieces.
- Fields: one underline, no box. Label above, words on a hairline (--line-control, 3.5:1); on focus a 2px crimson line draws across from the left and stands in for the focus ring. Errors turn the line crimson with the message in words below. Applies to every text field, select, search and the pincode row.
- Checkout (`/checkout`): a preview until Shopify is connected, after the Hermès checkout. Three steps on one hairline (Bag, Details, Confirmation), the order on the left and a side column with the gift note, the showroom and the four promises. It takes no payment and sends no order; details stay in the tab's session storage. The bag's Checkout button opens it only while the shop is not live; once live it goes to Shopify's checkout as before. No delivery, return or packaging promises until the client confirms them.
- The gift box (homepage, after lab-grown): one overhead photograph of two crimson velvet boxes on Makrana marble under a jali shadow, one closed with the araaha wordmark in gold foil and one open with the earrings, and the note the shopper types appears on the card in the open lid. The note waits in the browser, is shown again in the bag, and reaches the order as the cart's gift message. No gifting promises (wrap, handwritten card, no price in the box) until the client confirms them. Araaha has no box yet; the photograph is a generated stand-in, made from the client's own logo mockup.
- The Araaha promise: one quiet centred row, four line icons over short labels (hallmarked gold, certified stones, itemised pricing, until you're happy). No other claims until the client confirms them.
- Shop pages, after jessicamccormack.com: centred title, plain-text controls, 3:4 tiles with centred name and price, wide row gaps, and short silent films that link to other pages. `src/features/shop/film-layout.ts` decides where the films go.
