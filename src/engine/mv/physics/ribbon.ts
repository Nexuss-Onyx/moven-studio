/**
 * MV2 Physics — Luminous Spring-Tension Tether Ribbon Solver
 *
 * Computes smooth catenary/quadratic ribbons linking two world coordinates or
 * actors with subtle harmonic wave breathing and glowing energy beads.
 */

export interface RibbonGeometry {
  points: Array<{ x: number; y: number }>;
  beads: Array<{ x: number; y: number; u: number; pulse: number }>;
}

export function evaluateRibbonGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  timeSec: number,
  opts?: { sag?: number; waveAmp?: number; waveFreq?: number; segments?: number; beadCount?: number }
): RibbonGeometry {
  const segments = Math.max(8, opts?.segments ?? 36);
  const sag = opts?.sag ?? 95;
  const waveAmp = opts?.waveAmp ?? 12;
  const waveFreq = opts?.waveFreq ?? 2.2;
  const beadCount = Math.max(0, opts?.beadCount ?? 5);

  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5 + sag + Math.sin(timeSec * 1.9) * 14;

  const sampleAt = (u: number) => {
    const inv = 1 - u;
    const bx = inv * inv * x1 + 2 * inv * u * midX + u * u * x2;
    const by = inv * inv * y1 + 2 * inv * u * midY + u * u * y2;
    const env = Math.sin(u * Math.PI);
    const wave = Math.sin(u * Math.PI * waveFreq - timeSec * 4.2) * waveAmp * env;
    return { x: bx, y: by + wave };
  };

  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    points.push(sampleAt(i / segments));
  }

  const beads: RibbonGeometry['beads'] = [];
  for (let b = 0; b < beadCount; b++) {
    const u = ((timeSec * 0.34 + b / Math.max(1, beadCount)) % 1 + 1) % 1;
    const pt = sampleAt(u);
    beads.push({
      x: pt.x,
      y: pt.y,
      u,
      pulse: 0.7 + 0.3 * Math.sin(timeSec * 6 + b * 1.7),
    });
  }

  return { points, beads };
}
