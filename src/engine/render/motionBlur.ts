/**
 * MV2 Render Engine — Velocity-Triggered Deterministic Motion Blur Helper
 *
 * Computes subframe timestamp offsets whenever an actor or camera exceeds the
 * shutter velocity threshold, keeping slow frames ultra crisp and fast whips buttery.
 */

import type { MvV2PostFxSpec } from '../mv/v2/schema';

export function getMotionBlurOffsets(
  speedPxPerSec: number,
  fps: number,
  spec: MvV2PostFxSpec['motionBlur']
): number[] {
  if (!spec?.enabled) return [0];
  const threshold = spec.velocityThreshold ?? 420;
  if (speedPxPerSec < threshold) return [0];
  const samples = Math.max(2, Math.min(5, spec.samples ?? 3));
  const shutterFrac = (spec.shutterAngle ?? 180) / 360;
  const spanSec = shutterFrac / Math.max(12, fps);
  const offsets: number[] = [];
  for (let i = 0; i < samples; i++) {
    const u = samples > 1 ? i / (samples - 1) - 0.5 : 0;
    offsets.push(u * spanSec);
  }
  return offsets;
}
