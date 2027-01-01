/**
 * MV2 Primitives — OkLab / OkLCH Animated Color Tracks
 *
 * Reuses the existing high-precision math in `src/engine/math/color.ts`.
 */

import { mixHexOkLab, mixHexOkLch, samplePaletteRamp, withAlpha } from '../../math/color';
import type { MvV2ColorKeyframe, MvV2ColorSpace } from '../v2/schema';
import { resolveEase } from './splines';

export { mixHexOkLab, mixHexOkLch, samplePaletteRamp, withAlpha };

export function evalColorTrack(
  tracks: MvV2ColorKeyframe[] | undefined,
  t: number,
  fallback: string,
  space: MvV2ColorSpace = 'oklab'
): string {
  if (!tracks || tracks.length === 0) return fallback;
  if (tracks.length === 1) return tracks[0].color;
  const sorted = tracks[0].t <= tracks[tracks.length - 1].t ? tracks : [...tracks].sort((a, b) => a.t - b.t);
  if (t <= sorted[0].t) return sorted[0].color;
  if (t >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].color;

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
  if (dt <= 1e-6) return b.color;
  const u = resolveEase(b.easing)((t - a.t) / dt);
  return space === 'oklch' ? mixHexOkLch(a.color, b.color, u) : mixHexOkLab(a.color, b.color, u);
}

/**
 * Derive a harmonic luminous highlight tint for rim lights & specular accents.
 */
export function rimHighlight(hex: string, strength = 0.55): string {
  return mixHexOkLab(hex, '#FFFFFF', Math.max(0, Math.min(1, strength)));
}

/**
 * Derive a deep cool ambient shadow tone without muddy gray collapse.
 */
export function ambientShadow(hex: string, depth = 0.58): string {
  return mixHexOkLab(hex, '#090C18', Math.max(0, Math.min(1, depth)));
}
