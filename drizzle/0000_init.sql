CREATE TABLE "carts" (
	"cart_id" text PRIMARY KEY NOT NULL,
	"cart_token" text NOT NULL,
	"email" text,
	"phone" text,
	"marketing_consent" boolean DEFAULT false NOT NULL,
	"checkout_url" text,
	"total_paise" bigint DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"email_reminded_at" timestamp with time zone,
	"whatsapp_reminded_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "form_submissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_counters" (
	"financial_year" text PRIMARY KEY NOT NULL,
	"last" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"shopify_order_id" text PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loyalty_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"points" integer NOT NULL,
	"reason" text NOT NULL,
	"reference" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"dedupe_key" text NOT NULL,
	"order_id" text,
	"channel" text NOT NULL,
	"kind" text NOT NULL,
	"ok" boolean NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_rate_snapshots" (
	"shopify_order_id" text PRIMARY KEY NOT NULL,
	"order_name" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_codes" (
	"phone" text PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "part_payments" (
	"link_id" text PRIMARY KEY NOT NULL,
	"shopify_order_id" text NOT NULL,
	"amount_paise" bigint NOT NULL,
	"short_url" text NOT NULL,
	"status" text NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "processed_events" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_fetch_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"metal" text NOT NULL,
	"ok" boolean NOT NULL,
	"message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"metal" text NOT NULL,
	"rate" bigint NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_overrides" (
	"metal" text PRIMARY KEY NOT NULL,
	"rate" bigint NOT NULL,
	"note" text,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"shopify_order_id" text PRIMARY KEY NOT NULL,
	"shiprocket_order_id" text,
	"shipment_id" text,
	"awb" text,
	"courier" text,
	"status" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wishlists" (
	"owner_key" text NOT NULL,
	"product_handle" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlists_owner_key_product_handle_pk" PRIMARY KEY("owner_key","product_handle")
);
--> statement-breakpoint
CREATE INDEX "loyalty_customer_idx" ON "loyalty_ledger" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_reference_idx" ON "loyalty_ledger" USING btree ("reason","reference");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_dedupe_idx" ON "notification_log" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "rate_history_metal_idx" ON "rate_history" USING btree ("metal","created_at");