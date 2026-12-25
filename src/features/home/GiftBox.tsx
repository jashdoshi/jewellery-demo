/**
 * Presentation: the gift box. One photograph of two crimson boxes, one closed with the wordmark and one open,
 * and the note the shopper types appears on the card in the open lid. The note is shared with the bag through
 * `useGiftNote`, so it reaches the order at checkout.
 */
'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

import {
  GIFT_NOTE_MAX_LENGTH,
  giftNoteCharactersLeft,
  useGiftNote,
} from '@/features/commerce';

import { GIFT_BOX } from './content';
import { cardNoteSize } from './gift-card';

export function GiftBox(): ReactElement {
  const [note, setNote] = useGiftNote();
  const hasNote = note.trim().length > 0;
  const shownNote = hasNote ? note : GIFT_BOX.sampleNote;

  return (
    <section id="gifting" className="ah-gift" aria-labelledby="ah-gift-title">
      <figure className="ah-gift-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GIFT_BOX.image} alt={GIFT_BOX.alt} loading="lazy" />
        {/* A preview of the field below, so screen readers hear the note once, in the field. */}
        <p
          className="ah-gift-card"
          data-size={cardNoteSize(shownNote.length)}
          data-sample={!hasNote}
          aria-hidden="true"
        >
          {shownNote}
        </p>
      </figure>

      <div className="ah-gift-copy">
        <h2 id="ah-gift-title">{GIFT_BOX.title}</h2>
        <p>{GIFT_BOX.body}</p>
        <label className="ah-field ah-gift-field">
          <span>{GIFT_BOX.fieldLabel}</span>
          <textarea
            rows={4}
            maxLength={GIFT_NOTE_MAX_LENGTH}
            value={note}
            aria-describedby="ah-gift-status"
            onChange={(event): void => setNote(event.target.value)}
          />
        </label>
        <p id="ah-gift-status" className="ah-gift-status">
          <span>{giftNoteCharactersLeft(note)} characters left</span>
          {hasNote && <span>{GIFT_BOX.savedLabel}</span>}
        </p>
        <Link className="ah-button" href={GIFT_BOX.action.href}>
          {GIFT_BOX.action.label}
        </Link>
      </div>
    </section>
  );
}
