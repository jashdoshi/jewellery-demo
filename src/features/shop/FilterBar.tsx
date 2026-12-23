/** Presentation: one quiet line of text controls: how many across, the category, and a panel with the other filters and sorting. Choices are kept in the URL so results can be shared. */
'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { ReactElement } from 'react';

import { PRICE_BANDS, SORTS } from '@/features/catalog/listing';
import type { FilterKey, ListingResult } from '@/features/catalog/listing';
import { Select } from '@/features/shell/Select';

const LABELS: Record<FilterKey, string> = {
  category: 'Category',
  metal: 'Metal',
  carat: 'Purity',
  colour: 'Colour',
  shape: 'Shape',
  price: 'Price',
};

export function FilterBar({
  facets,
  count,
}: {
  facets: ListingResult['facets'];
  count: number;
}): ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);

  function set(key: string, value: string | null): void {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('after');
    router.replace(`${pathname}${next.size ? `?${next}` : ''}`, {
      scroll: false,
    });
  }

  const groups: {
    key: FilterKey;
    options: readonly { value: string; label: string }[];
  }[] = [
    ...(
      Object.entries(facets) as [
        FilterKey,
        readonly { value: string; label: string }[],
      ][]
    ).map(([key, options]) => ({ key, options })),
    {
      key: 'price',
      options: PRICE_BANDS.map((band) => ({
        value: band.id,
        label: band.label,
      })),
    },
  ];
  // The category already shows in the row above.
  const active = groups.filter(
    (group) => group.key !== 'category' && params.get(group.key),
  );

  const categories = facets.category ?? [];
  const category = params.get('category');

  return (
    <div className="ah-controls">
      <div className="ah-controls-row">
        {/* Plain radios: shop CSS reads which one is checked, so the grid changes without a reload. */}
        <fieldset className="ah-view">
          <legend>View:</legend>
          <label>
            <input type="radio" name="view" defaultChecked />
            <span className="ah-view-wide">Four</span>
            <span className="ah-view-narrow">Two</span>
          </label>
          <label>
            <input type="radio" name="view" className="ah-view-large" />
            <span className="ah-view-wide">Two</span>
            <span className="ah-view-narrow">One</span>
          </label>
        </fieldset>
        {categories.length > 0 && (
          <div className="ah-categories" role="group" aria-label="Category">
            {[{ value: null, label: 'All' }, ...categories].map(
              (option): ReactElement => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={category === option.value}
                  onClick={() => set('category', option.value)}
                >
                  {option.label}
                </button>
              ),
            )}
          </div>
        )}
        <button
          type="button"
          className="ah-controls-toggle"
          aria-expanded={isOpen}
          aria-controls="ah-controls-panel"
          onClick={() => setIsOpen(!isOpen)}
        >
          Filter and sort <span aria-live="polite">({count})</span>
        </button>
      </div>
      <div
        id="ah-controls-panel"
        className="ah-controls-panel"
        hidden={!isOpen}
      >
        {groups
          .filter((group) => group.key !== 'category')
          .map((group): ReactElement => (
            <Select
              key={group.key}
              label={LABELS[group.key]}
              placeholder={LABELS[group.key]}
              value={params.get(group.key) ?? ''}
              options={group.options}
              onChange={(next) => set(group.key, next || null)}
            />
          ))}
        <Select
          label="Sort"
          showLabel
          value={params.get('sort') ?? 'featured'}
          options={SORTS.map((option) => ({
            value: option.id,
            label: option.label,
          }))}
          onChange={(next) => set('sort', next === 'featured' ? null : next)}
        />
      </div>
      {active.length > 0 && (
        <div className="ah-controls-active">
          {active.map((group): ReactElement => {
            const value = params.get(group.key) ?? '';
            const label =
              group.options.find((option) => option.value === value)?.label ??
              value;
            return (
              <button
                key={group.key}
                type="button"
                className="ah-chip"
                onClick={() => set(group.key, null)}
                aria-label={`Remove ${LABELS[group.key]} filter: ${label}`}
              >
                {label} <span aria-hidden="true">×</span>
              </button>
            );
          })}
          {active.length > 1 && (
            <button
              type="button"
              className="ah-text-button"
              onClick={() => router.replace(pathname, { scroll: false })}
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
