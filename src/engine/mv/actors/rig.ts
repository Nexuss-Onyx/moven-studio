/**
 * MV2 Actors — Hierarchical Articulated Vector Rig Evaluator
 *
 * Drives expressive mascot/character/icon rigs with:
 *   - Scheduled facial expressions (`neutral`, `focused`, `happy`, `startled`, `sleepy`, `waving`)
 *   - Deterministic natural eye blinking
 *   - Analytical 2-bone IK arms reaching arbitrary targets (e.g. swatting notifications!)
 *   - Smooth `pill -> rig` body morph factor
 *   - Subtle breathing scale and eye look-at offset
 */

import { evalKeyframes } from '../primitives/splines';
import { hash2D } from '../primitives/boil';
import { solveTwoBoneIK, type TwoBoneIKResult } from '../primitives/ik';
import type { RigActorPayload, RigExpression } from '../v2/schema';

export interface EvaluatedRig {
  expression: RigExpression;
  blinkOpen: number; // 0 = closed, 1 = wide open
  eyeLookX: number;
  eyeLookY: number;
  mouthCurve: number; // -1 frown .. +1 smile
  bodyMorph: number; // 0 = pill, 1 = full rig
  breathScaleY: number;
  leftArm: TwoBoneIKResult;
  rightArm: TwoBoneIKResult;
  hasHands: boolean;
}

function interpVec2Track(
  track: RigActorPayload['leftHandTarget'],
  timeSec: number,
  fallback: { x: number; y: number }
): { x: number; y: number } | null {
  if (!track || track.length === 0) return null;
  const xs = track.map((k) => ({ ...k, v: k.v.x }));
  const ys = track.map((k) => ({ ...k, v: k.v.y }));
  return {
    x: evalKeyframes(xs, timeSec, fallback.x, 'keyframed'),
    y: evalKeyframes(ys, timeSec, fallback.y, 'keyframed'),
  };
}

export function evaluateRig(
  payload: RigActorPayload,
  timeSec: number,
  actorW: number,
  actorH: number
): EvaluatedRig {
  // Resolve current expression
  let expression: RigExpression = 'neutral';
  if (payload.expressions.length > 0) {
    const sorted = [...payload.expressions].sort((a, b) => a.t - b.t);
    for (const ex of sorted) {
      if (timeSec >= ex.t) expression = ex.state;
    }
  }

  // Deterministic eye blink schedule
  const interval = payload.blinkIntervalSec ?? 3.1;
  const seed = payload.blinkSeed ?? 19;
  const cycle = Math.floor(Math.max(0, timeSec) / interval);
  const phase = Math.max(0, timeSec) % interval;
  const jitter = (hash2D(cycle, 3, seed) + 1) * 0.25 * interval * 0.4;
  const blinkStart = 0.65 * interval + jitter;
  const blinkDur = 0.14;
  let blinkOpen = 1;
  if (expression === 'sleepy') {
    blinkOpen = 0.22;
  } else if (phase >= blinkStart && phase <= blinkStart + blinkDur) {
    const u = (phase - blinkStart) / blinkDur;
    blinkOpen = Math.abs(Math.cos(u * Math.PI));
  }

  const eyeLookX =
    expression === 'waving'
      ? 6
      : expression === 'focused'
        ? 4 * Math.sin(timeSec * 1.1)
        : 3 * Math.sin(timeSec * 0.7);
  const eyeLookY = expression === 'happy' ? -3 : expression === 'startled' ? -6 : expression === 'sleepy' ? 4 : 0;
  const mouthCurve =
    expression === 'happy' || expression === 'waving'
      ? 0.9
      : expression === 'startled'
        ? -0.2
        : expression === 'focused'
          ? 0.25
          : expression === 'sleepy'
            ? 0.1
            : 0.45;

  const bodyMorph =
    payload.bodyMorph && payload.bodyMorph.length > 0
      ? evalKeyframes(payload.bodyMorph, timeSec, 1, 'keyframed')
      : 1;

  const breathScaleY = 1 + Math.sin(timeSec * Math.PI * 0.9) * 0.022;

  const upperLen = actorW * 0.24;
  const lowerLen = actorW * 0.24;
  const leftShoulder = { x: -actorW * 0.44, y: actorH * 0.06 };
  const rightShoulder = { x: actorW * 0.44, y: actorH * 0.06 };

  const defaultLeft = {
    x: leftShoulder.x - actorW * 0.18,
    y: expression === 'waving' ? -actorH * 0.28 + Math.sin(timeSec * 9) * 14 : actorH * 0.24,
  };
  const defaultRight = {
    x: rightShoulder.x + actorW * 0.18,
    y: expression === 'waving' ? -actorH * 0.34 + Math.cos(timeSec * 9) * 14 : actorH * 0.24,
  };

  const lTarget = interpVec2Track(payload.leftHandTarget, timeSec, defaultLeft);
  const rTarget = interpVec2Track(payload.rightHandTarget, timeSec, defaultRight);

  const leftArm = solveTwoBoneIK(
    leftShoulder.x,
    leftShoulder.y,
    (lTarget ?? defaultLeft).x,
    (lTarget ?? defaultLeft).y,
    upperLen,
    lowerLen,
    -1
  );
  const rightArm = solveTwoBoneIK(
    rightShoulder.x,
    rightShoulder.y,
    (rTarget ?? defaultRight).x,
    (rTarget ?? defaultRight).y,
    upperLen,
    lowerLen,
    1
  );

  const hasHands = Boolean(lTarget || rTarget || expression === 'waving' || expression === 'startled');

  return {
    expression,
    blinkOpen,
    eyeLookX,
    eyeLookY,
    mouthCurve,
    bodyMorph,
    breathScaleY,
    leftArm,
    rightArm,
    hasHands,
  };
}
