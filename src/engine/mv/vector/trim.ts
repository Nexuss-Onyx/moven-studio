/**
 * MV2 Vector Engine — Trim Paths & Arc-Length Sampling (`svg-path-properties`)
 */

import { svgPathProperties } from 'svg-path-properties';
import { clamp01 } from '../../math/curves';

export interface SampledPathSegment {
  points: Array<{ x: number; y: number }>;
  totalLength: number;
  endPoint: { x: number; y: number };
  endTangent: { x: number; y: number };
}

interface PathPropsLike {
  getTotalLength(): number;
  getPointAtLength(len: number): { x: number; y: number };
  getTangentAtLength(len: number): { x: number; y: number };
}

const propsCache = new Map<string, PathPropsLike>();
const MAX_CACHE = 128;

function getProps(d: string): PathPropsLike {
  const cached = propsCache.get(d);
  if (cached) return cached;
  const Ctor = svgPathProperties as unknown as new (path: string) => PathPropsLike;
  const p = new Ctor(d);
  if (propsCache.size >= MAX_CACHE) {
    const first = propsCache.keys().next().value;
    if (first) propsCache.delete(first);
  }
  propsCache.set(d, p);
  return p;
}

/**
 * Sample a trimmed slice `[trimStart, trimEnd]` (shifted by `trimOffset`) along an SVG path.
 */
export function sampleTrimmedPath(
  d: string,
  trimStart = 0,
  trimEnd = 1,
  trimOffset = 0,
  samples = 48
): SampledPathSegment {
  try {
    const props = getProps(d);
    const totalLength = props.getTotalLength();
    if (totalLength <= 1e-4) {
      return {
        points: [],
        totalLength: 0,
        endPoint: { x: 0, y: 0 },
        endTangent: { x: 1, y: 0 },
      };
    }

    const s = clamp01(trimStart + trimOffset);
    const e = clamp01(trimEnd + trimOffset);
    if (e <= s + 1e-4) {
      const pt = props.getPointAtLength(s * totalLength);
      const tg = props.getTangentAtLength(s * totalLength);
      return {
        points: [{ x: pt.x, y: pt.y }],
        totalLength,
        endPoint: { x: pt.x, y: pt.y },
        endTangent: { x: tg.x, y: tg.y },
      };
    }

    const count = Math.max(4, samples);
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= count; i++) {
      const u = s + ((e - s) * i) / count;
      const pt = props.getPointAtLength(u * totalLength);
      pts.push({ x: pt.x, y: pt.y });
    }
    const endPt = pts[pts.length - 1];
    const tg = props.getTangentAtLength(e * totalLength);
    return {
      points: pts,
      totalLength,
      endPoint: endPt,
      endTangent: { x: tg.x, y: tg.y },
    };
  } catch {
    return {
      points: [],
      totalLength: 0,
      endPoint: { x: 0, y: 0 },
      endTangent: { x: 1, y: 0 },
    };
  }
}

export function pointAlongSvgPath(
  d: string,
  u: number
): { x: number; y: number; tx: number; ty: number; totalLength: number } {
  try {
    const props = getProps(d);
    const totalLength = props.getTotalLength();
    const len = clamp01(u) * totalLength;
    const pt = props.getPointAtLength(len);
    const tg = props.getTangentAtLength(len);
    return { x: pt.x, y: pt.y, tx: tg.x, ty: tg.y, totalLength };
  } catch {
    return { x: 0, y: 0, tx: 1, ty: 0, totalLength: 0 };
  }
}
