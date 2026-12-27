/** Presentation: the three steps on one line, with a dot for each; the line is drawn up to the current step. */
import type { CSSProperties, ReactElement } from 'react';

import { CHECKOUT_STEPS, stepIndex } from './checkout-details';
import type { CheckoutStep } from './checkout-details';

export function CheckoutProgress({
  step,
}: {
  step: CheckoutStep;
}): ReactElement {
  const current = stepIndex(step);
  return (
    <ol
      className="ah-checkout-progress"
      aria-label="Checkout steps"
      style={{ '--step': current } as CSSProperties}
    >
      {CHECKOUT_STEPS.map((item, index): ReactElement => (
        <li
          key={item.id}
          className={index <= current ? 'is-done' : undefined}
          aria-current={index === current ? 'step' : undefined}
        >
          <span className="ah-checkout-dot" aria-hidden="true" />
          <span className="ah-checkout-step-label">{item.label}</span>
        </li>
      ))}
    </ol>
  );
}
