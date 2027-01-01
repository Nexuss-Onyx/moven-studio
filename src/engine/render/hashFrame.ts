/**
 * Deterministic Frame Hashing Utilities (Node & Browser safe)
 *
 * - `hashEvaluatedFrame(state)` hashes the exact pure numeric frame state emitted by
 *   `evaluateRenderPlanFrame`, enabling fast headless determinism verification in Node.
 * - `hashCanvasPixels(ctx, width, height)` hashes RGBA pixel data via FNV-1a folded 64-bit hex.
 */

import type { EvaluatedFrameState } from '../mv/schema';
import { computeChecksum } from '../mvn/hash';

function roundFloat(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function sanitizeForHash(value: unknown): unknown {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? roundFloat(value) : 0;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeForHash);
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = sanitizeForHash(v);
    }
    return out;
  }
  return value;
}

export function hashEvaluatedFrame(state: EvaluatedFrameState): string {
  const canonical: EvaluatedFrameState = {
    ...state,
    timeSec: state.clampedTimeSec,
  };
  return computeChecksum(JSON.stringify(sanitizeForHash(canonical)));
}

export function hashPixelBytes(bytes: Uint8ClampedArray | Uint8Array): string {
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  const step = bytes.length > 500_000 ? 4 : 1;
  for (let i = 0; i < bytes.length; i += step) {
    const b = bytes[i];
    h1 ^= b;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= b + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function hashCanvasPixels(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): string {
  const img = ctx.getImageData(0, 0, Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
  return hashPixelBytes(img.data);
}
