/**
 * MV2 Physics — Deflection Impulse Zone Evaluator
 */

import type { MvV2Deflector } from '../v2/schema';

export function applyDeflectors(
  x: number,
  y: number,
  vx: number,
  vy: number,
  vrot: number,
  t: number,
  dt: number,
  deflectors: MvV2Deflector[] | undefined
): { vx: number; vy: number; vrot: number } {
  if (!deflectors || deflectors.length === 0) return { vx, vy, vrot };
  let nvx = vx;
  let nvy = vy;
  let nvrot = vrot;

  for (const d of deflectors) {
    if (t < d.atSec || t > d.atSec + d.durationSec) continue;
    const dx = x - d.x;
    const dy = y - d.y;
    const dist = Math.hypot(dx, dy);
    if (dist < d.radiusPx) {
      const nx = dist > 1e-4 ? dx / dist : 1;
      const ny = dist > 1e-4 ? dy / dist : -0.6;
      const falloff = 1 - dist / d.radiusPx;
      const impulse = d.impulseSpeed * falloff * dt * 6;
      nvx += nx * impulse;
      nvy += ny * impulse - Math.abs(impulse) * 0.25;
      nvrot += (d.spinRadPerSec ?? 9) * falloff * Math.sign(nx || 1) * dt * 4;
    }
  }
  return { vx: nvx, vy: nvy, vrot: nvrot };
}
