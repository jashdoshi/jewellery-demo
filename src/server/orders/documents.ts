/**
 * Application layer: GST tax invoice and packing slip PDFs.
 * Prices include 3% GST; the invoice works the taxable value back out and splits it into CGST + SGST
 * inside the seller's state, or IGST for other states.
 */
import 'server-only';

import { sql } from 'drizzle-orm';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';

import { db, schema } from '../db/client';
import { optionalEnv, requireEnv } from '../env';
import { getSettings } from '../settings';
import type { Address, Order } from '../shopify/orders';

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.42, 0.38, 0.34);
// Standard PDF fonts have no rupee glyph.
const money = (paise: number): string =>
  `Rs. ${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** April-to-March financial year, e.g. "2026-27". */
export function financialYear(date: Date): string {
  const start =
    date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** Gives each order one sequential invoice number per financial year, the same one every time it is printed. */
export async function invoiceNumber(order: Order): Promise<string> {
  const [existing] = await db()
    .select()
    .from(schema.invoices)
    .where(sql`${schema.invoices.shopifyOrderId} = ${order.id}`);
  if (existing) return existing.number;
  const fy = financialYear(new Date(order.createdAt));
  const [counter] = await db()
    .insert(schema.invoiceCounters)
    .values({ financialYear: fy, last: 1 })
    .onConflictDoUpdate({
      target: schema.invoiceCounters.financialYear,
      set: { last: sql`${schema.invoiceCounters.last} + 1` },
    })
    .returning({ last: schema.invoiceCounters.last });
  const number = `${optionalEnv('INVOICE_PREFIX') ?? 'AJ'}/${fy}/${String(counter.last).padStart(4, '0')}`;
  const [saved] = await db()
    .insert(schema.invoices)
    .values({ shopifyOrderId: order.id, number })
    .onConflictDoNothing()
    .returning({ number: schema.invoices.number });
  // A concurrent print won the race; use its number.
  if (!saved)
    return (
      await db()
        .select()
        .from(schema.invoices)
        .where(sql`${schema.invoices.shopifyOrderId} = ${order.id}`)
    )[0].number;
  return saved.number;
}

class Writer {
  private y: number;
  constructor(
    readonly page: PDFPage,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
  ) {
    this.y = page.getHeight() - 48;
  }
  text(
    value: string,
    options: {
      x?: number;
      size?: number;
      bold?: boolean;
      muted?: boolean;
      right?: number;
    } = {},
  ): void {
    const font = options.bold ? this.bold : this.regular;
    const size = options.size ?? 9;
    const x =
      options.right !== undefined
        ? options.right - font.widthOfTextAtSize(value, size)
        : (options.x ?? 48);
    this.page.drawText(value, {
      x,
      y: this.y,
      size,
      font,
      color: options.muted ? MUTED : INK,
    });
  }
  down(amount = 13): void {
    this.y -= amount;
  }
  rule(): void {
    this.page.drawLine({
      start: { x: 48, y: this.y + 4 },
      end: { x: this.page.getWidth() - 48, y: this.y + 4 },
      thickness: 0.5,
      color: MUTED,
    });
    this.down(10);
  }
  address(label: string, address: Address | null, x: number): number {
    let y = this.y;
    const lines = address
      ? [
          address.name,
          address.address1,
          address.address2,
          `${address.city}, ${address.province} ${address.zip}`,
          address.phone,
        ]
      : ['—'];
    this.page.drawText(label, { x, y, size: 8, font: this.bold, color: MUTED });
    for (const line of lines.filter(Boolean) as string[]) {
      y -= 12;
      this.page.drawText(line, {
        x,
        y,
        size: 9,
        font: this.regular,
        color: INK,
      });
    }
    return y;
  }
  at(y: number): void {
    this.y = y;
  }
}

async function open(): Promise<{ pdf: PDFDocument; writer: Writer }> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const writer = new Writer(
    page,
    await pdf.embedFont(StandardFonts.Helvetica),
    await pdf.embedFont(StandardFonts.HelveticaBold),
  );
  return { pdf, writer };
}

function seller(writer: Writer, title: string): void {
  writer.text(requireEnv('SELLER_LEGAL_NAME'), { size: 14, bold: true });
  writer.text(title, { size: 12, right: 547 });
  writer.down(14);
  for (const line of [
    requireEnv('SELLER_ADDRESS'),
    `GSTIN ${requireEnv('SELLER_GSTIN')}`,
  ]) {
    writer.text(line, { muted: true });
    writer.down(12);
  }
  writer.down(8);
}

export async function invoicePdf(order: Order): Promise<Uint8Array> {
  const { gstBps } = await getSettings();
  const number = await invoiceNumber(order);
  const { pdf, writer } = await open();
  seller(writer, 'Tax invoice');
  writer.text(`Invoice ${number}`, { bold: true });
  writer.text(
    `Order ${order.name} · ${new Date(order.createdAt).toLocaleDateString('en-IN')}`,
    { right: 547 },
  );
  writer.down(22);
  const top = writer;
  const billEnd = top.address(
    'BILL TO',
    order.billingAddress ?? order.shippingAddress,
    48,
  );
  const shipEnd = top.address('SHIP TO', order.shippingAddress, 310);
  writer.at(Math.min(billEnd, shipEnd) - 22);
  const pan = order.attributes.PAN;
  if (pan) {
    writer.text(`Customer PAN ${pan}`, { muted: true });
    writer.down(16);
  }
  const sellerState = requireEnv('SELLER_STATE_CODE');
  const buyerState =
    (order.shippingAddress ?? order.billingAddress)?.provinceCode ??
    sellerState;
  const intraState = buyerState === sellerState;
  writer.text(
    `Place of supply ${(order.shippingAddress ?? order.billingAddress)?.province ?? ''} (${buyerState})`,
    { muted: true },
  );
  writer.down(20);

  const columns = { item: 48, hsn: 300, qty: 350, taxable: 450, total: 547 };
  writer.text('Item', { x: columns.item, bold: true });
  writer.text('HSN', { x: columns.hsn, bold: true });
  writer.text('Qty', { x: columns.qty, bold: true });
  writer.text('Taxable value', { right: columns.taxable, bold: true });
  writer.text('Amount', { right: columns.total, bold: true });
  writer.down(6);
  writer.rule();
  let taxable = 0;
  let gross = 0;
  for (const line of order.lines) {
    const lineTaxable = order.taxesIncluded
      ? Math.round((line.totalPaise * 10_000) / (10_000 + gstBps))
      : line.totalPaise;
    const lineGross = order.taxesIncluded
      ? line.totalPaise
      : line.totalPaise + Math.round((line.totalPaise * gstBps) / 10_000);
    taxable += lineTaxable;
    gross += lineGross;
    writer.text(
      `${line.title}${line.variantTitle ? ` · ${line.variantTitle}` : ''}`.slice(
        0,
        52,
      ),
      { x: columns.item },
    );
    writer.text(line.hsn, { x: columns.hsn });
    writer.text(String(line.quantity), { x: columns.qty });
    writer.text(money(lineTaxable), { right: columns.taxable });
    writer.text(money(lineGross), { right: columns.total });
    writer.down(14);
  }
  writer.rule();
  const tax = gross - taxable;
  const rows: [string, number][] = intraState
    ? [
        [`CGST ${gstBps / 200}%`, Math.floor(tax / 2)],
        [`SGST ${gstBps / 200}%`, tax - Math.floor(tax / 2)],
      ]
    : [[`IGST ${gstBps / 100}%`, tax]];
  for (const [label, value] of [
    ['Taxable value', taxable] as [string, number],
    ...rows,
    ['Shipping', order.shippingPaise] as [string, number],
  ]) {
    writer.text(label, { x: 350 });
    writer.text(money(value), { right: columns.total });
    writer.down(14);
  }
  writer.text('Total', { x: 350, bold: true });
  writer.text(money(gross + order.shippingPaise), {
    right: columns.total,
    bold: true,
  });
  writer.down(40);
  writer.text('This is a computer generated invoice.', {
    muted: true,
    size: 8,
  });
  return pdf.save();
}

export async function packingSlipPdf(order: Order): Promise<Uint8Array> {
  const { pdf, writer } = await open();
  seller(writer, 'Packing slip');
  writer.text(`Order ${order.name}`, { bold: true, size: 11 });
  writer.text(new Date(order.createdAt).toLocaleDateString('en-IN'), {
    right: 547,
  });
  writer.down(24);
  writer.at(writer.address('SHIP TO', order.shippingAddress, 48) - 24);
  writer.text('Item', { bold: true });
  writer.text('SKU', { x: 340, bold: true });
  writer.text('Qty', { right: 547, bold: true });
  writer.down(6);
  writer.rule();
  for (const line of order.lines) {
    writer.text(
      `${line.title}${line.variantTitle ? ` · ${line.variantTitle}` : ''}`.slice(
        0,
        56,
      ),
    );
    writer.text(line.sku ?? '', { x: 340 });
    writer.text(String(line.quantity), { right: 547 });
    writer.down(14);
  }
  writer.rule();
  writer.down(20);
  writer.text('Checked by ____________        Sealed by ____________', {
    muted: true,
  });
  return pdf.save();
}
