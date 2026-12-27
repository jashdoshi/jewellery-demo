/** Presentation: the pieces in an order and its totals. Editable on the bag step, read-only on the confirmation. */
import Link from 'next/link';
import type { ReactElement } from 'react';

import type { ClientCartLine } from '@/features/commerce/use-cart';
import { rupees } from '@/features/shell/format';

/** What the order lines need to change the bag; left out when the lines are only shown. */
export interface LineControls {
  readonly onQuantity: (line: ClientCartLine, quantity: number) => void;
  readonly onRemove: (line: ClientCartLine) => void;
  readonly isBusy: boolean;
}

function Line({
  line,
  controls,
}: {
  line: ClientCartLine;
  controls?: LineControls;
}): ReactElement {
  return (
    <li className="ah-checkout-line">
      <Link
        className="ah-checkout-line-image"
        href={`/products/${line.productHandle}`}
        tabIndex={-1}
      >
        {line.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={line.image.url} alt="" loading="lazy" />
        )}
      </Link>
      <div className="ah-checkout-line-text">
        <Link href={`/products/${line.productHandle}`}>
          {line.productTitle}
        </Link>
        {line.variantTitle && line.variantTitle !== 'Default Title' && (
          <span className="ah-small ah-muted">
            {line.variantTitle.split(' / ').join(' · ')}
          </span>
        )}
        {controls ? (
          <div
            className="ah-checkout-qty"
            role="group"
            aria-label={`Quantity of ${line.productTitle}`}
          >
            <button
              type="button"
              aria-label="One fewer"
              disabled={controls.isBusy || line.quantity <= 1}
              onClick={() => controls.onQuantity(line, line.quantity - 1)}
            >
              −
            </button>
            <span aria-live="polite">{line.quantity}</span>
            <button
              type="button"
              aria-label="One more"
              disabled={controls.isBusy}
              onClick={() => controls.onQuantity(line, line.quantity + 1)}
            >
              +
            </button>
          </div>
        ) : (
          <span className="ah-small ah-muted">Quantity {line.quantity}</span>
        )}
      </div>
      <div className="ah-checkout-line-end">
        {controls && (
          <button
            type="button"
            className="ah-text-button"
            disabled={controls.isBusy}
            onClick={() => controls.onRemove(line)}
          >
            Remove
          </button>
        )}
        <span className="ah-checkout-price">{rupees(line.totalPaise)}</span>
      </div>
    </li>
  );
}

export function OrderLines({
  lines,
  controls,
}: {
  lines: readonly ClientCartLine[];
  controls?: LineControls;
}): ReactElement {
  return (
    <ul className="ah-checkout-lines">
      {lines.map((line): ReactElement => (
        <Line key={line.id} line={line} controls={controls} />
      ))}
    </ul>
  );
}

/** Subtotal, delivery, tax and total. Prices already include GST, as the bag says. */
export function OrderTotals({
  subtotalPaise,
  totalPaise,
}: {
  subtotalPaise: number;
  totalPaise: number;
}): ReactElement {
  return (
    <dl className="ah-checkout-totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{rupees(subtotalPaise)}</dd>
      </div>
      <div>
        <dt>
          Delivery
          <span className="ah-small ah-muted">
            Worked out for your pin code when the shop is live
          </span>
        </dt>
        <dd>–</dd>
      </div>
      <div>
        <dt>
          Taxes
          <span className="ah-small ah-muted">
            3% GST, included in the price
          </span>
        </dt>
        <dd>Included</dd>
      </div>
      <div className="ah-checkout-total">
        <dt>Total</dt>
        <dd>{rupees(totalPaise)}</dd>
      </div>
    </dl>
  );
}
