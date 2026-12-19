/** Presentation: a plain reading page for the story, guides and policies. Shopify HTML is shown as the owner wrote it. */
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';

export function ContentPage({
  title,
  html,
  children,
}: {
  title: string;
  html?: string;
  children?: ReactNode;
}): ReactElement {
  return (
    <article className="ah-content">
      <h1>{title}</h1>
      {html ? (
        <div className="ah-prose" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div className="ah-prose">{children}</div>
      )}
    </article>
  );
}

export function NotWrittenYet({ title }: { title: string }): ReactElement {
  return (
    <ContentPage title={title}>
      <p>
        This page is being written. Until it is, our team can answer any
        question.
      </p>
      <p>
        <Link className="ah-link" href="/contact">
          Contact us
        </Link>
      </p>
    </ContentPage>
  );
}
