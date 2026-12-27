import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FLIGHT_SHAPE,
  arcFrames,
  centreOf,
  flyToBagFrames,
  isFlyable,
  liftOffRect,
} from './bag-flight';
import type { Rect, TransformFrame } from './bag-flight';

const parse = (
  frame: TransformFrame,
): { x: number; y: number; scale: number } => {
  const match =
    /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(
      frame.transform,
    );
  assert.ok(match, `unexpected transform ${frame.transform}`);
  return { x: Number(match[1]), y: Number(match[2]), scale: Number(match[3]) };
};

describe('add-to-bag flight', () => {
  const box: Rect = { x: 0, y: 0, width: 200, height: 130 };
  const photo: Rect = { x: -500, y: -300, width: 400, height: 400 };

  it('should start the piece exactly where its photo sits', () => {
    const [start] = arcFrames(photo, box.width);

    assert.deepEqual(parse(start), { x: -500, y: -300, scale: 1 });
  });

  it('should toss the piece above both the photo and the box', () => {
    const [, peak] = arcFrames(photo, box.width);
    const peakCentreY = parse(peak).y + photo.height / 2;

    assert.ok(peakCentreY < photo.y);
    assert.ok(peakCentreY < 0);
  });

  it('should settle the piece below the box mouth at the landed size', () => {
    const [, , settled] = arcFrames(photo, box.width);
    const { x, y, scale } = parse(settled);
    const landedWidth = photo.width * scale;
    const landedTop = y + photo.height / 2 - (photo.height * scale) / 2;
    const landedCentreX = x + photo.width / 2;

    const near = (actual: number, expected: number): void =>
      assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);
    near(landedWidth, box.width * FLIGHT_SHAPE.landedShare);
    near(landedCentreX, box.width / 2);
    near(landedTop, FLIGHT_SHAPE.sinkPx);
  });

  it('should fly the box from its centre to the bag icon centre', () => {
    const bag: Rect = { x: 1300, y: 20, width: 40, height: 40 };
    const rest: Rect = { x: 620, y: 500, width: 200, height: 130 };

    const [, end] = flyToBagFrames(rest, bag);

    assert.equal(
      end.transform,
      `translate(600px, -525px) scale(${FLIGHT_SHAPE.bagScale})`,
    );
  });

  it('should find the centre of a rectangle', () => {
    assert.deepEqual(centreOf({ x: 10, y: 20, width: 100, height: 50 }), {
      x: 60,
      y: 45,
    });
  });

  describe('liftOffRect', () => {
    const cases: ReadonlyArray<[string, Rect, number, number, Rect]> = [
      [
        'leave a small photo already on screen where it is',
        { x: 100, y: 100, width: 200, height: 200 },
        1440,
        800,
        { x: 100, y: 100, width: 200, height: 200 },
      ],
      [
        'shrink a large photo to half the shorter side around its own centre',
        { x: 200, y: 100, width: 600, height: 600 },
        1440,
        800,
        { x: 300, y: 200, width: 400, height: 400 },
      ],
      [
        'keep the aspect of a tall photo as it shrinks',
        { x: 0, y: 0, width: 300, height: 600 },
        1440,
        800,
        { x: 50, y: 100, width: 200, height: 400 },
      ],
      [
        'bring a full-width phone photo scrolled above back whole at the top',
        { x: 0, y: -600, width: 390, height: 390 },
        390,
        844,
        { x: 97.5, y: 16, width: 195, height: 195 },
      ],
      [
        'bring a photo far below back whole at the bottom',
        { x: 100, y: 3000, width: 200, height: 200 },
        1440,
        800,
        { x: 100, y: 584, width: 200, height: 200 },
      ],
    ];

    for (const [behaviour, rect, width, height, expected] of cases) {
      it(`should ${behaviour}`, () => {
        assert.deepEqual(liftOffRect(rect, width, height), expected);
      });
    }
  });

  it('should skip a photo that has not been laid out yet', () => {
    assert.equal(isFlyable({ x: 0, y: 0, width: 0, height: 0 }), false);
    assert.equal(isFlyable({ x: 0, y: 0, width: 300, height: 300 }), true);
  });
});
