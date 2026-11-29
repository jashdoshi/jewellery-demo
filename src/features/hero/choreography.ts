/** Domain layer: one reversible timeline and collision-free necklace path. */
import { clampUnit, transition } from './story';

export const CHAIN_LINK_COUNT = 240;
export const CHAIN_LINK_BOUND = 0.08;
export const GEMSTONE_HALF_HEIGHT = 1.32;
export const SCENE_EXIT_START = 0.9;
export const SCENE_EXIT_END = 0.98;
export const PORTRAIT_START = SCENE_EXIT_START;
export const PORTRAIT_END = 0.98;

export interface ScenePose {
  readonly stoneY: number;
  readonly stoneRotationY: number;
  readonly stoneRotationZ: number;
  readonly settingY: number;
  readonly settingZ: number;
  readonly settingOpacity: number;
  readonly scale: number;
  readonly assemblyY: number;
  readonly chainCount: number;
  readonly shadowOpacity: number;
}
export interface ChainPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tangentAngle: number;
  readonly linkTilt: number;
}

/** Sequences the stone, seating, attachment and pullback without overlapping tasks. */
export function getScenePose(progress: number): ScenePose {
  const position = clampUnit(progress);
  const seat = transition(position, 0.28, 0.5);
  const pullback = transition(position, 0.57, 0.78);
  const align = transition(position, 0.24, 0.36);
  const turn = transition(position, 0, 0.24);
  return {
    stoneY: 0,
    stoneRotationY: (-0.42 + turn * 0.78) * (1 - align),
    stoneRotationZ: -0.16 * (1 - align),
    settingY: 0,
    settingZ: -1.5 * (1 - seat),
    settingOpacity: transition(position, 0.28, 0.42),
    scale: 1.3 - pullback * 0.77,
    assemblyY: -pullback * 1.1,
    chainCount: Math.floor(CHAIN_LINK_COUNT * transition(position, 0.6, 0.78)),
    shadowOpacity: 1 - pullback,
  };
}

/** Returns mirrored links ordered from the bail up both sides of a fixed necklace. */
export function getChainPoint(index: number): ChainPoint {
  const pair = Math.floor(index / 2);
  const direction = index % 2 === 0 ? 1 : -1;
  const angle = ((pair + 0.5) / (CHAIN_LINK_COUNT / 2)) * Math.PI;
  return {
    x: direction * 3 * Math.sin(angle),
    y: 1.52 + 5 * Math.sin(angle / 2),
    z: -0.16,
    tangentAngle:
      Math.atan2(2.5 * Math.cos(angle / 2), direction * 3 * Math.cos(angle)) -
      Math.PI / 2,
    linkTilt: pair % 2 === 0 ? 0 : Math.PI / 2.5,
  };
}
