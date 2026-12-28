/** Presentation: questions as an accordion, one open at a time is up to the shopper. Used by /faq and the homepage. */
import type { ReactElement } from 'react';

import type { FaqEntry } from './faqs';

export function FaqList({
  items,
  isGrouped,
}: {
  items: readonly FaqEntry[];
  /** Headed groups, as on the FAQ page; the homepage shows one plain list. */
  isGrouped: boolean;
}): ReactElement {
  const groups = isGrouped
    ? [...new Set(items.map((item) => item.group))]
    : [null];
  return (
    <>
      {groups.map((group): ReactElement => (
        <section key={group ?? 'all'} className="ah-faq-group">
          {group && groups.length > 1 && <h2>{group}</h2>}
          {items
            .filter((item) => group === null || item.group === group)
            .map((item): ReactElement => (
              <details key={item.question} className="ah-accordion">
                <summary>{item.question}</summary>
                {item.format === 'html' ? (
                  <div
                    className="ah-prose"
                    // SECURITY: the owner's own rich text from her Shopify admin, as the FAQ page always showed it.
                    dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                  />
                ) : (
                  <p className="ah-prose">{item.answer}</p>
                )}
              </details>
            ))}
        </section>
      ))}
    </>
  );
}
