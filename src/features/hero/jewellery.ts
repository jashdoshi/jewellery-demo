/** Rendering layer: constructs the faceted emerald and shared gold geometry. */
import {
  BufferGeometry,
  CapsuleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';

import { createEmeraldMaterial } from './emerald-material';
import { EMERALD_LOOK } from './gem-looks';
import type { GemLook } from './gem-looks';

const FACET_COUNT = 16;

/** Builds an oval brilliant cut with a crown, girdle, and tapered pavilion. */
export function createEmerald(
  look: GemLook = EMERALD_LOOK,
): Mesh<BufferGeometry, ShaderMaterial> {
  const rings = [
    [0.55, 0.46],
    [1, 0.1],
    [1, 0],
    [0.54, -0.5],
    [0.02, -0.72],
  ] as const;
  const positions: number[] = [];
  const point = (ring: number, segment: number): readonly number[] => {
    const [radius, depth] = rings[ring];
    const angle = (segment / FACET_COUNT) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius * 1.32, depth];
  };
  for (let segment = 0; segment < FACET_COUNT; segment += 1) {
    positions.push(
      0,
      0,
      rings[0][1],
      ...point(0, segment),
      ...point(0, segment + 1),
    );
    for (let ring = 0; ring < rings.length - 1; ring += 1) {
      positions.push(
        ...point(ring, segment),
        ...point(ring + 1, segment),
        ...point(ring, segment + 1),
      );
      positions.push(
        ...point(ring, segment + 1),
        ...point(ring + 1, segment),
        ...point(ring + 1, segment + 1),
      );
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, createEmeraldMaterial(geometry, look));
}

/** Creates an open oval basket and four polished prongs around the stone. */
export function createSetting(gold: MeshStandardMaterial): Group {
  const setting = new Group();
  for (const depth of [-0.05, -0.38]) {
    const rim = new Mesh(new TorusGeometry(0.94, 0.032, 12, 64), gold);
    rim.scale.y = 1.32;
    rim.position.z = depth;
    setting.add(rim);
  }
  const prongGeometry = new CapsuleGeometry(0.035, 0.38, 4, 10);
  for (const angle of [
    0.65,
    Math.PI - 0.65,
    Math.PI + 0.65,
    Math.PI * 2 - 0.65,
  ]) {
    const prong = new Mesh(prongGeometry, gold);
    prong.position.set(Math.cos(angle) * 0.91, Math.sin(angle) * 1.23, 0.12);
    prong.rotation.x = Math.PI / 2;
    prong.position.z = -0.08;
    const tip = new Mesh(new SphereGeometry(0.055, 12, 12), gold);
    tip.position.copy(prong.position);
    tip.position.z = 0.15;
    setting.add(tip);
    setting.add(prong);
  }
  const bail = new Mesh(new TorusGeometry(0.14, 0.038, 10, 32), gold);
  bail.scale.y = 1.4;
  bail.position.set(0, 1.45, -0.1);
  setting.add(bail);
  return setting;
}
