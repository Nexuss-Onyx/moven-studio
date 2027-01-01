/**
 * `.mv` Motion Primitives — Analytical Closed-Form Spring Evaluator
 * Reuses exact damped harmonic oscillator math from `src/engine/math/spring.ts`.
 */

import { evalSpring, SpringPresets, type SpringParams } from '../../math/spring';

export const MV_SPRING_PRESETS = [
  'snappy',
  'bouncy',
  'sleek',
  'critical',
  'camera',
  'micro',
  'jelly',
] as const;

export type MvSpringPresetName = (typeof MV_SPRING_PRESETS)[number];

export interface MvSpringConfig {
  preset?: MvSpringPresetName;
  stiffness?: number;
  damping?: number;
  mass?: number;
  initialVelocity?: number;
}

export function resolveSpringParams(config?: MvSpringConfig | MvSpringPresetName): {
  params: SpringParams;
  initialVelocity: number;
} {
  if (!config) {
    return { params: SpringPresets.sleek, initialVelocity: 0 };
  }
  if (typeof config === 'string') {
    return {
      params: SpringPresets[config] ?? SpringPresets.sleek,
      initialVelocity: 0,
    };
  }
  const base = config.preset ? SpringPresets[config.preset] : SpringPresets.sleek;
  return {
    params: {
      stiffness: Math.max(10, Math.min(2000, config.stiffness ?? base.stiffness)),
      damping: Math.max(0.5, Math.min(200, config.damping ?? base.damping)),
      mass: Math.max(0.1, Math.min(20, config.mass ?? base.mass ?? 1)),
    },
    initialVelocity: config.initialVelocity ?? 0,
  };
}

/**
 * Pure deterministic spring evaluation from `from` -> `to` at elapsed time `elapsedSec`.
 * Clamps safely for negative/non-finite elapsed times.
 */
export function evaluateSpringValue(
  elapsedSec: number,
  from: number,
  to: number,
  config?: MvSpringConfig | MvSpringPresetName
): { value: number; velocity: number } {
  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return { value: from, velocity: 0 };
  }
  const { params, initialVelocity } = resolveSpringParams(config);
  const clampedT = Math.min(elapsedSec, 20);
  const sample = evalSpring(clampedT, from, to, params, initialVelocity);
  return { value: sample.position, velocity: sample.velocity };
}

/**
 * Normalized 0 -> 1 spring progress over a nominal segment duration.
 */
export function evaluateSpringProgress(
  elapsedSec: number,
  config?: MvSpringConfig | MvSpringPresetName
): number {
  return evaluateSpringValue(elapsedSec, 0, 1, config).value;
}
