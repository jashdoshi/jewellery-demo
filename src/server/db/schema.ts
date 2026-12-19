/** Data layer: the small Postgres store for rates, overrides, settings and the records Shopify does not keep for us. */
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp('created_at', { withTimezone: true })
  .notNull()
  .defaultNow();

/** One row per accepted feed reading. `rate` is paise per gram of fine metal, or paise per US dollar for usd_inr. */
export const rateHistory = pgTable(
  'rate_history',
  {
    id: serial('id').primaryKey(),
    metal: text('metal').notNull(),
    rate: bigint('rate', { mode: 'number' }).notNull(),
    source: text('source').notNull(),
    createdAt,
  },
  (table) => [index('rate_history_metal_idx').on(table.metal, table.createdAt)],
);

/** Every feed attempt, good or bad, so the owner can see why a rate did not move. */
export const rateFetchLog = pgTable('rate_fetch_log', {
  id: serial('id').primaryKey(),
  metal: text('metal').notNull(),
  ok: boolean('ok').notNull(),
  message: text('message'),
  createdAt,
});

/** A manual rate the owner sets; it wins over the feed until cleared or expired. */
export const rateOverrides = pgTable('rate_overrides', {
  metal: text('metal').primaryKey(),
  rate: bigint('rate', { mode: 'number' }).notNull(),
  note: text('note'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  createdAt,
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** The rates and settings an order was priced at, kept even if the order is edited later. */
export const orderRateSnapshots = pgTable('order_rate_snapshots', {
  shopifyOrderId: text('shopify_order_id').primaryKey(),
  orderName: text('order_name').notNull(),
  snapshot: jsonb('snapshot').notNull(),
  createdAt,
});

/** Webhook and job deliveries already handled, so repeats are skipped. */
export const processedEvents = pgTable('processed_events', {
  id: text('id').primaryKey(),
  createdAt,
});

export const notificationLog = pgTable(
  'notification_log',
  {
    id: serial('id').primaryKey(),
    dedupeKey: text('dedupe_key').notNull(),
    orderId: text('order_id'),
    channel: text('channel').notNull(),
    kind: text('kind').notNull(),
    ok: boolean('ok').notNull(),
    error: text('error'),
    createdAt,
  },
  (table) => [uniqueIndex('notification_dedupe_idx').on(table.dedupeKey)],
);

export const invoiceCounters = pgTable('invoice_counters', {
  financialYear: text('financial_year').primaryKey(),
  last: integer('last').notNull(),
});

export const invoices = pgTable('invoices', {
  shopifyOrderId: text('shopify_order_id').primaryKey(),
  number: text('number').notNull(),
  createdAt,
});

export const loyaltyLedger = pgTable(
  'loyalty_ledger',
  {
    id: serial('id').primaryKey(),
    customerId: text('customer_id').notNull(),
    points: integer('points').notNull(),
    reason: text('reason').notNull(),
    reference: text('reference').notNull(),
    createdAt,
  },
  (table) => [
    index('loyalty_customer_idx').on(table.customerId),
    uniqueIndex('loyalty_reference_idx').on(table.reason, table.reference),
  ],
);

/** Keyed by Shopify customer id once signed in, or an anonymous browser id before that. */
export const wishlists = pgTable(
  'wishlists',
  {
    ownerKey: text('owner_key').notNull(),
    productHandle: text('product_handle').notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.ownerKey, table.productHandle] })],
);

/** Carts we can remind about: only ones with a contact and marketing consent. */
export const carts = pgTable('carts', {
  cartId: text('cart_id').primaryKey(),
  cartToken: text('cart_token').notNull(),
  email: text('email'),
  phone: text('phone'),
  marketingConsent: boolean('marketing_consent').notNull().default(false),
  checkoutUrl: text('checkout_url'),
  totalPaise: bigint('total_paise', { mode: 'number' }).notNull().default(0),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  emailRemindedAt: timestamp('email_reminded_at', { withTimezone: true }),
  whatsappRemindedAt: timestamp('whatsapp_reminded_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const otpCodes = pgTable('otp_codes', {
  phone: text('phone').primaryKey(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt,
});

export const formSubmissions = pgTable('form_submissions', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(),
  payload: jsonb('payload').notNull(),
  createdAt,
});

export const shipments = pgTable('shipments', {
  shopifyOrderId: text('shopify_order_id').primaryKey(),
  shiprocketOrderId: text('shiprocket_order_id'),
  shipmentId: text('shipment_id'),
  awb: text('awb'),
  courier: text('courier'),
  status: text('status'),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const partPayments = pgTable('part_payments', {
  linkId: text('link_id').primaryKey(),
  shopifyOrderId: text('shopify_order_id').notNull(),
  amountPaise: bigint('amount_paise', { mode: 'number' }).notNull(),
  shortUrl: text('short_url').notNull(),
  status: text('status').notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt,
});
