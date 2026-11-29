/** Domain layer: maps scroll progress to the reference's jewellery story. */
export const STORY_STAGES = [
  { title: 'Cut to be seen.', label: 'The stone', progress: 0 },
  { title: 'Set in gold.', label: 'The setting', progress: 0.4 },
  { title: 'Made to wear.', label: 'The signature', progress: 0.76 },
] as const;

/** Clamps a value to the inclusive unit interval. */
export function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/** Returns a smooth, reversible transition between two scroll positions. */
export function transition(
  progress: number,
  start: number,
  end: number,
): number {
  const position = clampUnit((progress - start) / (end - start));
  return position * position * (3 - 2 * position);
}

/** Resolves the active narrative without storing derived state. */
export function getStage(progress: number): number {
  if (progress >= 0.7) return 2;
  if (progress >= 0.34) return 1;
  return 0;
}
