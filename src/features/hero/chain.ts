/** Rendering layer: builds a fixed necklace whose links share one draw call. */
import { InstancedMesh, Object3D, TorusGeometry } from 'three';
import type { MeshStandardMaterial } from 'three';

import { CHAIN_LINK_COUNT, getChainPoint } from './choreography';

/** Creates interleaved links; the scene reveals them symmetrically from the bail. */
export function createChain(gold: MeshStandardMaterial): InstancedMesh {
  const chain = new InstancedMesh(
    new TorusGeometry(0.049, 0.012, 8, 16),
    gold,
    CHAIN_LINK_COUNT,
  );
  const link = new Object3D();
  // O(n), computed once; scroll changes only the visible count and parent transform.
  for (let index = 0; index < CHAIN_LINK_COUNT; index += 1) {
    const point = getChainPoint(index);
    link.position.set(point.x, point.y, point.z);
    link.rotation.set(0, point.linkTilt, point.tangentAngle);
    link.scale.set(0.78, 1.15, 1);
    link.updateMatrix();
    chain.setMatrixAt(index, link.matrix);
  }
  chain.instanceMatrix.needsUpdate = true;
  chain.frustumCulled = false;
  chain.count = 0;
  return chain;
}
