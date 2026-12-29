/**
 * Moven High-Craft Vector Motion Primitives
 *
 * All coordinates operate in normalized logical 1920x1080 space, scaled seamlessly
 * from 360p (640x360) up to 8K Master (7680x4320) with razor-sharp vector anti-aliasing.
 */

import {
  ArcLengthLUT,
  CubicBezier2D,
  buildBezierArcLengthLUT,
  clamp01,
  evalCubicBezier,
  evalCubicBezierDeriv,
  lutArcFractionToT,
  withAlpha,
} from '../math';

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/**
 * Trace a true superellipse squircle path (|x/rx|^n + |y/ry|^n = 1) centered at (cx, cy).
 * Produces smooth continuous-curvature corners superior to plain circular arcs.
 */
export function traceSquircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  power = 3.8,
  segments = 44
): void {
  const exp = 2 / power;
  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const x = cx + Math.sign(ct) * Math.pow(Math.abs(ct), exp) * rx;
    const y = cy + Math.sign(st) * Math.pow(Math.abs(st), exp) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export type EyeMood = 'neutral' | 'happy' | 'focus' | 'blink' | 'wow' | 'calm' | 'sleepy';
export type ArmPose = 'hidden' | 'idle' | 'write' | 'wave' | 'celebrate' | 'coffee' | 'deflect' | 'reach';

export interface AgentCoreOptions {
  x: number;
  y: number;
  size: number; // base width
  variant: 'emerald' | 'amber';
  sx?: number;
  sy?: number;
  rot?: number;
  mood?: EyeMood;
  gazeX?: number; // -1..1
  gazeY?: number; // -1..1
  armPose?: ArmPose;
  time?: number;
  glow?: number; // 0..1
  shadow?: boolean;
  eyeColor?: string;
}

/**
 * Optional expressive geometric avatar rig for character-driven explainer reels.
 */
export function drawAgentCore(ctx: CanvasRenderingContext2D, opts: AgentCoreOptions): void {
  const {
    x,
    y,
    size,
    variant,
    sx = 1,
    sy = 1,
    rot = 0,
    mood = 'neutral',
    gazeX = 0,
    gazeY = 0,
    armPose = 'hidden',
    time = 0,
    glow = 0,
    shadow = true,
    eyeColor = '#FFFFFF',
  } = opts;

  const isAmber = variant === 'amber';
  const mainColor = isAmber ? '#FF9F2E' : '#4ADE68';
  const darkShade = isAmber ? '#D97210' : '#22B948';
  const lightRim = isAmber ? '#FFD37A' : '#8FF79D';

  const rx = size * 0.54;
  const ry = size * (isAmber ? 0.5 : 0.46);

  ctx.save();
  ctx.translate(x, y);

  // Soft ground contact shadow
  if (shadow) {
    ctx.save();
    ctx.fillStyle = isAmber ? 'rgba(180, 95, 10, 0.14)' : 'rgba(20, 120, 48, 0.13)';
    ctx.beginPath();
    ctx.ellipse(0, ry * sy + size * 0.12, rx * sx * 0.78, size * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  // Optional warm halo glow
  if (glow > 0.01) {
    const grad = ctx.createRadialGradient(0, 0, size * 0.15, 0, 0, size * 1.35);
    grad.addColorStop(0, withAlpha(mainColor, 0.42 * glow));
    grad.addColorStop(0.5, withAlpha(lightRim, 0.14 * glow));
    grad.addColorStop(1, withAlpha(mainColor, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rubber-hose articulated arms (behind body if idle/wave)
  const drawArms = () => {
    if (armPose === 'hidden') return;
    ctx.save();
    ctx.strokeStyle = mainColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(4, size * 0.15);

    const drawHand = (hx: number, hy: number) => {
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.arc(hx, hy, size * 0.085, 0, Math.PI * 2);
      ctx.fill();
    };

    if (armPose === 'idle') {
      const sway = Math.sin(time * 2.4) * size * 0.03;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, ry * 0.15);
      ctx.quadraticCurveTo(-rx * 1.15, ry * 0.48, -rx * 0.96, ry * 0.68 + sway);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, ry * 0.15);
      ctx.quadraticCurveTo(rx * 1.15, ry * 0.48, rx * 0.96, ry * 0.68 - sway);
      ctx.stroke();
      drawHand(-rx * 0.96, ry * 0.68 + sway);
      drawHand(rx * 0.96, ry * 0.68 - sway);
    } else if (armPose === 'wave') {
      const wv = Math.sin(time * 8.5) * 0.35;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.82, ry * 0.18);
      ctx.quadraticCurveTo(-rx * 1.28, -ry * 0.1, -rx * 1.22 + Math.sin(wv) * size * 0.14, -ry * 0.66);
      ctx.stroke();
      drawHand(-rx * 1.22 + Math.sin(wv) * size * 0.14, -ry * 0.66);
      ctx.beginPath();
      ctx.moveTo(rx * 0.85, ry * 0.18);
      ctx.quadraticCurveTo(rx * 1.18, ry * 0.45, rx * 1.0, ry * 0.68);
      ctx.stroke();
      drawHand(rx * 1.0, ry * 0.68);
    } else if (armPose === 'celebrate') {
      const bob = Math.sin(time * 9) * size * 0.06;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, -ry * 0.08);
      ctx.quadraticCurveTo(-rx * 1.18, -ry * 0.65, -rx * 0.98, -ry * 1.06 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * 0.78, -ry * 0.08);
      ctx.quadraticCurveTo(rx * 1.18, -ry * 0.65, rx * 0.98, -ry * 1.06 - bob);
      ctx.stroke();
      drawHand(-rx * 0.98, -ry * 1.06 + bob);
      drawHand(rx * 0.98, -ry * 1.06 - bob);
    } else if (armPose === 'write') {
      const scribble = Math.sin(time * 16) * size * 0.05;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.82, ry * 0.25);
      ctx.quadraticCurveTo(-rx * 0.95, ry * 0.72, -rx * 0.45, ry * 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * 0.82, ry * 0.25);
      ctx.quadraticCurveTo(rx * 1.05, ry * 0.68, rx * 0.34 + scribble, ry * 0.84);
      ctx.stroke();
      // Stylized coral pencil
      ctx.save();
      ctx.translate(rx * 0.34 + scribble, ry * 0.8);
      ctx.rotate(-0.55 + Math.sin(time * 16) * 0.08);
      ctx.fillStyle = '#FF6B7A';
      ctx.fillRect(-3, -size * 0.24, 6, size * 0.28);
      ctx.fillStyle = '#FFE4A3';
      ctx.beginPath();
      ctx.moveTo(-3, 4);
      ctx.lineTo(3, 4);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (armPose === 'coffee') {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.8, ry * 0.25);
      ctx.quadraticCurveTo(-rx * 0.95, ry * 0.75, -rx * 0.36, ry * 0.68);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * 0.8, ry * 0.25);
      ctx.quadraticCurveTo(rx * 0.95, ry * 0.75, rx * 0.36, ry * 0.68);
      ctx.stroke();
      // Warm mug
      ctx.fillStyle = '#B84D6B';
      traceRoundedRect(ctx, -size * 0.16, ry * 0.42, size * 0.32, size * 0.34, size * 0.06);
      ctx.fill();
      ctx.strokeStyle = '#E87E99';
      ctx.lineWidth = Math.max(2, size * 0.045);
      ctx.beginPath();
      ctx.arc(size * 0.17, ry * 0.58, size * 0.075, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    } else if (armPose === 'deflect') {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, ry * 0.15);
      ctx.quadraticCurveTo(-rx * 1.05, ry * 0.68, -rx * 0.55, ry * 0.8);
      ctx.stroke();
      const push = Math.sin(time * 7) * size * 0.08;
      ctx.beginPath();
      ctx.moveTo(rx * 0.82, ry * 0.05);
      ctx.quadraticCurveTo(rx * 1.25, -ry * 0.25, rx * 1.38 + push, -ry * 0.5);
      ctx.stroke();
      drawHand(rx * 1.38 + push, -ry * 0.5);
    } else if (armPose === 'reach') {
      ctx.beginPath();
      ctx.moveTo(rx * 0.8, ry * 0.15);
      ctx.quadraticCurveTo(rx * 1.35, ry * 0.15, rx * 1.55, ry * 0.08);
      ctx.stroke();
      drawHand(rx * 1.55, ry * 0.08);
    }
    ctx.restore();
  };

  drawArms();

  // Body silhouette
  ctx.save();
  if (isAmber) {
    // Alternate teardrop-squircle geometry with top crest arc
    ctx.beginPath();
    ctx.moveTo(0, -ry * 1.08);
    ctx.bezierCurveTo(rx * 0.65, -ry * 1.08, rx * 1.04, -ry * 0.25, rx * 1.02, ry * 0.35);
    ctx.bezierCurveTo(rx * 1.0, ry * 0.92, rx * 0.55, ry * 1.02, 0, ry * 1.02);
    ctx.bezierCurveTo(-rx * 0.55, ry * 1.02, -rx * 1.0, ry * 0.92, -rx * 1.02, ry * 0.35);
    ctx.bezierCurveTo(-rx * 1.04, -ry * 0.25, -rx * 0.65, -ry * 1.08, 0, -ry * 1.08);
    ctx.closePath();
  } else {
    traceSquircle(ctx, 0, 0, rx, ry, 3.6, 48);
  }

  const bodyGrad = ctx.createLinearGradient(-rx, -ry, rx * 0.4, ry);
  bodyGrad.addColorStop(0, lightRim);
  bodyGrad.addColorStop(0.28, mainColor);
  bodyGrad.addColorStop(1, darkShade);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Playful little antenna curl for Amber companion
  if (isAmber) {
    ctx.save();
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = Math.max(4, size * 0.13);
    ctx.lineCap = 'round';
    const sway = Math.sin(time * 3.8) * size * 0.04;
    ctx.beginPath();
    ctx.moveTo(-size * 0.02, -ry * 0.96);
    ctx.bezierCurveTo(size * 0.05, -ry * 1.5, size * 0.36 + sway, -ry * 1.52, size * 0.26 + sway, -ry * 1.18);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle top specular inner sheen
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.22, -ry * 0.58, rx * 0.38, ry * 0.14, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Expressive Eyes (dual pill signature motif!)
  const eyeOffsetX = size * 0.19;
  const eyeCenterY = size * (isAmber ? 0.06 : 0.0) + gazeY * size * 0.08;
  const eyeShiftX = gazeX * size * 0.1;
  const eyeW = size * 0.14;
  const eyeH = size * 0.31;

  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = eyeColor;
  ctx.lineCap = 'round';

  for (const side of [-1, 1]) {
    const ex = side * eyeOffsetX + eyeShiftX;
    const ey = eyeCenterY;

    if (mood === 'blink' || mood === 'sleepy') {
      ctx.lineWidth = Math.max(2.5, size * 0.068);
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.65, ey + eyeH * 0.08);
      ctx.quadraticCurveTo(ex, ey + (mood === 'sleepy' ? eyeH * 0.24 : 0), ex + eyeW * 0.65, ey + eyeH * 0.08);
      ctx.stroke();
    } else if (mood === 'happy') {
      ctx.lineWidth = Math.max(3, size * 0.075);
      ctx.beginPath();
      ctx.arc(ex, ey + eyeH * 0.12, eyeW * 0.68, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (mood === 'focus') {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(side * 0.22);
      ctx.beginPath();
      ctx.moveTo(-eyeW * 0.55, -eyeH * 0.22);
      ctx.lineTo(eyeW * 0.55, -eyeH * 0.06);
      ctx.lineTo(eyeW * 0.48, eyeH * 0.46);
      ctx.quadraticCurveTo(0, eyeH * 0.58, -eyeW * 0.48, eyeH * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (mood === 'wow') {
      ctx.beginPath();
      ctx.arc(ex, ey, eyeW * 0.66, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Signature crisp vertical rounded-pill eyes
      traceRoundedRect(ctx, ex - eyeW * 0.5, ey - eyeH * 0.5, eyeW, eyeH, eyeW * 0.5);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draw a translucent glass notification sphere with inner vector glyph.
 */
export function drawGlossyBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  hueHex: string,
  accentHex: string,
  glyph: 'heart' | 'play' | 'chat' | 'code' | 'spark' | 'pause' | 'eye',
  rot = 0,
  alpha = 1
): void {
  if (alpha <= 0.01 || radius <= 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Outer ambient bloom
  const halo = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.45);
  halo.addColorStop(0, withAlpha(hueHex, 0.35));
  halo.addColorStop(1, withAlpha(hueHex, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Translucent glossy body
  traceSquircle(ctx, 0, 0, radius, radius * 0.96, 2.8, 36);
  const grad = ctx.createLinearGradient(-radius * 0.8, -radius * 0.9, radius * 0.8, radius * 0.9);
  grad.addColorStop(0, withAlpha(accentHex, 0.94));
  grad.addColorStop(0.55, withAlpha(hueHex, 0.88));
  grad.addColorStop(1, '#2D1B4E');
  ctx.fillStyle = grad;
  ctx.fill();

  // Glass rim highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = Math.max(1.5, radius * 0.065);
  ctx.stroke();

  // Upper crescent specular reflection
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.28, -radius * 0.44, radius * 0.36, radius * 0.14, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // White crisp inner glyph
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = radius * 0.42;

  if (glyph === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.68);
    ctx.bezierCurveTo(-s * 1.15, s * 0.02, -s * 0.95, -s * 0.92, 0, -s * 0.32);
    ctx.bezierCurveTo(s * 0.95, -s * 0.92, s * 1.15, s * 0.02, 0, s * 0.68);
    ctx.fill();
  } else if (glyph === 'play') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.58);
    ctx.lineTo(s * 0.62, 0);
    ctx.lineTo(-s * 0.35, s * 0.58);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'pause') {
    traceRoundedRect(ctx, -s * 0.46, -s * 0.52, s * 0.32, s * 1.04, s * 0.14);
    ctx.fill();
    traceRoundedRect(ctx, s * 0.14, -s * 0.52, s * 0.32, s * 1.04, s * 0.14);
    ctx.fill();
  } else if (glyph === 'chat') {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(i * s * 0.45, 0, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (glyph === 'code') {
    ctx.lineWidth = Math.max(2, s * 0.24);
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, -s * 0.45);
    ctx.lineTo(-s * 0.72, 0);
    ctx.lineTo(-s * 0.25, s * 0.45);
    ctx.moveTo(s * 0.25, -s * 0.45);
    ctx.lineTo(s * 0.72, 0);
    ctx.lineTo(s * 0.25, s * 0.45);
    ctx.stroke();
  } else if (glyph === 'spark') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? s * 0.85 : s * 0.28;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'eye') {
    ctx.lineWidth = Math.max(2, s * 0.2);
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, 0);
    ctx.quadraticCurveTo(0, -s * 0.65, s * 0.75, 0);
    ctx.quadraticCurveTo(0, s * 0.65, -s * 0.75, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw a collaborative cursor pill tag for multi-agent interface demos.
 */
export function drawCursorTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  color = '#F59E0B',
  caretHeight = 86,
  alpha = 1
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Vertical caret line
  ctx.fillStyle = color;
  traceRoundedRect(ctx, x - 3.5, y - caretHeight * 0.5, 7, caretHeight, 3.5);
  ctx.fill();

  // Floating pill badge above caret
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(label).width;
  const pw = tw + 26;
  const ph = 38;
  const bx = x - 4;
  const by = y - caretHeight * 0.5 - ph + 4;

  ctx.shadowColor = withAlpha(color, 0.28);
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = color;
  traceRoundedRect(ctx, bx, by, pw, ph, 10);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + 13, by + ph * 0.52);

  ctx.restore();
}

/**
 * Arc-length parameterized procedural vine/branch drawer with organic leaves & glowing blossoms.
 */
export interface VineSegment {
  lut: ArcLengthLUT;
  thickness: number;
  leaves: { u: number; side: 1 | -1; scale: number; hasBlossom?: boolean }[];
}

export function createVineSegment(
  curve: CubicBezier2D,
  thickness: number,
  leaves: VineSegment['leaves'],
  samples = 36
): VineSegment {
  return {
    lut: buildBezierArcLengthLUT(curve, samples),
    thickness,
    leaves,
  };
}

export function drawVineSegment(
  ctx: CanvasRenderingContext2D,
  vine: VineSegment,
  progress: number,
  color = '#2ED56E',
  lightColor = '#7DF39E',
  time = 0
): void {
  const p = clamp01(progress);
  if (p <= 0.005) return;

  const steps = Math.max(4, Math.floor(32 * p));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Draw tapered arc-length curve
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * p;
    const t = lutArcFractionToT(vine.lut, u);
    const pt = evalCubicBezier(vine.lut.curve, t);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = vine.thickness * (0.75 + 0.25 * p);
  ctx.stroke();

  // Subtle rim highlight along vine
  ctx.strokeStyle = withAlpha(lightColor, 0.5);
  ctx.lineWidth = Math.max(1.5, vine.thickness * 0.28);
  ctx.stroke();

  // Reveal leaves & blossom nodes as arc-length growth sweeps past each anchor u
  for (let i = 0; i < vine.leaves.length; i++) {
    const leaf = vine.leaves[i];
    if (p < leaf.u) continue;
    const grow = clamp01((p - leaf.u) / 0.22);
    const ease = 1 - Math.pow(1 - grow, 3);
    const t = lutArcFractionToT(vine.lut, leaf.u);
    const pt = evalCubicBezier(vine.lut.curve, t);
    const deriv = evalCubicBezierDeriv(vine.lut.curve, t);
    const angle = Math.atan2(deriv.y, deriv.x) + leaf.side * 0.92 + Math.sin(time * 2.2 + i) * 0.08;

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(angle);
    ctx.scale(ease * leaf.scale, ease * leaf.scale);

    if (leaf.hasBlossom) {
      // Glowing optimistic blossom node (neural spark meets botanical growth!)
      const bGrad = ctx.createRadialGradient(22, 0, 2, 22, 0, 38);
      bGrad.addColorStop(0, 'rgba(255, 245, 165, 0.95)');
      bGrad.addColorStop(0.4, 'rgba(130, 255, 190, 0.48)');
      bGrad.addColorStop(1, 'rgba(130, 255, 190, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(22, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i % 2 === 0 ? '#FFE66D' : '#8CF7FF';
      for (let pet = 0; pet < 5; pet++) {
        ctx.save();
        ctx.translate(22, 0);
        ctx.rotate((pet / 5) * Math.PI * 2 + time * 0.35);
        ctx.beginPath();
        ctx.ellipse(9, 0, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(22, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = i % 2 === 0 ? '#32D874' : '#21B866';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(14, -18, 36, -14, 48, 0);
      ctx.bezierCurveTo(36, 14, 14, 18, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 255, 200, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(38, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw centered editorial kinetic caption text.
 */
export function drawSubtitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  alpha: number,
  color = '#FFFFFF',
  y = STAGE_H - 96,
  shadow = true
): void {
  if (!text || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.shadowColor = 'rgba(10, 12, 24, 0.52)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, STAGE_W * 0.5, y);
  ctx.restore();
}

/**
 * Moven's signature geometric optical aperture mark: concentric precision rings,
 * sweeping vector blade cuts, and a luminous focal seed. Completely original mark.
 */
export function drawMovenApertureMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  phase = 0,
  primaryColor = '#2D6BFF',
  accentColor = '#FFB547',
  inkColor = '#F4F2EC'
): void {
  if (radius <= 2) return;
  ctx.save();
  ctx.translate(cx, cy);

  // Outer precision hairline ring
  ctx.strokeStyle = withAlpha(inkColor, 0.28);
  ctx.lineWidth = Math.max(1.5, radius * 0.032);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Three swept arc blades representing continuous motion frames
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2.5, radius * 0.13);
  for (let i = 0; i < 3; i++) {
    const start = phase + (i * Math.PI * 2) / 3;
    const sweep = Math.PI * 0.44;
    ctx.strokeStyle = i === 0 ? primaryColor : i === 1 ? inkColor : accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, start, start + sweep);
    ctx.stroke();
  }

  // Luminous focal seed core
  const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.34);
  coreGrad.addColorStop(0, '#FFFFFF');
  coreGrad.addColorStop(0.55, primaryColor);
  coreGrad.addColorStop(1, withAlpha(primaryColor, 0));
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

