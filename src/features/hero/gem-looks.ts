/** Domain layer: optical constants for each stone the crystal shader can render. Free of three.js so pages can import it eagerly. */

/** Optical constants for one stone: refractive index, absorption per unit path, body and reflection tints. */
export interface GemLook {
  readonly ior: number;
  readonly absorption: readonly [number, number, number];
  readonly body: readonly [number, number, number];
  readonly reflection: readonly [number, number, number];
  readonly floor: readonly [number, number, number];
}

export const EMERALD_LOOK: GemLook = {
  ior: 1.58,
  absorption: [2.4, 0.1, 0.2],
  body: [0.12, 0.82, 0.65],
  reflection: [0.6, 0.95, 0.9],
  floor: [0.001, 0.018, 0.013],
};

/** A colourless stone: high index for brilliance, no absorption, a faint warm floor from the gold below. */
export const DIAMOND_LOOK: GemLook = {
  ior: 2.42,
  absorption: [0.02, 0.02, 0.03],
  body: [1.7, 1.72, 1.78],
  reflection: [1, 1, 1.04],
  floor: [0.16, 0.155, 0.15],
};
