/**
 * MV2 Primitives — Secondary Motion, Squash & Stretch, Anticipation, Perpetual Drift
 *
 * Strictly deterministic functions of `(t, seed)`. Zero mutable state.
 */

import { clamp, clamp01, Easing } from '../../math/curves';

/**
 * Four-phase dramatic impulse curve:
 *   1. anticipation dip (negative recoil)
 *   2. fast launch
 *   3. overshoot crest
 *   4. damped settle to 1.0
 */
export function anticipationLaunchCurve(
  u: number,
  opts?: { anticipate?: number; overshoot?: number; dipFrac?: number; crestFrac?: number }
): number {
  const t = clamp01(u);
  const anticipate = opts?.anticipate ?? 0.14;
  const overshoot = opts?.overshoot ?? 0.18;
  const dipFrac = opts?.dipFrac ?? 0.22;
  const crestFrac = opts?.crestFrac ?? 0.62;

  if (t <= 0) return 0;
  if (t >= 1) return 1;

  if (t < dipFrac) {
    const p = t / dipFrac;
    return -anticipate * Math.sin(p * Math.PI);
  }
  if (t < crestFrac) {
    const p = (t - dipFrac) / (crestFrac - dipFrac);
    return (1 + overshoot) * Easing.cubicOut(p);
  }
  const p = (t - crestFrac) / (1 - crestFrac);
  return 1 + overshoot * Math.pow(1 - p, 2) * Math.cos(p * Math.PI * 1.4);
}

/**
 * Volume-preserving squash & stretch driven by velocity magnitude & direction.
 * Always keeps `scaleX * scaleY ≈ 1` (classical animation principle #1).
 */
export function computeSquashStretch(
  vx: number,
  vy: number,
  strength = 0.22,
  maxStretch = 0.42
): { sx: number; sy: number } {
  const speed = Math.hypot(vx, vy);
  if (speed < 1 || strength <= 0) return { sx: 1, sy: 1 };

  const norm = clamp(speed / 1400, 0, 1);
  const amount = clamp(norm * strength, 0, maxStretch);
  // Determine dominant axis for clean stretch orientation
  const ratio = Math.abs(vy) >= Math.abs(vx) ? 1 : -1;
  if (ratio > 0) {
    const sy = 1 + amount;
    return { sx: 1 / sy, sy };
  }
  const sx = 1 + amount;
  return { sx, sy: 1 / sx };
}

/**
 * Smooth multi-octave harmonic drift so held frames stay subtly alive
 * without looking jittery or mechanical.
 */
export function perpetualDrift(
  t: number,
  seed: number,
  amp = 3.5,
  freq = 0.32
): { dx: number; dy: number; drotDeg: number } {
  const s = (seed % 997) * 0.137;
  const w = Math.PI * 2 * freq;
  const dx = amp * (0.65 * Math.sin(w * t + s) + 0.35 * Math.sin(w * 1.73 * t + s * 2.1));
  const dy = amp * (0.65 * Math.cos(w * 0.87 * t + s * 1.4) + 0.35 * Math.sin(w * 2.09 * t + s * 0.7));
  const drotDeg = amp * 0.08 * Math.sin(w * 0.61 * t + s * 3.0);
  return { dx, dy, drotDeg };
}

/**
 * Damped impulse impact shake (e.g. swatting notifications, door snap, climax drop).
 */
export function impactShake(
  t: number,
  atSec: number,
  durationSec: number,
  ampPx: number,
  freqHz = 22
): { sx: number; sy: number } {
  const dt = t - atSec;
  if (dt < 0 || dt > durationSec || durationSec <= 0 || ampPx <= 0) {
    return { sx: 0, sy: 0 };
  }
  const env = Math.pow(1 - dt / durationSec, 2.2);
  const w = Math.PI * 2 * freqHz;
  return {
    sx: Math.sin(w * dt * 1.13) * ampPx * env,
    sy: Math.cos(w * dt * 0.91 + 0.7) * ampPx * env * 0.85,
  };
}

/**
 * Damped follow-through settle for trailing hair/antennae/ribbons/props.
 */
export function followThroughOffset(
  velocity: number,
  lagSec = 0.08,
  maxOffset = 28
): number {
  return clamp(-velocity * lagSec, -maxOffset, maxOffset);
}
