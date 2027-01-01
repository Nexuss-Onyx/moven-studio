/**
 * `.mv` Motion Primitives — Pure Deterministic Easing & Bezier Evaluators
 * Zero DOM, zero time side effects, strictly clamped outputs for out-of-range inputs.
 */

import { clamp01, cubicBezierEase, Easing } from '../../math/curves';

export const MV_EASING_PRESETS = [
  'linear',
  'easeIn',
  'easeOut',
  'easeInOut',
  'cubicIn',
  'cubicOut',
  'easeInOutCubic',
  'easeOutQuart',
  'easeInOutQuart',
  'easeOutExpo',
  'easeInExpo',
  'sleekOut',
  'sleekInOut',
  'snappyPop',
  'gentleIn',
  'hold',
] as const;

export type MvEasingPreset = (typeof MV_EASING_PRESETS)[number];

export interface MvBezierSpec {
  type: 'bezier';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type MvEasingSpec = MvEasingPreset | MvBezierSpec;

const PRESET_MAP: Record<MvEasingPreset, (t: number) => number> = {
  linear: (t) => clamp01(t),
  easeIn: (t) => cubicBezierEase(0.42, 0, 1, 1, clamp01(t)),
  easeOut: (t) => cubicBezierEase(0, 0, 0.58, 1, clamp01(t)),
  easeInOut: (t) => cubicBezierEase(0.42, 0, 0.58, 1, clamp01(t)),
  cubicIn: (t) => {
    const c = clamp01(t);
    return c * c * c;
  },
  cubicOut: (t) => {
    const c = clamp01(t);
    return 1 - Math.pow(1 - c, 3);
  },
  easeInOutCubic: (t) => Easing.easeInOutCubic(clamp01(t)),
  easeOutQuart: (t) => Easing.easeOutQuart(clamp01(t)),
  easeInOutQuart: (t) => Easing.easeInOutQuart(clamp01(t)),
  easeOutExpo: (t) => Easing.easeOutExpo(clamp01(t)),
  easeInExpo: (t) => Easing.easeInExpo(clamp01(t)),
  sleekOut: (t) => Easing.sleekOut(clamp01(t)),
  sleekInOut: (t) => Easing.sleekInOut(clamp01(t)),
  snappyPop: (t) => Easing.snappyPop(clamp01(t)),
  gentleIn: (t) => Easing.gentleIn(clamp01(t)),
  hold: (t) => (t >= 1 ? 1 : 0),
};

export function isKnownEasingPreset(name: string): name is MvEasingPreset {
  return name in PRESET_MAP;
}

/**
 * Evaluate any preset or cubic-bezier easing spec safely at normalized time `u`.
 * Note: `snappyPop` and custom beziers with y > 1 or y < 0 may intentionally overshoot
 * between 0 and 1, while endpoints u <= 0 and u >= 1 always clamp cleanly to 0 and 1.
 */
export function evaluateEasing(spec: MvEasingSpec | undefined, u: number): number {
  if (!Number.isFinite(u) || u <= 0) return 0;
  if (u >= 1) return 1;
  if (!spec) return PRESET_MAP.sleekOut(u);
  if (typeof spec === 'string') {
    const fn = PRESET_MAP[spec] ?? PRESET_MAP.linear;
    return fn(u);
  }
  const x1 = clamp01(spec.x1);
  const x2 = clamp01(spec.x2);
  return cubicBezierEase(x1, spec.y1, x2, spec.y2, u);
}
