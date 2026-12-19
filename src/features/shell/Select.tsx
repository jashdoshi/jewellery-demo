/** Presentation: the site's own dropdown, so menus match the shop instead of the operating system. A button opens a listbox; arrows, Home/End, Enter, Escape and typing a letter all work. */
'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export function Select({
  label,
  value,
  options,
  onChange,
  placeholder,
  name,
  variant = 'pill',
  showLabel = false,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  /** Shown when nothing is chosen; choosing it again clears the value. */
  placeholder?: string;
  /** Set inside a form: the value posts as this field. */
  name?: string;
  variant?: 'pill' | 'field';
  showLabel?: boolean;
}): ReactElement {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const items: readonly SelectOption[] = placeholder
    ? [{ value: '', label: placeholder }, ...options]
    : options;
  const selected = items.find((item) => item.value === value);

  useEffect((): (() => void) => {
    if (!open) return (): void => {};
    function close(event: PointerEvent): void {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    return (): void => document.removeEventListener('pointerdown', close);
  }, [open]);

  useEffect((): void => {
    if (open)
      list.current
        ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function show(): void {
    setActive(
      Math.max(
        0,
        items.findIndex((item) => item.value === value),
      ),
    );
    setOpen(true);
  }

  function choose(index: number): void {
    const item = items[index];
    if (item) onChange(item.value);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const keys: Record<string, () => void> = {
      ArrowDown: () =>
        open
          ? setActive((index) => Math.min(items.length - 1, index + 1))
          : show(),
      ArrowUp: () =>
        open ? setActive((index) => Math.max(0, index - 1)) : show(),
      Home: () => setActive(0),
      End: () => setActive(items.length - 1),
      Enter: () => (open ? choose(active) : show()),
      ' ': () => (open ? choose(active) : show()),
      Escape: () => setOpen(false),
      Tab: () => setOpen(false),
    };
    const handler = keys[event.key];
    if (handler) {
      if (event.key !== 'Tab') event.preventDefault();
      handler();
      return;
    }
    // Typing a letter jumps to the first option that starts with it.
    if (event.key.length === 1) {
      const index = items.findIndex((item) =>
        item.label.toLowerCase().startsWith(event.key.toLowerCase()),
      );
      if (index >= 0) {
        setActive(index);
        if (!open) setOpen(true);
      }
    }
  }

  return (
    <div
      ref={root}
      className={`ah-dropdown ah-dropdown--${variant}${open ? ' is-open' : ''}`}
    >
      {showLabel && (
        <span id={`${id}-label`} className="ah-dropdown-label">
          {label}
        </span>
      )}
      <button
        type="button"
        // The WAI-ARIA select-only combobox: the trigger owns the listbox and points at the active option.
        role="combobox"
        className={`ah-dropdown-button${value ? ' has-value' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={
          showLabel ? undefined : `${label}: ${selected?.label ?? 'not chosen'}`
        }
        aria-labelledby={showLabel ? `${id}-label ${id}-value` : undefined}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span id={`${id}-value`}>
          {selected?.label ?? placeholder ?? label}
        </span>
        <svg
          viewBox="0 0 12 8"
          width="10"
          height="7"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <path d="M1 1.5l5 5 5-5" />
        </svg>
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        className="ah-dropdown-list"
        hidden={!open}
        tabIndex={-1}
      >
        {items.map((item, index): ReactElement => (
          <li
            key={item.value || '__none'}
            id={`${id}-option-${index}`}
            data-index={index}
            role="option"
            aria-selected={item.value === value}
            className={index === active ? 'is-active' : undefined}
            onPointerEnter={() => setActive(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            {item.label}
            {item.value === value && item.value !== '' && (
              <svg
                viewBox="0 0 16 16"
                width="14"
                height="14"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M3 8.5l3.2 3L13 5" />
              </svg>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
