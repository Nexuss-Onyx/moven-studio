/**
 * `.mv` Motion Primitives — Deterministic Scene Transition Evaluators
 * Pure bounded math supporting cut, crossfade, wipe, iris, camera handoff, morph handoff,
 * plus full aliases for existing MVN TransitionType presets.
 */

import { clamp01, lerp } from '../../math/curves';
import { evaluateEasing, type MvEasingSpec } from './easing';

export const MV_TRANSITION_KINDS = [
  'cut',
  'fade',
  'crossfade',
  'wipe_left',
  'wipe_right',
  'wipe_up',
  'wipe_down',
  'iris_open',
  'iris_close',
  'camera_handoff',
  'morph_handoff',
  // Backward-compatible MVN2 aliases
  'emerald_wipe',
  'iris_zoom_out',
  'camera_pull',
  'hard_obsidian',
  'sunrise_bloom',
  'iris_cream_clear',
  'cross_morph',
] as const;

export type MvTransitionKind = (typeof MV_TRANSITION_KINDS)[number];

export interface MvTransitionSpec {
  kind: MvTransitionKind;
  durationSec?: number;
  easing?: MvEasingSpec;
  direction?: 'left' | 'right' | 'up' | 'down';
  tintColor?: string;
}

export interface EvaluatedTransitionState {
  kind: MvTransitionKind;
  /** True while the transition is actively blending outgoing & incoming scenes */
  active: boolean;
  /** Raw bounded progress 0..1 */
  rawProgress: number;
  /** Eased bounded progress 0..1 */
  progress: number;
  /** Incoming scene visual transform */
  incomingAlpha: number;
  incomingOffsetX: number; // fraction of stageW
  incomingOffsetY: number; // fraction of stageH
  incomingScale: number;
  /** Outgoing scene visual transform */
  outgoingAlpha: number;
  outgoingOffsetX: number;
  outgoingOffsetY: number;
  outgoingScale: number;
  /** Optional clip mask instruction */
  clipKind: 'none' | 'wipe_left' | 'wipe_right' | 'wipe_up' | 'wipe_down' | 'iris';
  clipAmount: number; // 0 = hidden, 1 = fully revealed
  tintColor?: string;
  tintAlpha: number;
}

export function isKnownTransitionKind(kind: string): kind is MvTransitionKind {
  return (MV_TRANSITION_KINDS as readonly string[]).includes(kind);
}

/**
 * Normalize legacy MVN transition names into canonical Stage 1 primitives.
 */
export function canonicalTransitionKind(kind: MvTransitionKind): MvTransitionKind {
  switch (kind) {
    case 'fade':
      return 'crossfade';
    case 'emerald_wipe':
      return 'wipe_left';
    case 'iris_zoom_out':
    case 'iris_cream_clear':
      return 'iris_open';
    case 'camera_pull':
      return 'camera_handoff';
    case 'cross_morph':
      return 'morph_handoff';
    default:
      return kind;
  }
}

/**
 * Evaluate transition state at `elapsedInSceneSec` since the incoming scene started.
 * Guaranteed bounded outputs (`alpha` in [0,1], `clipAmount` in [0,1], `progress` in [0,1]).
 */
export function evaluateTransition(
  spec: MvTransitionSpec | undefined,
  elapsedInSceneSec: number
): EvaluatedTransitionState {
  const kind: MvTransitionKind = spec?.kind ?? 'cut';
  const duration = kind === 'cut' ? 0 : Math.max(0.05, Math.min(4.0, spec?.durationSec ?? 0.55));
  const rawProgress = duration <= 0 ? 1 : clamp01(elapsedInSceneSec / duration);
  const active = duration > 0 && elapsedInSceneSec >= 0 && elapsedInSceneSec < duration;
  const p = clamp01(evaluateEasing(spec?.easing ?? 'sleekInOut', rawProgress));
  const canonical = canonicalTransitionKind(kind);

  const base: EvaluatedTransitionState = {
    kind,
    active,
    rawProgress,
    progress: p,
    incomingAlpha: 1,
    incomingOffsetX: 0,
    incomingOffsetY: 0,
    incomingScale: 1,
    outgoingAlpha: 0,
    outgoingOffsetX: 0,
    outgoingOffsetY: 0,
    outgoingScale: 1,
    clipKind: 'none',
    clipAmount: 1,
    tintColor: spec?.tintColor,
    tintAlpha: 0,
  };

  if (!active || kind === 'cut') {
    return base;
  }

  switch (canonical) {
    case 'crossfade':
      return {
        ...base,
        incomingAlpha: p,
        outgoingAlpha: 1 - p,
      };
    case 'wipe_left':
    case 'wipe_right':
    case 'wipe_up':
    case 'wipe_down': {
      const dir =
        spec?.direction ??
        (canonical === 'wipe_right'
          ? 'right'
          : canonical === 'wipe_up'
            ? 'up'
            : canonical === 'wipe_down'
              ? 'down'
              : 'left');
      const clipKind = `wipe_${dir}` as EvaluatedTransitionState['clipKind'];
      return {
        ...base,
        incomingAlpha: 1,
        outgoingAlpha: 1,
        clipKind,
        clipAmount: p,
      };
    }
    case 'iris_open':
      return {
        ...base,
        incomingAlpha: 1,
        outgoingAlpha: 1,
        clipKind: 'iris',
        clipAmount: p,
        incomingScale: lerp(1.06, 1, p),
      };
    case 'iris_close':
      return {
        ...base,
        incomingAlpha: p,
        outgoingAlpha: 1 - p,
        clipKind: 'iris',
        clipAmount: clamp01(0.2 + 0.8 * p),
        outgoingScale: lerp(1, 0.92, p),
      };
    case 'camera_handoff':
      return {
        ...base,
        incomingAlpha: clamp01(p * 1.15),
        outgoingAlpha: clamp01(1 - p),
        incomingOffsetX: lerp(0.14, 0, p),
        outgoingOffsetX: lerp(0, -0.14, p),
        incomingScale: lerp(1.08, 1, p),
        outgoingScale: lerp(1, 0.94, p),
      };
    case 'morph_handoff':
      return {
        ...base,
        incomingAlpha: p,
        outgoingAlpha: 1 - p,
        incomingScale: lerp(0.95, 1, p),
        outgoingScale: lerp(1, 1.05, p),
      };
    case 'hard_obsidian': {
      const flashCurve = Math.sin(rawProgress * Math.PI);
      return {
        ...base,
        incomingAlpha: p >= 0.45 ? clamp01((p - 0.45) / 0.55) : 0,
        outgoingAlpha: p < 0.55 ? clamp01(1 - p / 0.55) : 0,
        tintColor: spec?.tintColor ?? '#090D0B',
        tintAlpha: clamp01(flashCurve * 0.85),
      };
    }
    case 'sunrise_bloom': {
      const bloom = Math.sin(rawProgress * Math.PI);
      return {
        ...base,
        incomingAlpha: clamp01(p),
        outgoingAlpha: clamp01(1 - p),
        incomingScale: lerp(1.04, 1, p),
        tintColor: spec?.tintColor ?? '#FFD166',
        tintAlpha: clamp01(bloom * 0.42),
      };
    }
    default:
      return {
        ...base,
        incomingAlpha: p,
        outgoingAlpha: 1 - p,
      };
  }
}
