/** Rendering contracts: the crystal must remain convex for internal ray tracing. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Vector3 } from 'three';
import type { Vector4 } from 'three';

import { createDiamond } from './jewellery';

describe('diamond geometry', () => {
  it('keeps all vertices inside every optical boundary', () => {
    const diamond = createDiamond();
    const positions = diamond.geometry.getAttribute('position');
    const planes = diamond.material.uniforms.uPlanes.value as Vector4[];
    const planeCount = diamond.material.uniforms.uPlaneCount.value as number;
    const point = new Vector3();
    let maximumOutsideDistance = 0;

    for (let index = 0; index < positions.count; index += 1) {
      point.fromBufferAttribute(positions, index);
      for (const plane of planes.slice(0, planeCount)) {
        maximumOutsideDistance = Math.max(
          maximumOutsideDistance,
          plane.x * point.x + plane.y * point.y + plane.z * point.z - plane.w,
        );
      }
    }

    assert.ok(
      maximumOutsideDistance < 0.001,
      `Non-convex optical boundary: ${maximumOutsideDistance}`,
    );
    diamond.geometry.dispose();
    diamond.material.dispose();
  });
});
