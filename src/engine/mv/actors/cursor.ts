/**
 * MV2 Actors — Live Collaborator Cursor & Click Ripple Evaluator
 */

import { clamp01, Easing } from '../../math/curves';
import type { CursorActorPayload } from '../v2/schema';

export interface CursorClickRipple {
  progress: number; // 0..1
  radiusPx: number;
  opacity: number;
  color: string;
}

export interface EvaluatedCursor {
  visible: boolean;
  caretAlpha: number;
  pressScale: number;
  ripples: CursorClickRipple[];
}

export function evaluateCursor(payload: CursorActorPayload, timeSec: number): EvaluatedCursor {
  const blinkHz = payload.blinkHz ?? 1.1;
  const caretAlpha = payload.style === 'caret' ? (Math.sin(timeSec * Math.PI * 2 * blinkHz) > -0.2 ? 1 : 0.22) : 1;

  let pressScale = 1;
  const ripples: CursorClickRipple[] = [];

  if (payload.clicks) {
    for (const clk of payload.clicks) {
      const dt = timeSec - clk.atSec;
      if (dt >= 0 && dt <= 0.16) {
        const p = dt / 0.16;
        pressScale = Math.min(pressScale, 1 - 0.18 * Math.sin(p * Math.PI));
      }
      if (dt >= 0 && dt <= 0.52) {
        const u = clamp01(dt / 0.52);
        ripples.push({
          progress: u,
          radiusPx: (clk.radiusPx ?? 46) * (0.25 + 0.75 * Easing.easeOutQuart(u)),
          opacity: (1 - u) * 0.75,
          color: clk.color ?? payload.color,
        });
      }
    }
  }

  return { visible: true, caretAlpha, pressScale, ripples };
}
