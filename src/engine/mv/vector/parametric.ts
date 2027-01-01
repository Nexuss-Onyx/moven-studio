/**
 * MV2 Vector Engine — Parametric Technical & Motion-Design Shapes
 *
 * Tick rulers, radial countdown dials, flat->circular dial morph geometry,
 * rounded callout brackets, and morphable waveform bar profiles.
 */

import { lerp } from '../../math/curves';

export interface RulerTickGeom {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isMajor: boolean;
  index: number;
}

/**
 * Generate a ruler that smoothly bends from a flat horizontal tick strip (`morph=0`)
 * into a circular radial countdown ring (`morph=1`)!
 */
export function buildMorphingRulerTicks(
  tickCount: number,
  flatWidth: number,
  radius: number,
  morph: number,
  majorEvery = 5,
  minorLen = 14,
  majorLen = 28
): RulerTickGeom[] {
  const m = Math.max(0, Math.min(1, morph));
  const out: RulerTickGeom[] = [];
  const count = Math.max(2, Math.floor(tickCount));

  for (let i = 0; i < count; i++) {
    const u = i / count;
    const isMajor = i % majorEvery === 0;
    const len = isMajor ? majorLen : minorLen;

    // Flat ruler coords centered at (0, 0)
    const fx1 = (u - 0.5) * flatWidth;
    const fy1 = -len * 0.5;
    const fx2 = fx1;
    const fy2 = len * 0.5;

    // Circular radial dial coords centered at (0, 0), starting at 12 o'clock
    const ang = -Math.PI * 0.5 + u * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const cx1 = ca * (radius - len * 0.5);
    const cy1 = sa * (radius - len * 0.5);
    const cx2 = ca * (radius + len * 0.5);
    const cy2 = sa * (radius + len * 0.5);

    out.push({
      x1: lerp(fx1, cx1, m),
      y1: lerp(fy1, cy1, m),
      x2: lerp(fx2, cx2, m),
      y2: lerp(fy2, cy2, m),
      isMajor,
      index: i,
    });
  }
  return out;
}

/**
 * Compute deterministic rounded waveform bar heights combining harmonic speech/music
 * cadence with real baked audio RMS/low/mid/high envelopes.
 */
export function computeWaveformBars(
  barCount: number,
  timeSec: number,
  audio: { rms: number; low: number; mid: number; high: number },
  reactivity = 0.72,
  minH = 12,
  maxH = 140
): number[] {
  const n = Math.max(1, Math.floor(barCount));
  const out: number[] = [];
  const r = Math.max(0, Math.min(1, reactivity));

  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5;
    // Bell-curve silhouette keeps edges graceful and center punchy
    const bell = 0.42 + 0.58 * Math.sin(u * Math.PI);
    const proc =
      0.5 +
      0.28 * Math.sin(timeSec * 6.2 + i * 0.85) +
      0.22 * Math.sin(timeSec * 11.4 - i * 1.37);

    // Blend frequency bands across spectrum horizontally
    const band =
      u < 0.33
        ? audio.low
        : u < 0.68
          ? audio.mid
          : audio.high;
    const audioEnergy = Math.min(1, audio.rms * 0.65 + band * 0.75);
    const combined = (proc * (1 - r) + (0.18 + audioEnergy * 0.95) * r) * bell;
    out.push(minH + Math.max(0, Math.min(1, combined)) * (maxH - minH));
  }
  return out;
}
