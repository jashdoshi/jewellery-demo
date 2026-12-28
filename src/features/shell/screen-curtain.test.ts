import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  SCREEN_CURTAIN,
  isCurtained,
  isPlainClick,
  isScreenChange,
  remainingCoverMs,
} from './screen-curtain';

const HOME = 'https://araaha.example/';
const LISTING = 'https://araaha.example/collections/all';

describe('isScreenChange', () => {
  const cases: ReadonlyArray<[string, string, string, boolean]> = [
    ['cover a link to another page', '/faq', HOME, true],
    ['cover an absolute link on the same site', `${LISTING}`, HOME, true],
    ['cover a link that also carries a query', '/search?q=ring', HOME, true],
    [
      'leave a filter change on the same page',
      '/collections/all?sort=new',
      LISTING,
      false,
    ],
    [
      'leave a jump to a section of the same page',
      '/#ah-faq-title',
      HOME,
      false,
    ],
    [
      'treat a trailing slash as the same page',
      '/collections/all/',
      LISTING,
      false,
    ],
    ['leave links to other sites', 'https://instagram.com/araaha', HOME, false],
    ['leave mail and phone links', 'mailto:hello@araaha.example', HOME, false],
    ['leave the owner tools', '/admin', HOME, false],
    [
      'leave a link out of the owner tools',
      '/',
      'https://araaha.example/admin',
      false,
    ],
    ['leave an href that cannot be read', 'http://[broken', HOME, false],
  ];
  for (const [behaviour, destination, current, expected] of cases) {
    it(`should ${behaviour}`, () => {
      const result = isScreenChange(destination, current);

      assert.equal(result, expected);
    });
  }
});

describe('isPlainClick', () => {
  const plain = {
    button: 0,
    hasModifier: false,
    target: '',
    isDownload: false,
  };
  const cases: ReadonlyArray<[string, typeof plain, boolean]> = [
    ['accept a plain left click', plain, true],
    ['accept a link that names this tab', { ...plain, target: '_self' }, true],
    ['leave a middle click, which opens a tab', { ...plain, button: 1 }, false],
    [
      'leave a click with Cmd, Ctrl, Shift or Alt held',
      { ...plain, hasModifier: true },
      false,
    ],
    [
      'leave a link that opens a new tab',
      { ...plain, target: '_blank' },
      false,
    ],
    ['leave a download', { ...plain, isDownload: true }, false],
  ];
  for (const [behaviour, click, expected] of cases) {
    it(`should ${behaviour}`, () => {
      assert.equal(isPlainClick(click), expected);
    });
  }
});

describe('isCurtained', () => {
  it('should cover storefront pages and leave the owner tools', () => {
    assert.equal(isCurtained('/'), true);
    assert.equal(isCurtained('/administration-fees'), true);
    assert.equal(isCurtained('/admin'), false);
    assert.equal(isCurtained('/admin/orders'), false);
  });
});

describe('remainingCoverMs', () => {
  it('should hold the screen for the rest of the minimum when the page comes quickly', () => {
    const remaining = remainingCoverMs(1_000, 1_200);

    assert.equal(remaining, SCREEN_CURTAIN.minCoverMs - 200);
  });

  it('should not hold the screen any longer once the minimum has passed', () => {
    assert.equal(
      remainingCoverMs(1_000, 1_000 + SCREEN_CURTAIN.minCoverMs + 50),
      0,
    );
  });
});
