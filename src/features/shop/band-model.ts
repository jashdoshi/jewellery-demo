/**
 * Domain: the shape and finish of a plain band, as pure data for the 3D view. No three.js here, so it can be tested
 * on its own; `band-viewer.ts` turns it into a mesh.
 */

/** A band's real dimensions, in millimetres. */
export interface BandDimensions {
  /** Inner diameter: Indian size 14 is about 17.3 mm. */
  readonly innerDiameterMm: number;
  /** Width across the finger. */
  readonly widthMm: number;
  /** Metal thickness at the crown of the dome. */
  readonly thicknessMm: number;
}

/** Products that have a 3D model, by Shopify handle. Only plain bands for now: their shape is fully known. */
export const BAND_MODELS: Readonly<Record<string, BandDimensions>> = {
  'arc-band': { innerDiameterMm: 17.3, widthMm: 3.5, thicknessMm: 1.6 },
};

export const BAND_PROFILE = {
  /** Points around the cross-section; enough for a smooth highlight on a polished dome. */
  steps: 48,
  /**
   * Superellipse exponent for the cross-section. Below 1 squares it off: 0.55 gives the soft shoulders of a comfort-fit
   * court band, rounded outside and gently curved inside.
   */
  exponent: 0.55,
} as const;

export type MetalColour = 'yellow' | 'rose' | 'white';

/** Base colours for polished 18KT metal under a white studio light. Chosen by eye against the product photographs. */
export const METAL_TINTS: Readonly<Record<MetalColour, string>> = {
  yellow: '#f0c25e',
  rose: '#e0a088',
  white: '#dcdbd6',
};

/** Reads a colour option ("Yellow", "rose gold") as a metal colour, falling back to yellow. */
export function metalColour(option: string | undefined): MetalColour {
  const text = option?.toLowerCase() ?? '';
  if (text.includes('rose')) return 'rose';
  if (text.includes('white') || text.includes('platinum')) return 'white';
  return 'yellow';
}

/** A point of the cross-section: `radius` from the ring's axis, `height` along it. */
export interface ProfilePoint {
  readonly radius: number;
  readonly height: number;
}

/**
 * The band's cross-section as a closed loop, ready to be spun around the ring's axis. Sized in millimetres.
 *
 * @example bandProfile(BAND_MODELS['arc-band']) // 49 points from the inner face round the dome and back
 */
export function bandProfile(
  band: BandDimensions,
  steps: number = BAND_PROFILE.steps,
): readonly ProfilePoint[] {
  const innerRadius = band.innerDiameterMm / 2;
  const halfThickness = band.thicknessMm / 2;
  const halfWidth = band.widthMm / 2;
  const centre = innerRadius + halfThickness;
  const curve = (value: number): number =>
    Math.sign(value) * Math.abs(value) ** BAND_PROFILE.exponent;
  return Array.from({ length: steps + 1 }, (_, index): ProfilePoint => {
    // Start at the bottom of the inner face and go round anticlockwise, so the loop closes where it began.
    const angle = Math.PI + ((index % steps) / steps) * Math.PI * 2;
    return {
      radius: centre + halfThickness * curve(Math.cos(angle)),
      height: halfWidth * curve(Math.sin(angle)),
    };
  });
}
