import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import { BAND_MODELS, bandProfile, metalColour } from './band-model';

const ARC = BAND_MODELS['arc-band']!;

describe('band cross-section', () => {
  it('should close the loop where it starts, so the band has no seam', () => {
    const points = bandProfile(ARC);

    const first = points[0]!;
    const last = points.at(-1)!;

    assert.ok(Math.abs(first.radius - last.radius) < 1e-9);
    assert.ok(Math.abs(first.height - last.height) < 1e-9);
  });

  it('should keep the real inner size, width and thickness of the band', () => {
    const points = bandProfile(ARC);

    const radii = points.map((point) => point.radius);
    const heights = points.map((point) => point.height);

    assert.ok(Math.abs(Math.min(...radii) - ARC.innerDiameterMm / 2) < 1e-9);
    assert.ok(
      Math.abs(
        Math.max(...radii) - (ARC.innerDiameterMm / 2 + ARC.thicknessMm),
      ) < 1e-9,
    );
    assert.ok(
      Math.abs(Math.max(...heights) - Math.min(...heights) - ARC.widthMm) <
        1e-9,
    );
  });
});

describe('metal colour from the colour option', () => {
  for (const [option, expected] of [
    ['Yellow', 'yellow'],
    ['Rose', 'rose'],
    ['rose gold', 'rose'],
    ['White', 'white'],
    ['Platinum', 'white'],
    [undefined, 'yellow'],
  ] as const) {
    it(`should read ${String(option)} as ${expected}`, () => {
      assert.equal(metalColour(option), expected);
    });
  }
});
