/** Presentation: the price breakup as Indian jewellers print it (component, rate, weight, value), one line per stone, adding up to the total exactly. */
import type { ReactElement } from 'react';

import type { MakingCharge, PriceBreakdown } from '@/features/pricing';
import { rupees } from '@/features/shell/format';

const grams = (milligrams: number): string =>
  `${(milligrams / 1_000).toFixed(3)} g`;
const carats = (value: number): string => `${value.toFixed(2)} ct`;

function makingRule(making: MakingCharge): string {
  if (making.type === 'percent') return `${making.value / 100}% of metal`;
  if (making.type === 'per_gram') return `${rupees(making.value)}/g`;
  return 'Fixed';
}

export function PriceBreakup({
  breakdown,
  metalLabel,
  gstPercent,
}: {
  breakdown: PriceBreakdown;
  metalLabel: string;
  gstPercent: number;
}): ReactElement {
  const making = breakdown.makingPaise + breakdown.markupPaise;
  const minimumApplied =
    breakdown.making.minPaise !== undefined &&
    breakdown.makingPaise === breakdown.making.minPaise &&
    breakdown.making.type !== 'flat';
  return (
    <table className="ah-breakup-table">
      <caption className="ah-visually-hidden">Price breakup</caption>
      <thead>
        <tr>
          <th scope="col">Component</th>
          <th scope="col">Rate</th>
          <th scope="col">Weight</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{metalLabel}</th>
          <td>{rupees(breakdown.ratePaisePerGram, true)}/g</td>
          <td>{grams(breakdown.weightMilligrams)}</td>
          <td>{rupees(breakdown.metalPaise, true)}</td>
        </tr>
        {breakdown.stones.map((stone, index): ReactElement => (
          <tr key={index}>
            <th scope="row">
              {stone.label}
              {stone.count > 1 && <span>{stone.count} stones</span>}
            </th>
            <td>
              {stone.ratePaisePerCarat
                ? `${rupees(stone.ratePaisePerCarat)}/ct`
                : 'Fixed'}
            </td>
            <td>{stone.caratTotal ? carats(stone.caratTotal) : '—'}</td>
            <td>{rupees(stone.pricePaise, true)}</td>
          </tr>
        ))}
        <tr>
          <th scope="row">
            Making charges
            {minimumApplied && <span>Minimum charge</span>}
          </th>
          <td>{minimumApplied ? '—' : makingRule(breakdown.making)}</td>
          <td />
          <td>{rupees(making, true)}</td>
        </tr>
        <tr className="is-subtotal">
          <th scope="row">Subtotal</th>
          <td />
          <td>{grams(breakdown.grossWeightMilligrams)}</td>
          <td>{rupees(breakdown.subtotalPaise, true)}</td>
        </tr>
        <tr>
          <th scope="row">GST</th>
          <td>{gstPercent}%</td>
          <td />
          <td>{rupees(breakdown.gstPaise, true)}</td>
        </tr>
        {breakdown.roundingPaise > 0 && (
          <tr>
            <th scope="row">Rounded off</th>
            <td />
            <td />
            <td>{rupees(breakdown.roundingPaise, true)}</td>
          </tr>
        )}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total</th>
          <td />
          <td />
          <td>{rupees(breakdown.totalPaise, true)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
