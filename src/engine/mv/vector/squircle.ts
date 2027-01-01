/**
 * MV2 Vector Engine — G² Continuous Superellipse (Squircle) Path Builder
 *
 * Uses `|x/a|^n + |y/b|^n = 1` with `n = 4` (Apple-grade continuous curvature)
 * or `n = 2` (pure circle/ellipse) -> crisp corners with zero tangent snap.
 */

export interface SquirclePoint {
  x: number;
  y: number;
}

export function buildSquirclePoints(
  cx: number,
  cy: number,
  w: number,
  h: number,
  exponent = 4,
  segments = 64
): SquirclePoint[] {
  const a = Math.max(0.5, w * 0.5);
  const b = Math.max(0.5, h * 0.5);
  const n = Math.max(1.2, Math.min(12, exponent));
  const power = 2 / n;
  const pts: SquirclePoint[] = [];

  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const x = cx + Math.sign(ct) * Math.pow(Math.abs(ct), power) * a;
    const y = cy + Math.sign(st) * Math.pow(Math.abs(st), power) * b;
    pts.push({ x, y });
  }
  return pts;
}

export function buildSquircleSvgPath(
  cx: number,
  cy: number,
  w: number,
  h: number,
  exponent = 4,
  segments = 64
): string {
  const pts = buildSquirclePoints(cx, cy, w, h, exponent, segments);
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`;
  }
  return `${d} Z`;
}

export function traceSquirclePath2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  exponent = 4,
  segments = 56
): void {
  const pts = buildSquirclePoints(cx, cy, w, h, exponent, segments);
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}
