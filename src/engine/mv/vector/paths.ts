/**
 * MV2 Vector Engine — Named Parametric Path Shortcuts & Polyline Parser
 */

import { buildSquircleSvgPath } from './squircle';

export interface PolyPoint {
  x: number;
  y: number;
}

export function roundedStarPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 4
): string {
  const total = points * 2;
  const verts: PolyPoint[] = [];
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI * 0.5 + (i / total) * Math.PI * 2;
    verts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
  }
  let d = '';
  for (let i = 0; i < total; i++) {
    const prev = verts[(i - 1 + total) % total];
    const curr = verts[i];
    const next = verts[(i + 1) % total];
    const sx = curr.x * 0.72 + prev.x * 0.28;
    const sy = curr.y * 0.72 + prev.y * 0.28;
    const ex = curr.x * 0.72 + next.x * 0.28;
    const ey = curr.y * 0.72 + next.y * 0.28;
    if (i === 0) d += `M ${sx.toFixed(2)} ${sy.toFixed(2)}`;
    else d += ` L ${sx.toFixed(2)} ${sy.toFixed(2)}`;
    d += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
  }
  return `${d} Z`;
}

export function heartPath(cx: number, cy: number, size: number): string {
  const s = size * 0.5;
  return [
    `M ${cx} ${(cy + s * 0.85).toFixed(2)}`,
    `C ${(cx - s * 1.1).toFixed(2)} ${(cy + s * 0.1).toFixed(2)}, ${(cx - s * 1.2).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}, ${(cx - s * 0.5).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}`,
    `C ${(cx - s * 0.15).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}, ${cx} ${(cy - s * 0.5).toFixed(2)}, ${cx} ${(cy - s * 0.35).toFixed(2)}`,
    `C ${cx} ${(cy - s * 0.5).toFixed(2)}, ${(cx + s * 0.15).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}, ${(cx + s * 0.5).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}`,
    `C ${(cx + s * 1.2).toFixed(2)} ${(cy - s * 0.85).toFixed(2)}, ${(cx + s * 1.1).toFixed(2)} ${(cy + s * 0.1).toFixed(2)}, ${cx} ${(cy + s * 0.85).toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function caretPath(cx: number, cy: number, h: number, w = 8): string {
  return buildSquircleSvgPath(cx, cy, w, h, 3, 24);
}

/**
 * Resolve shortcut names (`squircle`, `circle`, `pill`, `star4`, `spark`, `heart`, `caret`)
 * into canonical SVG path strings centered around `(0, 0)`.
 */
export function resolveShapePath(spec: string, w = 200, h = 200): string {
  const s = spec.trim().toLowerCase();
  if (s === 'circle' || s === 'orb') return buildSquircleSvgPath(0, 0, Math.min(w, h), Math.min(w, h), 2, 48);
  if (s === 'squircle') return buildSquircleSvgPath(0, 0, w, h, 4, 48);
  if (s === 'pill') return buildSquircleSvgPath(0, 0, w, h * 0.48, 3.2, 48);
  if (s === 'rect' || s === 'card') return buildSquircleSvgPath(0, 0, w, h, 6, 48);
  if (s === 'star4' || s === 'spark') return roundedStarPath(0, 0, Math.min(w, h) * 0.5, Math.min(w, h) * 0.18, 4);
  if (s === 'star5') return roundedStarPath(0, 0, Math.min(w, h) * 0.5, Math.min(w, h) * 0.22, 5);
  if (s === 'heart') return heartPath(0, 0, Math.min(w, h) * 0.9);
  if (s === 'caret') return caretPath(0, 0, h, Math.max(6, w * 0.08));
  return spec;
}

/**
 * Quick deterministic polygon parser for simple M/L/Z paths (fallback & point sampling).
 */
export function parseSimpleSvgPolygon(d: string): PolyPoint[] {
  const pts: PolyPoint[] = [];
  const nums = d.match(/-?\d*\.?\d+/g);
  if (!nums) return pts;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
  }
  return pts;
}

/**
 * Trace an SVG path onto a Canvas2D context (uses native `Path2D` when available,
 * with clean polyline fallback for headless node tests without DOM Path2D).
 */
export function drawSvgPathOnCanvas(
  ctx: CanvasRenderingContext2D,
  d: string,
  opts?: { fill?: string; stroke?: string; strokeWidth?: number; lineCap?: CanvasLineCap; lineJoin?: CanvasLineJoin }
): void {
  if (typeof Path2D !== 'undefined') {
    const p2d = new Path2D(d);
    if (opts?.fill) {
      ctx.fillStyle = opts.fill;
      ctx.fill(p2d);
    }
    if (opts?.stroke && (opts.strokeWidth ?? 0) > 0) {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.strokeWidth ?? 2;
      ctx.lineCap = opts.lineCap ?? 'round';
      ctx.lineJoin = opts.lineJoin ?? 'round';
      ctx.stroke(p2d);
    }
    return;
  }
  const pts = parseSimpleSvgPolygon(d);
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (opts?.fill) {
    ctx.fillStyle = opts.fill;
    ctx.fill();
  }
  if (opts?.stroke && (opts.strokeWidth ?? 0) > 0) {
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.strokeWidth ?? 2;
    ctx.stroke();
  }
}
