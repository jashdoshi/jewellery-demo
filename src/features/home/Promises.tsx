/** Presentation: the Araaha promise, one quiet row of line icons with short labels. */
import type { ReactElement } from 'react';

import { PROMISES } from './content';
import { PromiseIcon } from './Icons';

export function Promises(): ReactElement {
  return (
    <section className="ah-promises" aria-labelledby="ah-promise-title">
      <h2 id="ah-promise-title">The Araaha promise</h2>
      <ul className="ah-promise-row">
        {PROMISES.map((label, index): ReactElement => (
          <li key={label}>
            <PromiseIcon index={index} />
            <span className="ah-promise-label">{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
