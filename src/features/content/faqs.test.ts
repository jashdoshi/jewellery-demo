import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FALLBACK_FAQS, faqsOrFallback, fromShopify } from './faqs';
import type { FaqEntry } from './faqs';

describe('faqsOrFallback', () => {
  it('should show the stand-in questions until the owner writes her own', () => {
    const shown = faqsOrFallback([]);

    assert.equal(shown, FALLBACK_FAQS);
  });

  it("should show only the owner's questions once she has written any", () => {
    const owned: readonly FaqEntry[] = [
      fromShopify({
        question: 'Do you resize rings?',
        answer: '<p>Yes.</p>',
        group: 'Care',
      }),
    ];

    const shown = faqsOrFallback(owned);

    assert.deepEqual(shown, owned);
  });
});

describe('fromShopify', () => {
  it("should keep the owner's answer as rich text", () => {
    const entry = fromShopify({
      question: 'Q',
      answer: '<p>A</p>',
      group: 'General',
    });

    assert.deepEqual(entry, {
      question: 'Q',
      group: 'General',
      answerHtml: '<p>A</p>',
      format: 'html',
    });
  });
});

describe('FALLBACK_FAQS', () => {
  it('should not repeat a question', () => {
    const questions = FALLBACK_FAQS.map((entry) => entry.question);

    assert.equal(new Set(questions).size, questions.length);
  });

  it('should give the showroom address in full', () => {
    const visit = FALLBACK_FAQS.find((entry) =>
      entry.question.includes('in person'),
    );

    assert.ok(
      visit?.format === 'text' && visit.answer.includes('Mumbai 400009'),
    );
  });
});
