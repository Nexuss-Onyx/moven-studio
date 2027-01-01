/**
 * `.mv` Motion Primitives — Deterministic Keyframe Track Interpolation
 * Supports easing, custom cubic-bezier, analytical spring, step, and hold modes.
 */

import { clamp01, lerp } from '../../math/curves';
import { evaluateEasing, type MvEasingSpec } from './easing';
import { evaluateSpringValue, type MvSpringConfig, type MvSpringPresetName } from './spring';

export interface MvPrimitiveKeyframe {
  /** Scene-relative time in seconds */
  t: number;
  v: number;
  /** Interpolation applied from THIS keyframe to the NEXT keyframe */
  mode?: 'ease' | 'spring' | 'hold' | 'step';
  easing?: MvEasingSpec;
  spring?: MvSpringConfig | MvSpringPresetName;
}

export interface MvKeyframeTrackOptions {
  delaySec?: number;
  staggerSec?: number;
  staggerIndex?: number;
  clampMin?: number;
  clampMax?: number;
}

export function sortKeyframes(keyframes: MvPrimitiveKeyframe[]): MvPrimitiveKeyframe[] {
  return [...keyframes].sort((a, b) => a.t - b.t);
}

/**
 * Pure keyframe track evaluator.
 * - Safe clamping for times before first keyframe or after last keyframe
 * - Supports optional delay & stagger offset
 * - Same inputs + same `localTimeSec` always return the exact same float
 */
export function evaluateKeyframes(
  keyframes: MvPrimitiveKeyframe[],
  localTimeSec: number,
  fallback = 0,
  opts?: MvKeyframeTrackOptions
): number {
  if (!keyframes || keyframes.length === 0) return fallback;
  const offset = (opts?.delaySec ?? 0) + (opts?.staggerSec ?? 0) * (opts?.staggerIndex ?? 0);
  const t = (Number.isFinite(localTimeSec) ? localTimeSec : 0) - offset;

  const sorted = sortKeyframes(keyframes);
  const applyBounds = (val: number) => {
    let out = Number.isFinite(val) ? val : fallback;
    if (typeof opts?.clampMin === 'number') out = Math.max(opts.clampMin, out);
    if (typeof opts?.clampMax === 'number') out = Math.min(opts.clampMax, out);
    return out;
  };

  if (sorted.length === 1 || t <= sorted[0].t) {
    return applyBounds(sorted[0].v);
  }
  const last = sorted[sorted.length - 1];
  if (t >= last.t) {
    return applyBounds(last.v);
  }

  // Binary search active segment [lo, lo + 1] in O(log n)
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid].t <= t) lo = mid;
    else hi = mid;
  }

  const k0 = sorted[lo];
  const k1 = sorted[lo + 1];
  const span = k1.t - k0.t;
  if (span <= 1e-6) return applyBounds(k1.v);

  const mode = k0.mode ?? (k0.spring ? 'spring' : 'ease');
  if (mode === 'hold' || mode === 'step') {
    return applyBounds(t >= k1.t ? k1.v : k0.v);
  }
  if (mode === 'spring') {
    const elapsed = t - k0.t;
    return applyBounds(evaluateSpringValue(elapsed, k0.v, k1.v, k0.spring).value);
  }
  const u = clamp01((t - k0.t) / span);
  const eased = evaluateEasing(k0.easing ?? 'sleekOut', u);
  return applyBounds(lerp(k0.v, k1.v, eased));
}
