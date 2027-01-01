/**
 * MV2 Vector Engine — Topology-Safe Path Morphing (`flubber` backed + cached)
 */

import * as flubberNs from 'flubber';
import { clamp01 } from '../../math/curves';
import { resolveEase } from '../primitives/splines';
import type { MvV2MorphKey } from '../v2/schema';
import { resolveShapePath } from './paths';

type FlubberInterp = (from: string, to: string, opts?: { maxSegmentLength?: number }) => (t: number) => string;
const flubberInterpolate: FlubberInterp =
  (flubberNs as unknown as { interpolate?: FlubberInterp; default?: { interpolate?: FlubberInterp } }).interpolate ??
  (flubberNs as unknown as { default?: { interpolate?: FlubberInterp } }).default!.interpolate!;

const morphCache = new Map<string, (t: number) => string>();
const MAX_CACHE = 128;

export function getMorphInterpolator(fromPath: string, toPath: string, maxSegmentLength = 6): (t: number) => string {
  const key = `${maxSegmentLength}|${fromPath}|${toPath}`;
  const cached = morphCache.get(key);
  if (cached) return cached;

  let fn: (t: number) => string;
  try {
    fn = flubberInterpolate(fromPath, toPath, { maxSegmentLength });
  } catch {
    fn = (t: number) => (t < 0.5 ? fromPath : toPath);
  }

  if (morphCache.size >= MAX_CACHE) {
    const firstKey = morphCache.keys().next().value;
    if (firstKey) morphCache.delete(firstKey);
  }
  morphCache.set(key, fn);
  return fn;
}

export function morphBetweenPaths(fromSpec: string, toSpec: string, t: number, w = 200, h = 200): string {
  const u = clamp01(t);
  const a = resolveShapePath(fromSpec, w, h);
  const b = resolveShapePath(toSpec, w, h);
  if (u <= 0) return a;
  if (u >= 1) return b;
  return getMorphInterpolator(a, b)(u);
}

/**
 * Evaluate a sequence of `MvV2MorphKey[]` at global film time `timeSec`.
 */
export function evalMorphSequence(
  keys: MvV2MorphKey[] | undefined,
  fallbackPath: string,
  timeSec: number,
  w = 200,
  h = 200
): string {
  if (!keys || keys.length === 0) return resolveShapePath(fallbackPath, w, h);
  if (keys.length === 1) return resolveShapePath(keys[0].path, w, h);
  const sorted = keys[0].t <= keys[keys.length - 1].t ? keys : [...keys].sort((a, b) => a.t - b.t);
  if (timeSec <= sorted[0].t) return resolveShapePath(sorted[0].path, w, h);
  if (timeSec >= sorted[sorted.length - 1].t) return resolveShapePath(sorted[sorted.length - 1].path, w, h);

  let lo = 0;
  let hi = sorted.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid].t <= timeSec) lo = mid;
    else hi = mid;
  }
  const a = sorted[lo];
  const b = sorted[hi];
  const dt = b.t - a.t;
  if (dt <= 1e-6) return resolveShapePath(b.path, w, h);
  const u = resolveEase(b.easing)((timeSec - a.t) / dt);
  return morphBetweenPaths(a.path, b.path, u, w, h);
}
