# Commerce backend

Shopify holds products, carts, checkout, customers, orders, coupons and gift cards. This app is the
front end plus the custom work Shopify cannot do: live metal pricing, the owner's pricing panel,
WhatsApp messages, invoices, Shiprocket, part payments, loyalty points and reminders. A small Neon
Postgres database keeps rates, rate history, overrides, settings and loyalty points.

The storefront UI is not wired to any of this yet. Everything below is reachable through
`/api/*` routes and the client hooks in `src/features/commerce` (`useCart`, `useWishlist`, `track`).

## Setup, in order

1. **Vercel env.** Copy every name in `.env.example` into Vercel → Settings → Environment Variables.
   Generate `SESSION_SECRET` and `CRON_SECRET` with `openssl rand -base64 32`.
2. **Database.** Add Neon from the Vercel Marketplace (sets `DATABASE_URL`), then `npm run db:migrate`.
3. **Shopify store.**
   - Install the **Headless** sales channel. Copy the Storefront token and the Customer Account API
     client id; add `<site>/api/account/callback` as a callback URL and `<site>` as a JavaScript origin.
   - Create a **custom app** with the Admin scopes listed in `.env.example`; copy the Admin token and
     client secret (`SHOPIFY_WEBHOOK_SECRET`).
   - Run `npm run shopify:metafields` to create the `araaha.*` product fields.
   - **Search & Discovery** app → Filters: add Product type, Price, Availability, and the Metal,
     Purity, Metal colour and Shape metafields. Storefront filters only work for fields listed there.
   - Settings → Taxes: turn on **Include tax in prices** (the live price already contains 3% GST).
   - Settings → Payments: install the **Razorpay** app (UPI, cards, net banking, wallets, EMI).
   - Settings → Shipping: set the same free-above / flat-charge rule as the pricing panel.
   - App webhooks → point these at `<site>/api/webhooks/shopify` (JSON): `orders/create`, `orders/paid`,
     `orders/updated`, `orders/cancelled`, `refunds/create`, `fulfillments/create`,
     `fulfillments/update`, `products/create`, `products/update`, `products/delete`.
   - Content: create a `homepage` metaobject definition (entry handle `main`) and a `faq` definition
     with `question`, `answer`, `group`. Policies live in Settings → Policies; other pages in
     Online Store → Pages.
4. **Products.** Fill `docs/product-import-template.csv` (one row per variant; metafield columns on the
   first row of each product) and import it in Products → Import. Leave prices at 0: the first rate
   push writes them. Made-to-order pieces use inventory policy `continue` so they never sell out.
5. **Rates.** Choose the Indian gold/silver feed and set `INDIA_RATES_*`. If its JSON shape differs,
   change `readIndianRates` in `src/server/rates/feeds.ts`. Then open `/admin` → Refresh now.
6. **WhatsApp.** Create and get approval for the templates named in `src/server/notify/whatsapp.ts`,
   with body variables in the order listed there.
7. **Resend, Razorpay, Shiprocket, Judge.me.** Add the keys. Razorpay webhook: `payment_link.paid` →
   `<site>/api/webhooks/razorpay`. Shiprocket webhook → `<site>/api/webhooks/shiprocket` with the
   `x-api-key` token. Judge.me: Settings → Review publishing → manual approval.
8. **Blob.** Create a private Vercel Blob store for backups (sets `BLOB_READ_WRITE_TOKEN`).

## Scheduled jobs (`vercel.json`)

| Job              | When                | What                                                          |
| ---------------- | ------------------- | ------------------------------------------------------------- |
| `refresh-rates`  | 10:00 and 16:00 IST | Pull rates; if any moved, push prices to every variant        |
| `cart-reminders` | hourly              | One email and one WhatsApp per abandoned cart, consented only |
| `daily-backup`   | 02:30 IST           | Database and catalogue to Blob, kept 7 days                   |

They call public `/api/jobs/*` paths that check `CRON_SECRET`. Run one by hand with
`curl -H "Authorization: Bearer $CRON_SECRET" <site>/api/jobs/rates`.

## How pricing works

`price = weight × (24KT rate × carat / 24) + stones + making + markup`, then 3% GST, rounded up to
the rupee. Silver uses the 999 rate × fineness / 999. Platinum is Kitco USD/oz ÷ 31.1035 × USD/INR,
plus an optional premium. Code: `src/features/pricing/engine.ts` (tested).

- A feed reading outside sane bounds, or that moves more than the owner's limit (default 8%), is
  rejected. The last good rate stays and the owner gets an email.
- An override in the panel wins until cleared or expired.
- After any rate or price-setting change, every variant's price is rewritten in Shopify. Checkout
  then charges exactly what the page showed.
- Every order stores the rates it sold at (database and the `araaha.rate_snapshot` order metafield).

## Answers to the "check first" items

- **Changing prices at checkout.** Confirmed: rewriting prices inside Shopify checkout (Cart
  Transform `update`) is Plus-only. Pushing prices to variants ahead of time, as built, works on
  every plan. The gap is the few hours between rate updates; a draft-order checkout could close it
  later if needed.
- **Mobile OTP for guest checkout.** Confirmed: Shopify accounts sign in with emailed codes only.
  Built here instead: `/api/otp/send` and `/api/otp/verify` send a code on WhatsApp (or MSG91 SMS),
  and the verified number goes onto the cart. Turn it on in the panel ("Ask for mobile OTP").
- **PAN above ₹2 lakh.** Confirmed: custom checkout fields need Plus. PAN is collected in the bag
  (`/api/cart/details`), validated, and `/api/cart/checkout` refuses to continue without it above
  the limit. It reaches the order as a note attribute and prints on the GST invoice.

## The four order messages

| Stage      | Trigger                                                          |
| ---------- | ---------------------------------------------------------------- |
| Confirmed  | `orders/create` (also emails the owner)                          |
| Being made | Owner adds the `in-making` tag in Shopify, or uses the panel     |
| Shipped    | Fulfilment created (Shiprocket booking from the panel does this) |
| Delivered  | Shiprocket tracking webhook or Shopify fulfilment status         |

Each goes out once per channel (WhatsApp + email); repeats are skipped.

## Storefront

Every page reads through `src/server/storefront.ts`. Until `SHOPIFY_STORE_DOMAIN` and
`SHOPIFY_STOREFRONT_TOKEN` are set it shows a small sample catalogue (`src/server/demo-catalog.ts`,
labelled as samples on every page) so the site can be reviewed; once they are set it reads Shopify.
Services without keys answer 503 and the UI says the feature "opens when the shop goes live".

| Route                                           | What                                                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/collections/[handle]`                         | A Shopify collection. `gold`, `silver`, `platinum` filter by metal; `all` is everything |
| `/search?q=`                                    | Search with the same filters and sorting                                                |
| `/products/[handle]`                            | Options, live price breakup, Buy / Enquire / sold out with Enquire, pin code, reviews   |
| `/custom`, `/contact`                           | Forms, emailed to the owner                                                             |
| `/pages/[handle]`, `/policies/[handle]`, `/faq` | Owner-written content from Shopify, with short fallbacks                                |
| `/account`, `/wishlist`                         | Sign-in, points, saved pieces                                                           |

Menu links point at collection handles (`bands`, `solitaires`, `studs`, `fine-chains`, …): create
collections in Shopify with those handles.
