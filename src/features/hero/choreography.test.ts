/** Motion contracts: chain clearance, sequencing, continuity, and reverse scrubbing. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CHAIN_LINK_BOUND,
  CHAIN_LINK_COUNT,
  GEMSTONE_HALF_HEIGHT,
  getChainPoint,
  getScenePose,
  PORTRAIT_START,
  SCENE_EXIT_START,
} from './choreography';

describe('jewellery choreography', () => {
  it('keeps every visible chain link above the stone through the whole story', () => {
    const frames = Array.from(
      { length: 1_001 },
      (_unused: unknown, index: number): number => index / 1_000,
    );
    let minimumClearance = Number.POSITIVE_INFINITY;

    for (const progress of frames) {
      const pose = getScenePose(progress);
      for (let index = 0; index < pose.chainCount; index += 1) {
        const link = getChainPoint(index);
        const clearance =
          (link.y - CHAIN_LINK_BOUND - pose.stoneY - GEMSTONE_HALF_HEIGHT) *
          pose.scale;
        minimumClearance = Math.min(minimumClearance, clearance);
      }
    }

    assert.ok(
      minimumClearance > 0.05,
      `Chain intersects stone: clearance ${minimumClearance}`,
    );
  });
  it('finishes seating and alignment before any chain link appears', () => {
    const frames = Array.from(
      { length: 1_001 },
      (_unused: unknown, index: number): number => index / 1_000,
    );

    const unfinishedPoses = frames
      .map(getScenePose)
      .filter(
        (pose): boolean =>
          pose.chainCount > 0 &&
          (pose.stoneY !== 0 ||
            pose.settingY !== 0 ||
            pose.settingZ !== 0 ||
            pose.stoneRotationY !== 0 ||
            pose.stoneRotationZ !== 0),
      );

    assert.equal(unfinishedPoses.length, 0);
  });
  it('reveals the necklace symmetrically from the bail', () => {
    const left = getChainPoint(80);

    const right = getChainPoint(81);

    assert.deepEqual([right.x, right.y, right.z], [-left.x, left.y, left.z]);
  });
  it('moves continuously through the sequence without position or scale jumps', () => {
    const frames = Array.from(
      { length: 1_001 },
      (_unused: unknown, index: number) => getScenePose(index / 1_000),
    );
    let maximumStep = 0;

    for (let index = 1; index < frames.length; index += 1) {
      const before = frames[index - 1];
      const after = frames[index];
      maximumStep = Math.max(
        maximumStep,
        Math.abs(after.stoneY - before.stoneY),
        Math.abs(after.settingY - before.settingY),
        Math.abs(after.settingZ - before.settingZ),
        Math.abs(after.stoneRotationY - before.stoneRotationY),
        Math.abs(after.scale - before.scale),
      );
    }

    assert.ok(
      maximumStep < 0.04,
      `Discontinuous animation step: ${maximumStep}`,
    );
  });
  it('holds a complete necklace before handing off to photography', () => {
    const pose = getScenePose(0.82);

    const handoffBeginsAfterRender = PORTRAIT_START === SCENE_EXIT_START;

    assert.ok(pose.chainCount === CHAIN_LINK_COUNT && handoffBeginsAfterRender);
  });
  it('returns identical poses when scrubbing backwards', () => {
    const forward = [0, 0.3, 0.44, 0.65, 0.82, 1].map(getScenePose);

    const backward = [1, 0.82, 0.65, 0.44, 0.3, 0].map(getScenePose).reverse();

    assert.deepEqual(backward, forward);
  });
});
