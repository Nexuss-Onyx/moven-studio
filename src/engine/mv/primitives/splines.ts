/**
 * MV2 Primitives — C¹/C² Splines, Hermite Tangents & Keyframed Track Evaluator
 */

import {
  buildNaturalCubicSpline,
  clamp01,
  Easing,
  evalCubicSpline,
  evalCubicSplineDeriv,
  type CubicSpline1D,
} from '../../math/curves';
import { evalSpring } from '../../math/spring';
import type { MvEasingSpec } from './easing';
import type { MvV2Keyframe, MvV2Track } from '../v2/schema';

export function resolveEase(spec?: MvEasingSpec): (t: number) => number {
  if (!spec) return Easing.sleekInOut;
  if (typeof spec === 'string') {
    const map: Record<string, (t: number) => number> = {
      linear: Easing.linear,
      easeOutExpo: Easing.easeOutExpo,
      easeInExpo: Easing.easeInExpo,
      easeInOutCubic: Easing.easeInOutCubic,
      easeOutQuart: Easing.easeOutQuart,
      easeInOutQuart: Easing.easeInOutQuart,
      sleekOut: Easing.sleekOut,
      sleekInOut: Easing.sleekInOut,
      snappyPop: Easing.snappyPop,
      gentleIn: Easing.gentleIn,
      cubicIn: Easing.cubicIn,
      cubicOut: Easing.cubicOut,
    };
    return map[spec] ?? Easing.sleekInOut;
  }
  return Easing.sleekInOut;
}

/**
 * Evaluate a cubic Hermite segment between (t0, p0, m0) and (t1, p1, m1).
 */
export function evalHermite(
  t0: number,
  t1: number,
  p0: number,
  p1: number,
  m0: number,
  m1: number,
  t: number
): number {
  const dt = t1 - t0;
  if (dt <= 1e-8) return p1;
  const u = clamp01((t - t0) / dt);
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * p0 + h10 * dt * m0 + h01 * p1 + h11 * dt * m1;
}

export function evalHermiteDeriv(
  t0: number,
  t1: number,
  p0: number,
  p1: number,
  m0: number,
  m1: number,
  t: number
): number {
  const dt = t1 - t0;
  if (dt <= 1e-8) return 0;
  const u = clamp01((t - t0) / dt);
  const u2 = u * u;
  const dh00 = 6 * u2 - 6 * u;
  const dh10 = 3 * u2 - 4 * u + 1;
  const dh01 = -6 * u2 + 6 * u;
  const dh11 = 3 * u2 - 2 * u;
  return (dh00 * p0 + dh10 * dt * m0 + dh01 * p1 + dh11 * dt * m1) / dt;
}

/**
 * Compute Catmull-Rom / monotone-friendly auto tangents when velIn/velOut are omitted.
 */
function autoTangent(kfs: MvV2Keyframe<number>[], idx: number): number {
  const n = kfs.length;
  if (n < 2) return 0;
  if (idx === 0) {
    const dt = kfs[1].t - kfs[0].t;
    return dt > 1e-6 ? (kfs[1].v - kfs[0].v) / dt : 0;
  }
  if (idx === n - 1) {
    const dt = kfs[n - 1].t - kfs[n - 2].t;
    return dt > 1e-6 ? (kfs[n - 1].v - kfs[n - 2].v) / dt : 0;
  }
  const dt = kfs[idx + 1].t - kfs[idx - 1].t;
  return dt > 1e-6 ? (kfs[idx + 1].v - kfs[idx - 1].v) / dt : 0;
}

/**
 * Build a strictly increasing natural cubic spline cache for a keyframe list.
 */
export function buildKeyframeSpline(kfs: MvV2Keyframe<number>[]): CubicSpline1D | null {
  if (kfs.length < 2) return null;
  const sorted = [...kfs].sort((a, b) => a.t - b.t);
  const xs: number[] = [];
  const ys: number[] = [];
  for (const k of sorted) {
    if (xs.length > 0 && k.t <= xs[xs.length - 1] + 1e-6) {
      ys[ys.length - 1] = k.v;
    } else {
      xs.push(k.t);
      ys.push(k.v);
    }
  }
  if (xs.length < 2) return null;
  return buildNaturalCubicSpline(xs, ys);
}

/**
 * Evaluate a keyframe array at global time `t`. Supports:
 * - `linear`
 * - `natural_cubic` (C² continuous)
 * - `hermite` (explicit velIn/velOut handoffs)
 * - `keyframed` (per-segment ease/spring/hold/step)
 */
export function evalKeyframes(
  kfs: MvV2Keyframe<number>[] | undefined,
  t: number,
  fallback: number,
  splineMode: MvV2Track['spline'] = 'keyframed',
  splineCache?: CubicSpline1D | null
): number {
  if (!kfs || kfs.length === 0) return fallback;
  if (kfs.length === 1) return kfs[0].v;

  const sorted = kfs[0].t <= kfs[kfs.length - 1].t ? kfs : [...kfs].sort((a, b) => a.t - b.t);
  if (t <= sorted[0].t) return sorted[0].v;
  if (t >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].v;

  if (splineMode === 'natural_cubic') {
    const sp = splineCache ?? buildKeyframeSpline(sorted);
    if (sp) return evalCubicSpline(sp, t);
  }

  // Binary search segment [lo, lo+1]
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = sorted[lo];
  const b = sorted[hi];
  const dt = b.t - a.t;
  if (dt <= 1e-8) return b.v;

  if (b.mode === 'hold' || b.mode === 'step') {
    return a.v;
  }

  if (splineMode === 'linear') {
    return a.v + (b.v - a.v) * clamp01((t - a.t) / dt);
  }

  if (splineMode === 'hermite' || a.velOut !== undefined || b.velIn !== undefined) {
    const m0 = a.velOut ?? autoTangent(sorted, lo);
    const m1 = b.velIn ?? autoTangent(sorted, hi);
    return evalHermite(a.t, b.t, a.v, b.v, m0, m1, t);
  }

  if (b.mode === 'spring') {
    const sp = evalSpring(t - a.t, a.v, b.v, {
      stiffness: b.stiffness ?? 260,
      damping: b.damping ?? 20,
      mass: b.mass ?? 1,
    });
    return sp.position;
  }

  const easeFn = resolveEase(b.easing);
  return a.v + (b.v - a.v) * easeFn((t - a.t) / dt);
}

/**
 * First derivative (velocity units/sec) of keyframe curve at time `t`.
 */
export function evalKeyframesVelocity(
  kfs: MvV2Keyframe<number>[] | undefined,
  t: number,
  splineMode: MvV2Track['spline'] = 'keyframed',
  splineCache?: CubicSpline1D | null
): number {
  if (!kfs || kfs.length < 2) return 0;
  if (splineMode === 'natural_cubic') {
    const sp = splineCache ?? buildKeyframeSpline(kfs);
    if (sp) return evalCubicSplineDeriv(sp, t);
  }
  const h = 1 / 120;
  const v0 = evalKeyframes(kfs, t - h, 0, splineMode, splineCache);
  const v1 = evalKeyframes(kfs, t + h, 0, splineMode, splineCache);
  return (v1 - v0) / (2 * h);
}

/**
 * Match velocity continuity across a pair of segments meeting at `tJoin`.
 * Useful for verifying C¹ handoffs in tests and choreographer.
 */
export function velocityJumpAt(
  kfs: MvV2Keyframe<number>[],
  tJoin: number,
  splineMode: MvV2Track['spline'] = 'hermite'
): number {
  const eps = 1e-3;
  const before = evalKeyframesVelocity(kfs, tJoin - eps, splineMode);
  const after = evalKeyframesVelocity(kfs, tJoin + eps, splineMode);
  return Math.abs(after - before);
}
