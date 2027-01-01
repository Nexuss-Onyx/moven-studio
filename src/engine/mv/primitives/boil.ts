/**
 * MV2 Primitives — 12 fps Hand-Crafted Line Boil Engine
 *
 * Quantizes time into `12 fps` steps and applies seeded smooth jitter so vector
 * illustrations feel tactile, organic, and hand-inked instead of sterile vector CG.
 */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

export function quantizeBoilFrame(timeSec: number, boilFps = 12): number {
  return Math.floor(Math.max(0, timeSec) * Math.max(1, boilFps));
}

export function boilOffset(
  timeSec: number,
  vertexIndex: number,
  seed: number,
  ampPx = 1.6,
  boilFps = 12
): { dx: number; dy: number } {
  if (ampPx <= 0) return { dx: 0, dy: 0 };
  const qf = quantizeBoilFrame(timeSec, boilFps);
  const dx = hash2D(vertexIndex, qf, seed) * ampPx;
  const dy = hash2D(vertexIndex + 911, qf, seed + 17) * ampPx;
  return { dx, dy };
}

/**
 * Deterministic boil transform for whole actors or shape strokes (micro translate + rot).
 */
export function actorBoilTransform(
  timeSec: number,
  seed: number,
  ampPx = 1.2,
  boilFps = 12
): { dx: number; dy: number; drotDeg: number } {
  if (ampPx <= 0) return { dx: 0, dy: 0, drotDeg: 0 };
  const qf = quantizeBoilFrame(timeSec, boilFps);
  return {
    dx: hash2D(11, qf, seed) * ampPx,
    dy: hash2D(23, qf, seed + 31) * ampPx,
    drotDeg: hash2D(37, qf, seed + 67) * ampPx * 0.25,
  };
}
