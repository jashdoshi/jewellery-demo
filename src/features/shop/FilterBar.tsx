/** Presentation: filters (category, metal, carat, colour, shape, price) and sorting, kept in the URL so results can be shared. */
'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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
  const active = groups.filter((group) => params.get(group.key));

  return (
    <div className="ah-filters">
      <div className="ah-filters-row">
        {groups.map((group): ReactElement => (
          <Select
            key={group.key}
            label={LABELS[group.key]}
            placeholder={LABELS[group.key]}
            value={params.get(group.key) ?? ''}
            options={group.options}
            onChange={(next) => set(group.key, next || null)}
          />
        ))}
        <div className="ah-filters-sort">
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
      </div>
      <div className="ah-filters-row ah-filters-row--status">
        <span className="ah-muted" aria-live="polite">
          {count} {count === 1 ? 'piece' : 'pieces'}
        </span>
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
    </div>
  );
}
