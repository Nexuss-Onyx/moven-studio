/**
 * Moven Studio Toolkit (v2.0)
 *
 * Pure-in-t cinematography helpers directly mirroring pro motion craft:
 * - MovenCamera: log-space zoom interpolation + continuous velocity drift (zero pop)
 * - MovenTypist: natural human keystroke timing (20-26 cps + punctuation hesitation)
 *   whose exact timestamps drive both canvas text AND the musical score ticks
 * - MovenMarks: 12fps-boiled hand-drawn annotation strokes (circle, underline,
 *   arrow, check, cross, burst, bracket, scribble) drawn on and erased by undrawing
 * - MovenCutPaper: organic N-vertex polygon generator + point-for-point blob<->rect morph
 * - MovenCursor: counter-scaled (~30px regardless of zoom) arced pointer with 120ms click ring
 * - SafeZoneGuides: Reels/TikTok/Shorts/16:9 safe margin constants
 */

import { Easing, clamp01, createRng, lerp, smoothstep, withAlpha } from '../math';
import { STAGE_H, STAGE_W, traceRoundedRect } from './primitives';

/* -------------------------------------------------------------------------- */
/* Safe-Zone Constants (1920x1080 / 1080x1920 specs)                          */
/* -------------------------------------------------------------------------- */
export const SAFE_ZONES = {
  '16:9': { top: 64, bottom: 72, left: 96, right: 96 },
  '9:16_reels': { top: 250, bottom: 420, left: 64, right: 120 },
  '9:16_shorts': { top: 180, bottom: 670, left: 64, right: 120 },
  '1:1': { top: 72, bottom: 72, left: 72, right: 72 },
} as const;

/* -------------------------------------------------------------------------- */
/* MovenCamera — Log-space zoom interpolation with continuous hold drift      */
/* -------------------------------------------------------------------------- */
export interface CameraKey {
  t: number;
  cx: number;
  cy: number;
  z: number; // magnification > 0
  from?: number; // move start time (defaults to prev.t + prev.hold)
  hold?: number; // hold duration after reaching key
  cut?: boolean; // hard cut at t
  ease?: (u: number) => number;
  drift?: [number, number, number]; // [dx/s, dy/s, dlogz/s] carried continuously
}

export interface CameraState {
  cx: number;
  cy: number;
  z: number;
}

export class MovenCamera {
  private readonly keys: CameraKey[];

  constructor(keys: CameraKey[]) {
    this.keys = [...keys].sort((a, b) => a.t - b.t);
  }

  at(t: number): CameraState {
    const keys = this.keys;
    if (keys.length === 0) return { cx: STAGE_W * 0.5, cy: STAGE_H * 0.5, z: 1 };
    if (t <= keys[0].t) {
      return { cx: keys[0].cx, cy: keys[0].cy, z: Math.max(0.05, keys[0].z) };
    }

    let idx = 0;
    while (idx + 1 < keys.length && keys[idx + 1].t <= t) {
      idx++;
    }
    const curr = keys[idx];
    const next = keys[idx + 1];

    // Carry drift across hold phase without pops
    const holdDur = curr.drift ? Math.max(0, t - curr.t) : 0;
    const baseCx = curr.cx + (curr.drift?.[0] ?? 0) * holdDur;
    const baseCy = curr.cy + (curr.drift?.[1] ?? 0) * holdDur;
    const baseLogZ = Math.log(Math.max(0.05, curr.z)) + (curr.drift?.[2] ?? 0) * holdDur;

    if (!next) {
      return { cx: baseCx, cy: baseCy, z: Math.exp(baseLogZ) };
    }

    if (next.cut) {
      return { cx: baseCx, cy: baseCy, z: Math.exp(baseLogZ) };
    }

    const moveStart = next.from ?? curr.t + (curr.hold ?? 0);
    if (t <= moveStart) {
      return { cx: baseCx, cy: baseCy, z: Math.exp(baseLogZ) };
    }

    const span = Math.max(0.001, next.t - moveStart);
    const easeFn = next.ease ?? Easing.sleekInOut;
    const u = easeFn(clamp01((t - moveStart) / span));

    const driftAtStart = curr.drift ? Math.max(0, moveStart - curr.t) : 0;
    const aCx = curr.cx + (curr.drift?.[0] ?? 0) * driftAtStart;
    const aCy = curr.cy + (curr.drift?.[1] ?? 0) * driftAtStart;
    const aLogZ = Math.log(Math.max(0.05, curr.z)) + (curr.drift?.[2] ?? 0) * driftAtStart;
    const bLogZ = Math.log(Math.max(0.05, next.z));

    return {
      cx: lerp(aCx, next.cx, u),
      cy: lerp(aCy, next.cy, u),
      z: Math.exp(lerp(aLogZ, bLogZ, u)), // True perceptual log-space zoom!
    };
  }

  apply(ctx: CanvasRenderingContext2D, t: number): CameraState {
    const st = this.at(t);
    ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);
    ctx.scale(st.z, st.z);
    ctx.translate(-st.cx, -st.cy);
    return st;
  }
}

/* -------------------------------------------------------------------------- */
/* MovenTypist — Human-cadence keystroke generator (drives text + score ticks)*/
/* -------------------------------------------------------------------------- */
export interface TypistResult {
  text: string;
  times: number[]; // exact keystroke seconds -> feed straight to score.ticks()
  end: number;
  count(t: number): number;
  at(t: number): string;
}

export function createTypist(text: string, startSec: number, cps = 24, seed = 7): TypistResult {
  const rng = createRng(seed);
  const times: number[] = [];
  let cursor = startSec;
  const baseStep = 1 / Math.max(4, cps);

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const jitter = (rng() - 0.5) * baseStep * 0.55;
    const pause =
      ch === ' ' ? baseStep * 0.45 : ch === '.' || ch === ',' || ch === '?' || ch === '!' ? baseStep * 2.1 : 0;
    cursor += Math.max(0.015, baseStep + jitter + pause);
    times.push(Number(cursor.toFixed(4)));
  }

  const end = times.length > 0 ? times[times.length - 1] : startSec;
  const count = (t: number): number => {
    if (t < startSec) return 0;
    if (t >= end) return text.length;
    // O(log n) binary search for exact keystroke count at time t
    let lo = 0;
    let hi = times.length - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (times[mid] <= t) {
        ans = mid + 1;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  };

  return {
    text,
    times,
    end,
    count,
    at: (t: number) => text.slice(0, count(t)),
  };
}

/* -------------------------------------------------------------------------- */
/* MovenCutPaper — Organic polygon generator + point-for-point blob morphing  */
/* -------------------------------------------------------------------------- */
export interface Point2D {
  x: number;
  y: number;
}

export function cutPaperPolygon(seed: number, vertices = 7, irregularity = 0.24): Point2D[] {
  const rng = createRng(seed);
  const pts: Point2D[] = [];
  for (let i = 0; i < vertices; i++) {
    const a = (i / vertices) * Math.PI * 2 - Math.PI * 0.5;
    const r = 1 - irregularity * 0.5 + rng() * irregularity;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

export function polyLerp(a: Point2D[], b: Point2D[], p: number): Point2D[] {
  const t = clamp01(p);
  const n = Math.min(a.length, b.length);
  const out: Point2D[] = new Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = { x: lerp(a[i].x, b[i].x, t), y: lerp(a[i].y, b[i].y, t) };
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* MovenMarks — 12fps-boiled hand-drawn editorial annotations                 */
/* -------------------------------------------------------------------------- */
export interface MarkSpec {
  kind: 'underline' | 'circle' | 'arrow' | 'burst' | 'check';
  t: number;
  t0: number;
  dur?: number;
  out?: number;
  outDur?: number;
  color?: string;
  width?: number;
  seed?: number;
  // geometry
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  from?: Point2D;
  to?: Point2D;
  r?: number;
  n?: number;
}

export function drawMark(ctx: CanvasRenderingContext2D, spec: MarkSpec): void {
  const dur = spec.dur ?? 0.38;
  const outDur = spec.outDur ?? 0.28;
  if (spec.t < spec.t0) return;

  const drawIn = Easing.sleekOut(clamp01((spec.t - spec.t0) / dur));
  const eraseOut = spec.out !== undefined ? Easing.gentleIn(clamp01((spec.t - spec.out) / outDur)) : 0;
  const p = drawIn * (1 - eraseOut);
  if (p <= 0.01) return;

  // Authentic 12fps hand-drawn boil
  const boilFrame = Math.floor(spec.t * 12) % 3;
  const rng = createRng((spec.seed ?? 19) * 101 + boilFrame * 37);
  const j = (amp = 2.2) => (rng() - 0.5) * amp;

  ctx.save();
  ctx.strokeStyle = spec.color ?? '#F59E0B';
  ctx.lineWidth = spec.width ?? 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (spec.kind === 'underline') {
    const x = spec.x ?? 0;
    const y = spec.y ?? 0;
    const w = spec.w ?? 200;
    const segs = 12;
    ctx.beginPath();
    for (let i = 0; i <= Math.ceil(segs * p); i++) {
      const u = Math.min(p, i / segs);
      const px = x + u * w;
      const py = y + Math.sin(u * Math.PI * 2) * 3.5 + j(2.4);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (spec.kind === 'circle') {
    const cx = (spec.x ?? 0) + (spec.w ?? 160) * 0.5;
    const cy = (spec.y ?? 0) + (spec.h ?? 80) * 0.5;
    const rx = (spec.w ?? 160) * 0.58;
    const ry = (spec.h ?? 80) * 0.62;
    const segs = 28;
    const endIdx = Math.ceil(segs * p);
    ctx.beginPath();
    for (let i = 0; i <= endIdx; i++) {
      const u = Math.min(p, i / segs);
      const a = -Math.PI * 0.6 + u * Math.PI * 2.15;
      const px = cx + Math.cos(a) * rx + j(2.2);
      const py = cy + Math.sin(a) * ry + j(2.2);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (spec.kind === 'burst') {
    const cx = spec.x ?? 0;
    const cy = spec.y ?? 0;
    const r = spec.r ?? 64;
    const n = spec.n ?? 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + j(0.08);
      const r0 = r * 0.58;
      const r1 = r * (0.58 + 0.42 * p);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  } else if (spec.kind === 'check') {
    const cx = spec.x ?? 0;
    const cy = spec.y ?? 0;
    const s = spec.r ?? 28;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.6, cy);
    const mid = clamp01(p * 2);
    ctx.lineTo(lerp(cx - s * 0.6, cx - s * 0.1, mid), lerp(cy, cy + s * 0.52, mid));
    if (p > 0.5) {
      const tail = clamp01((p - 0.5) * 2);
      ctx.lineTo(lerp(cx - s * 0.1, cx + s * 0.72, tail), lerp(cy + s * 0.52, cy - s * 0.56, tail));
    }
    ctx.stroke();
  } else if (spec.kind === 'arrow' && spec.from && spec.to) {
    const fx = spec.from.x;
    const fy = spec.from.y;
    const tx = spec.to.x;
    const ty = spec.to.y;
    const mx = (fx + tx) * 0.5 + (ty - fy) * 0.14;
    const my = (fy + ty) * 0.5 - (tx - fx) * 0.14;
    const segs = 16;
    ctx.beginPath();
    let ex = fx;
    let ey = fy;
    for (let i = 0; i <= Math.ceil(segs * p); i++) {
      const u = Math.min(p, i / segs);
      const qx = (1 - u) * (1 - u) * fx + 2 * (1 - u) * u * mx + u * u * tx;
      const qy = (1 - u) * (1 - u) * fy + 2 * (1 - u) * u * my + u * u * ty;
      if (i === 0) ctx.moveTo(qx, qy);
      else ctx.lineTo(qx, qy);
      ex = qx;
      ey = qy;
    }
    ctx.stroke();
    if (p > 0.8) {
      const ang = Math.atan2(ty - my, tx - mx);
      const head = 22 * clamp01((p - 0.8) / 0.2);
      ctx.beginPath();
      ctx.moveTo(ex - Math.cos(ang - 0.5) * head, ey - Math.sin(ang - 0.5) * head);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex - Math.cos(ang + 0.5) * head, ey - Math.sin(ang + 0.5) * head);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* MovenCursor — Counter-scaled pointer with anticipation arc & 120ms ring    */
/* -------------------------------------------------------------------------- */
export function drawPointerCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  cameraZoom = 1,
  clickTimes: number[] = [],
  alpha = 1
): void {
  if (alpha <= 0.01) return;
  // Counter-scale so pointer stays a crisp ~30px regardless of camera zoom
  const s = 1 / Math.max(0.25, cameraZoom);

  // Check if within 120ms expanding click ring window
  let ringP = -1;
  let pressDip = 1;
  for (const ct of clickTimes) {
    const dt = t - ct;
    if (dt >= 0 && dt <= 0.22) {
      ringP = dt / 0.22;
      pressDip = dt < 0.09 ? 0.84 : lerp(0.84, 1, (dt - 0.09) / 0.13);
      break;
    }
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);

  if (ringP >= 0) {
    ctx.strokeStyle = withAlpha('#48DF65', (1 - ringP) * 0.85);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + ringP * 32, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.scale(pressDip, pressDip);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#141615';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 29);
  ctx.lineTo(8, 22);
  ctx.lineTo(14, 34);
  ctx.lineTo(19, 31.5);
  ctx.lineTo(13, 20);
  ctx.lineTo(23, 19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* MovenSpotlight — Smooth focus cutout dimming surrounding stage             */
/* -------------------------------------------------------------------------- */
export function drawSpotlight(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  amount: number,
  radius = 24
): void {
  const a = clamp01(amount);
  if (a <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(8, 10, 14, ${(a * 0.56).toFixed(3)})`;
  ctx.beginPath();
  ctx.rect(0, 0, STAGE_W, STAGE_H);
  const rr = Math.min(radius, rw * 0.5, rh * 0.5);
  ctx.moveTo(rx + rr, ry);
  ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
  ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
  ctx.arcTo(rx, ry + rh, rx, ry, rr);
  ctx.arcTo(rx, ry, rx + rw, ry, rr);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Deterministic Trail Motion Blur Helper                                     */
/* -------------------------------------------------------------------------- */
export function drawWithMotionTrail(
  ctx: CanvasRenderingContext2D,
  drawFn: (sampleT: number, alpha: number) => void,
  t: number,
  taps = 3,
  shutterSec = 0.028
): void {
  for (let i = taps - 1; i >= 1; i--) {
    const dt = (i / taps) * shutterSec;
    const a = (1 - i / (taps + 0.5)) * 0.28;
    ctx.save();
    ctx.globalAlpha = a;
    drawFn(t - dt, a);
    ctx.restore();
  }
  drawFn(t, 1);
}

/* -------------------------------------------------------------------------- */
/* Optional aspect safe-zone overlay (non-exported preview guide)             */
/* -------------------------------------------------------------------------- */
export function drawSafeZoneGuide(ctx: CanvasRenderingContext2D, preset: keyof typeof SAFE_ZONES = '16:9'): void {
  const z = SAFE_ZONES[preset];
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 223, 101, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  traceRoundedRect(ctx, z.left, z.top, STAGE_W - z.left - z.right, STAGE_H - z.top - z.bottom, 8);
  ctx.stroke();
  ctx.restore();
}
