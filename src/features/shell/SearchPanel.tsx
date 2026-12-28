/** Presentation: search with suggestions as you type; Enter opens the full results page. */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import { api } from '@/features/commerce/api';
import { track } from '@/features/commerce/analytics';

import { Dialog } from './Dialog';
import { startScreenChange } from './ScreenCurtain';

interface Suggestions {
  products: {
    handle: string;
    title: string;
    image: { url: string; altText: string | null } | null;
  }[];
  queries: string[];
}

const POPULAR = [
  'Solitaire',
  'Lab-grown',
  'Gold bands',
  'Pendants',
  'Earrings',
];

export function SearchPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): ReactElement {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);

  useEffect((): (() => void) => {
    const term = query.trim();
    const timer = setTimeout(async (): Promise<void> => {
      if (term.length < 2) return setSuggestions(null);
      const result = await api<Suggestions>(
        `/api/products/suggest?q=${encodeURIComponent(term)}`,
      );
      setSuggestions(result.data);
    }, 180);
    return (): void => clearTimeout(timer);
  }, [query]);

  function submit(event: FormEvent): void {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    track('search', { search_term: term });
    const destination = `/search?q=${encodeURIComponent(term)}`;
    startScreenChange(destination);
    onClose();
    router.push(destination);
  }

  return (
    <Dialog open={open} onClose={onClose} label="Search" variant="top">
      <form className="ah-search-form" role="search" onSubmit={submit}>
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event): void => setQuery(event.target.value)}
          placeholder="Search"
          aria-label="Search the collection"
          autoComplete="off"
          autoFocus
        />
        <button type="submit" className="ah-button">
          Search
        </button>
      </form>
      {suggestions && suggestions.products.length > 0 ? (
        <ul className="ah-search-results">
          {suggestions.products.map((product): ReactElement => (
            <li key={product.handle}>
              <Link href={`/products/${product.handle}`} onClick={onClose}>
                {product.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.image.url} alt="" />
                )}
                <span>{product.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ah-search-popular">
          <p className="ah-label">Popular</p>
          <div className="ah-chips">
            {POPULAR.map((term): ReactElement => (
              <Link
                key={term}
                className="ah-chip"
                href={`/search?q=${encodeURIComponent(term)}`}
                onClick={onClose}
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
}
