/**
 * Flagship 60.0s Pure Deterministic Renderer: "AGI — The Quiet Dawn"
 *
 * 60.000s @ 100.0 BPM (100 beats exact) — continuous single-world optical motion design:
 *   I.   The Threshold        ( 0.0 –  7.8s) Bone alabaster, AGI monogram, orbiting Seed -> aperture plunge
 *   II.  Beyond Prediction    ( 7.8 – 16.8s) Obsidian chamber, Fermat spiral mitosis & reasoning pulses
 *   III. Five Ribbons         (16.8 – 28.2s) Exact morph into 5 braided OkLCH filaments -> 6-blade shutter
 *   IV.  Scientific Ignition  (28.2 – 40.2s) 3D manifold: Plane -> Math Lattice -> Bio Torus -> Climate Sphere
 *   V.   The Open Horizon     (40.2 – 47.4s) Flattened horizon mirror + subtle 5-level AGI spectrum arc
 *   VI.  Eclipse Dawn         (47.4 – 53.4s) Rising golden eclipse corona + living harmonic waveform
 *   VII. Quiet Dawn Resolve   (53.4 – 60.0s) Spring-snapped optical ring lockup (6.6s serene breathing hold)
 *
 * Zero mutable simulation state: pure function of (bundle, t).
 */

import {
  Easing,
  SpringPresets,
  clamp01,
  createRng,
  evalSpring,
  hashFloat,
  lerp,
  mixHexOkLab,
  mixHexOkLch,
  smoothstep,
  spring01,
  withAlpha,
} from '../math';
import type { CompiledMvnFile } from '../mvn/schema';
import { QD_CAPTIONS, QD_TT } from '../presets/agiQuietDawn';
import { STAGE_H, STAGE_W, traceRoundedRect } from './primitives';
import { drawWithMotionTrail } from './kit';

const BONE = '#F4F2EC';
const OBSIDIAN = '#07090C';
const INDIGO = '#0B1021';
const INK = '#121418';
const COBALT = '#2D6BFF';
const CYAN = '#7CE7FF';
const VIOLET = '#7B5CFF';
const GOLD = '#FFB547';
const ROSE = '#FF7A99';

const CX = STAGE_W * 0.5;
const CY = STAGE_H * 0.5;
const RIBBON_COLORS = [COBALT, CYAN, VIOLET, ROSE, GOLD];

/* -------------------------------------------------------------------------- */
/* Precomputed Deterministic Structures (zero per-frame allocations)          */
/* -------------------------------------------------------------------------- */

interface SpiralNode {
  idx: number;
  spiralX: number;
  spiralY: number;
  ribbonIdx: number;
  ribbonU: number;
  phase: number;
  birthBeat: number;
  size: number;
  color: string;
}

const NODE_COUNT = 80;

const SPIRAL_NODES: SpiralNode[] = (() => {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const out: SpiralNode[] = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    const frac = (i + 0.5) / NODE_COUNT;
    const r = Math.sqrt(frac) * 430;
    const theta = i * goldenAngle;
    const ribbonIdx = i % 5;
    const slotInRibbon = Math.floor(i / 5);
    const ribbonU = slotInRibbon / (NODE_COUNT / 5 - 1);
    out.push({
      idx: i,
      spiralX: Math.cos(theta) * r * 1.18,
      spiralY: Math.sin(theta) * r * 0.86,
      ribbonIdx,
      ribbonU,
      phase: hashFloat(i, 19) * Math.PI * 2,
      birthBeat: Math.pow(frac, 0.72),
      size: 4.5 + hashFloat(i, 61) * 6.5,
      color: RIBBON_COLORS[ribbonIdx],
    });
  }
  return out;
})();

const SPIRAL_EDGES: { a: number; b: number; phase: number }[] = (() => {
  const edges: { a: number; b: number; phase: number }[] = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    let best1 = -1;
    let d1 = Infinity;
    let best2 = -1;
    let d2 = Infinity;
    const ni = SPIRAL_NODES[i];
    for (let j = i + 1; j < NODE_COUNT; j++) {
      const nj = SPIRAL_NODES[j];
      const d = Math.hypot(ni.spiralX - nj.spiralX, ni.spiralY - nj.spiralY);
      if (d < d1) {
        best2 = best1;
        d2 = d1;
        best1 = j;
        d1 = d;
      } else if (d < d2) {
        best2 = j;
        d2 = d;
      }
    }
    if (best1 >= 0 && d1 < 235) edges.push({ a: i, b: best1, phase: hashFloat(i, best1) });
    if (best2 >= 0 && d2 < 235) edges.push({ a: i, b: best2, phase: hashFloat(best2, i) });
  }
  return edges;
})();

const DUST_POINTS = (() => {
  const rng = createRng(202660);
  return Array.from({ length: 76 }, (_, i) => ({
    x: rng() * STAGE_W,
    y: rng() * STAGE_H,
    r: 1.1 + rng() * 2.5,
    speed: 6 + rng() * 18,
    phase: rng() * Math.PI * 2,
    tint: i % 5 === 0 ? GOLD : i % 3 === 0 ? CYAN : '#FFFFFF',
  }));
})();

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const MANIFOLD_N = 96;
const SHAPE_PLANE: Vec3[] = [];
const SHAPE_LATTICE: Vec3[] = [];
const SHAPE_TORUS: Vec3[] = [];
const SHAPE_SPHERE: Vec3[] = [];

(() => {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < MANIFOLD_N; i++) {
    const gx = (i % 12) / 11 - 0.5;
    const gy = Math.floor(i / 12) / 7 - 0.5;
    SHAPE_PLANE.push({ x: gx * 640, y: gy * 330, z: Math.sin(gx * 5 + gy * 4) * 28 });

    const lx = ((i % 6) / 5 - 0.5) * 440;
    const ly = ((Math.floor(i / 6) % 4) / 3 - 0.5) * 310;
    const lz = (Math.floor(i / 24) / 3 - 0.5) * 310;
    SHAPE_LATTICE.push({ x: lx, y: ly, z: lz });

    const u = (i / MANIFOLD_N) * Math.PI * 2 * 6;
    const v = (i / MANIFOLD_N) * Math.PI * 2;
    const R = 235;
    const r = 82;
    SHAPE_TORUS.push({
      x: (R + r * Math.cos(u)) * Math.cos(v),
      y: r * Math.sin(u),
      z: (R + r * Math.cos(u)) * Math.sin(v),
    });

    const y = 1 - (i / (MANIFOLD_N - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = goldenAngle * i;
    SHAPE_SPHERE.push({
      x: Math.cos(th) * rad * 260,
      y: y * 260,
      z: Math.sin(th) * rad * 260,
    });
  }
})();

/* -------------------------------------------------------------------------- */
/* Shared Optical Helpers                                                     */
/* -------------------------------------------------------------------------- */

function drawOpticalSeed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  primary = COBALT,
  core = '#FFFFFF',
  glowScale = 4.2,
  alpha = 1
): void {
  if (alpha <= 0.01 || radius <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * glowScale);
  g.addColorStop(0, core);
  g.addColorStop(0.22, withAlpha(primary, 0.85));
  g.addColorStop(0.55, withAlpha(primary, 0.18));
  g.addColorStop(1, withAlpha(primary, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * glowScale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2, radius), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRegistrationReticles(
  ctx: CanvasRenderingContext2D,
  color: string,
  alpha: number,
  t: number
): void {
  if (alpha <= 0.01) return;
  const pad = 64;
  const len = 24;
  const mvt =
    t < QD_TT.inference ? 1 :
    t < QD_TT.ribbons ? 2 :
    t < QD_TT.ignition ? 3 :
    t < QD_TT.horizon ? 4 :
    t < QD_TT.eclipse ? 5 :
    t < QD_TT.resolve ? 6 : 7;

  ctx.save();
  ctx.strokeStyle = withAlpha(color, alpha);
  ctx.lineWidth = 2;
  const corners = [
    [pad, pad, 1, 1],
    [STAGE_W - pad, pad, -1, 1],
    [pad, STAGE_H - pad, 1, -1],
    [STAGE_W - pad, STAGE_H - pad, -1, -1],
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }
  ctx.fillStyle = withAlpha(color, alpha * 0.72);
  ctx.font = '500 18px "IBM Plex Mono", "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`0${mvt} / 07`, pad + 36, pad + 2);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.floor(t).toString().padStart(2, '0')}s`, STAGE_W - pad - 36, pad + 2);
  ctx.restore();
}

function drawMaskedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  enterP: number,
  exitP = 0,
  letterSpacing = 0
): void {
  const vis = clamp01(enterP) * (1 - clamp01(exitP));
  if (vis <= 0.01) return;
  const slideIn = (1 - Easing.sleekOut(clamp01(enterP))) * 80;
  const slideOut = Easing.gentleIn(clamp01(exitP)) * -80;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 820, y - 105, 1640, 210);
  ctx.clip();
  ctx.globalAlpha = vis;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${letterSpacing}px`;
  }
  ctx.fillText(text, x, y + slideIn + slideOut);
  ctx.restore();
}

function drawDust(ctx: CanvasRenderingContext2D, t: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  for (let i = 0; i < DUST_POINTS.length; i++) {
    const d = DUST_POINTS[i];
    const x = (d.x + t * d.speed * 0.42) % STAGE_W;
    const y = (d.y + Math.sin(t * 0.45 + d.phase) * 24 + STAGE_H) % STAGE_H;
    const tw = 0.35 + 0.65 * Math.sin(t * 1.85 + d.phase);
    ctx.globalAlpha = alpha * tw * 0.55;
    ctx.fillStyle = d.tint;
    ctx.beginPath();
    ctx.arc(x, y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSixBladeShutter(
  ctx: CanvasRenderingContext2D,
  closeAmount: number,
  rotation: number,
  bladeColor: string,
  edgeAccent: string
): void {
  if (closeAmount <= 0.005) return;
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(rotation);
  const outerR = Math.hypot(CX, CY) * 1.28;
  const holeR = Math.max(0, (1 - closeAmount) * outerR * 0.92);

  ctx.beginPath();
  ctx.rect(-outerR, -outerR, outerR * 2, outerR * 2);
  if (holeR > 1.5) {
    const blades = 6;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const px = Math.cos(a) * holeR;
      const py = Math.sin(a) * holeR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fillStyle = bladeColor;
  ctx.fill('evenodd');

  if (holeR > 1.5 && closeAmount > 0.05) {
    ctx.strokeStyle = withAlpha(edgeAccent, 0.48 * Math.sin(closeAmount * Math.PI));
    ctx.lineWidth = 2.5;
    const blades = 6;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const vx = Math.cos(a) * holeR;
      const vy = Math.sin(a) * holeR;
      const tang = a + Math.PI * 0.62;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + Math.cos(tang) * outerR, vy + Math.sin(tang) * outerR);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(edgeAccent, 0.72);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const px = Math.cos(a) * holeR;
      const py = Math.sin(a) * holeR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCinemaCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const cap = QD_CAPTIONS.find((c) => t >= c.start - 0.15 && t <= c.end + 0.15);
  if (!cap) return;

  const fadeIn = smoothstep(cap.start - 0.12, cap.start + 0.28, t);
  const fadeOut = 1 - smoothstep(cap.end - 0.24, cap.end + 0.14, t);
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.02) return;

  // Pick crisp readable ink color depending on live ground luminance
  const isDarkGround =
    (t >= QD_TT.inference && t < QD_TT.ignition) ||
    (t >= QD_TT.horizon + 0.5 && t < QD_TT.resolve);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '500 32px "Plus Jakarta Sans", "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const y = STAGE_H - 76 + (1 - fadeIn) * 10;
  // Soft editorial scrim pill ONLY if needed for contrast on complex mid-motion scenes
  const metrics = ctx.measureText(cap.text);
  const padX = 28;
  const w = Math.min(STAGE_W - 140, metrics.width + padX * 2);
  ctx.fillStyle = isDarkGround ? 'rgba(7, 9, 14, 0.42)' : 'rgba(244, 242, 236, 0.72)';
  traceRoundedRect(ctx, CX - w * 0.5, y - 28, w, 56, 28);
  ctx.fill();

  ctx.fillStyle = isDarkGround ? '#F6F4EE' : '#171816';
  ctx.fillText(cap.text, CX, y + 1);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Master Pure Frame Evaluator (continuous across all 60.0s)                  */
/* -------------------------------------------------------------------------- */

export function renderAgiQuietDawnFrame(
  ctx: CanvasRenderingContext2D,
  _bundle: CompiledMvnFile | null,
  t: number,
  opts?: { showCaptions?: boolean }
): void {
  const clamped = Math.max(0, Math.min(QD_TT.end, t));

  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  if (clamped < QD_TT.inference) {
    renderMovement1Threshold(ctx, clamped);
  } else if (clamped < QD_TT.ignition) {
    renderMovements2And3Chamber(ctx, clamped);
  } else if (clamped < QD_TT.horizon) {
    renderMovement4Ignition(ctx, clamped);
  } else if (clamped < QD_TT.eclipse) {
    renderMovement5Horizon(ctx, clamped);
  } else if (clamped < QD_TT.resolve) {
    renderMovement6EclipseDawn(ctx, clamped);
  } else {
    renderMovement7Resolve(ctx, clamped);
  }

  // Transition I -> II: Expanding obsidian circular aperture plunge centered on Seed (6.8 -> 7.8s)
  if (clamped >= QD_TT.apertureOpen && clamped < QD_TT.inference) {
    const openP = Easing.sleekInOut(clamp01((clamped - QD_TT.apertureOpen) / (QD_TT.inference - QD_TT.apertureOpen)));
    const r = openP * Math.hypot(CX, CY) * 1.12;
    if (r > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.clip();
      renderMovements2And3Chamber(ctx, Math.max(QD_TT.inference, clamped));
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = withAlpha(COBALT, 0.85 * (1 - openP * 0.55));
      ctx.lineWidth = lerp(6.5, 2.5, openP);
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Transition III -> IV: 6-Blade Rotating Optical Shutter (27.45 -> 29.05s)
  if (clamped >= QD_TT.shutterClose && clamped <= QD_TT.ignition + 0.85) {
    const isClosing = clamped < QD_TT.ignition;
    const p = isClosing
      ? Easing.sleekInOut(clamp01((clamped - QD_TT.shutterClose) / (QD_TT.ignition - QD_TT.shutterClose)))
      : 1 - Easing.sleekOut(clamp01((clamped - QD_TT.ignition) / 0.85));
    const rot = lerp(-0.35, 0.48, clamp01((clamped - QD_TT.shutterClose) / 1.6));
    drawSixBladeShutter(ctx, p, rot, BONE, COBALT);
    const apexGlow = 1 - Math.abs(clamped - QD_TT.ignition) / 0.28;
    if (apexGlow > 0) {
      drawOpticalSeed(ctx, CX, CY, 15 * apexGlow, GOLD, '#FFFFFF', 9, apexGlow * 0.88);
    }
  }

  // Transition VI -> VII: Luminous solar bloom snapping into bone alabaster resolve (52.8 -> 54.05s)
  if (clamped >= QD_TT.resolve - 0.6 && clamped <= QD_TT.resolve + 0.65) {
    const dist = Math.abs(clamped - QD_TT.resolve);
    const bloom = Math.pow(Math.max(0, 1 - dist / 0.65), 1.8);
    if (bloom > 0.01) {
      ctx.save();
      const rg = ctx.createRadialGradient(CX, CY, 0, CX, CY, STAGE_W * 0.85);
      rg.addColorStop(0, withAlpha('#FFFFFF', bloom * 0.95));
      rg.addColorStop(0.45, withAlpha(GOLD, bloom * 0.45));
      rg.addColorStop(1, withAlpha(BONE, bloom * 0.16));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }
  }

  // Gentle fade-out on very last 0.8s so playback loops or ends cleanly
  if (clamped > QD_TT.end - 0.8) {
    const fo = smoothstep(QD_TT.end - 0.8, QD_TT.end, clamped);
    ctx.fillStyle = withAlpha('#FAF8F3', fo * 0.55);
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }

  if (opts?.showCaptions !== false) {
    drawCinemaCaption(ctx, clamped);
  }
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT I — The Threshold (0.0 – 7.8s)                                    */
/* -------------------------------------------------------------------------- */
function renderMovement1Threshold(ctx: CanvasRenderingContext2D, t: number): void {
  const bg = ctx.createRadialGradient(CX, CY, 60, CX, CY, 1280);
  bg.addColorStop(0, '#FCFBF8');
  bg.addColorStop(1, '#E7E3D8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const camZ = Math.exp(lerp(Math.log(1.0), Math.log(1.18), Easing.sleekInOut(clamp01(t / 7.2))));
  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(camZ, camZ);

  const ringExpand = Easing.sleekOut(clamp01((t + 0.35) / 2.6));
  for (let i = 0; i < 4; i++) {
    const r = (195 + i * 112) * (0.85 + 0.15 * ringExpand) + Math.sin(t * 0.85 + i) * 6;
    const alpha = (0.16 - i * 0.03) * (1 - smoothstep(6.2, 6.9, t));
    ctx.strokeStyle = withAlpha(INK, alpha);
    ctx.lineWidth = i === 0 ? 1.8 : 1.2;
    ctx.setLineDash(i % 2 === 1 ? [8, 12] : []);
    ctx.lineDashOffset = -t * (16 + i * 8);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const lineW = STAGE_W * Easing.sleekOut(clamp01((t + 0.45) / 1.5));
  ctx.strokeStyle = withAlpha(INK, 0.22);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-lineW * 0.5, 0);
  ctx.lineTo(lineW * 0.5, 0);
  ctx.stroke();

  const enterT = clamp01((t + 0.45) / 0.9);
  const wordFade = 1 - smoothstep(6.1, 6.85, t);
  const track = lerp(22, 62, smoothstep(0.0, 6.8, t));
  if (wordFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = Easing.sleekOut(enterT) * wordFade;
    ctx.font = '800 220px "Plus Jakarta Sans", "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${track}px`;
    }
    ctx.fillStyle = INK;
    ctx.fillText('AGI', track * 0.42, -6);

    const barW = lerp(120, 480, smoothstep(0.2, 4.0, t));
    ctx.fillStyle = COBALT;
    traceRoundedRect(ctx, -barW * 0.5, 114, barW, 4, 2);
    ctx.fill();
    ctx.restore();
  }

  // Orbiting Hero Optical Seed snapping dead center for the aperture plunge
  drawWithMotionTrail(
    ctx,
    (st, trailA) => {
      const sp = smoothstep(5.55, 6.65, st);
      const oa = st * 1.45 - Math.PI * 0.15;
      const trx = lerp(335, 0, Easing.sleekInOut(sp));
      const try_ = lerp(155, 0, Easing.sleekInOut(sp));
      const tx = Math.cos(oa) * trx;
      const ty = Math.sin(oa) * try_;
      const pulse = 1 + 0.18 * Math.sin(st * 4.2);
      drawOpticalSeed(ctx, tx, ty, lerp(11, 22, sp) * pulse, COBALT, '#FFFFFF', 4.8, trailA);
    },
    t,
    5,
    0.09
  );

  if (t >= 6.4) {
    const imp = clamp01((t - 6.4) / 0.72);
    ctx.strokeStyle = withAlpha(COBALT, (1 - imp) * 0.72);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, lerp(18, 240, Easing.sleekOut(imp)), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.globalAlpha = 0.58 * wordFade;
  ctx.fillStyle = INK;
  ctx.font = '500 22px "IBM Plex Mono", "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '9px';
  }
  ctx.fillText('THE QUIET DAWN', 4, 200);
  ctx.restore();

  ctx.restore();
  drawRegistrationReticles(ctx, INK, 0.36 * wordFade, t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENTS II & III — Continuous Obsidian Chamber (7.8 – 28.2s)             */
/* Spiral Reasoning Mitosis -> Seamless Morph into 5 Braided OkLCH Ribbons    */
/* -------------------------------------------------------------------------- */
function renderMovements2And3Chamber(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - QD_TT.inference; // 0 .. 20.4s
  const chamberDur = QD_TT.ignition - QD_TT.inference; // 20.4s
  const morphStart = QD_TT.ribbons - QD_TT.inference; // 9.0s

  const synthMix = smoothstep(morphStart - 0.6, morphStart + 3.2, local);
  const bgTop = mixHexOkLab(OBSIDIAN, '#070D1F', synthMix);
  const bgBot = mixHexOkLab('#0A0E17', '#101530', synthMix);
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const lift = ctx.createRadialGradient(CX, CY, 40, CX, CY, 900);
  lift.addColorStop(0, withAlpha(mixHexOkLch(COBALT, GOLD, smoothstep(chamberDur - 4.2, chamberDur - 0.8, local)), 0.17));
  lift.addColorStop(1, 'rgba(7, 9, 12, 0)');
  ctx.fillStyle = lift;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  drawDust(ctx, t, 0.68);

  const morphToRibbons = Easing.sleekInOut(smoothstep(morphStart - 0.9, morphStart + 1.5, local));
  const pinch = Easing.sleekInOut(smoothstep(QD_TT.pinchStart - QD_TT.inference, chamberDur - 0.35, local));

  const rotAngle = (1 - morphToRibbons) * (local * 0.16);
  const camZoom = lerp(
    lerp(0.84, 1.06, Easing.sleekOut(clamp01(local / 2.6))),
    1.0 + smoothstep(morphStart, chamberDur - 0.8, local) * 0.12,
    morphToRibbons
  );

  // Subtle background masked reasoning words during Movement II
  if (local < morphStart + 0.3) {
    const words = [
      { label: 'THINK', start: 0.4, end: 3.1 },
      { label: 'VERIFY', start: 3.1, end: 5.9 },
      { label: 'CORRECT', start: 5.9, end: 8.6 },
    ];
    for (const w of words) {
      if (local >= w.start - 0.1 && local <= w.end + 0.35) {
        drawMaskedLine(
          ctx,
          w.label,
          CX,
          CY,
          '800 184px "Plus Jakarta Sans", "Space Grotesk", sans-serif',
          withAlpha('#F4F2EC', 0.13),
          clamp01((local - w.start) / 0.55),
          clamp01((local - (w.end - 0.35)) / 0.45),
          20
        );
      }
    }
  }

  const getNodePos = (node: SpiralNode): { x: number; y: number; alpha: number } => {
    const birth = spring01(Math.max(0, local - node.birthBeat * 2.5), SpringPresets.sleek);
    const ca = Math.cos(rotAngle);
    const sa = Math.sin(rotAngle);
    const pulseR = 1 + 0.045 * Math.sin(t * 2.0 + node.phase);
    const sx = (node.spiralX * ca - node.spiralY * sa) * pulseR * birth;
    const sy = (node.spiralX * sa + node.spiralY * ca) * pulseR * birth;

    const spanX = lerp(1640, 120, pinch);
    const rx = (node.ribbonU - 0.5) * spanX;
    const freq = 2.6 + node.ribbonIdx * 0.22;
    const amp = lerp(142, 8, pinch) * Math.sin(node.ribbonU * Math.PI);
    const braidOffset = (node.ribbonIdx - 2) * lerp(48, 0, pinch);
    const ry =
      Math.sin(node.ribbonU * Math.PI * freq - t * 2.6 + node.ribbonIdx * 1.15) * amp +
      braidOffset * Math.cos(node.ribbonU * Math.PI * 1.4 + t * 1.05);

    return {
      x: lerp(sx, rx, morphToRibbons),
      y: lerp(sy, ry, morphToRibbons),
      alpha: clamp01(birth),
    };
  };

  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(camZoom, camZoom);

  // Reasoning synaptic edges & traveling signal pulses (Mvt II)
  const edgeFade = 1 - smoothstep(morphStart - 0.9, morphStart + 0.6, local);
  if (edgeFade > 0.01) {
    // Subtle concentric inference-time compute search wave
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const waveT = ((local * 0.42 + rIdx * 0.33) % 1);
      const wr = lerp(40, 440, waveT);
      ctx.strokeStyle = withAlpha(CYAN, (1 - waveT) * 0.14 * edgeFade);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < SPIRAL_EDGES.length; i++) {
      const e = SPIRAL_EDGES[i];
      const pa = getNodePos(SPIRAL_NODES[e.a]);
      const pb = getNodePos(SPIRAL_NODES[e.b]);
      const ea = Math.min(pa.alpha, pb.alpha) * edgeFade;
      if (ea <= 0.02) continue;

      ctx.strokeStyle = withAlpha(CYAN, 0.21 * ea);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      const pulseU = (t * 0.85 + e.phase) % 1;
      ctx.fillStyle = withAlpha(e.phase > 0.66 ? GOLD : CYAN, 0.8 * ea);
      ctx.beginPath();
      ctx.arc(lerp(pa.x, pb.x, pulseU), lerp(pa.y, pb.y, pulseU), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Five braided OkLCH optical filaments (Mvt III)
  const ribbonFade = smoothstep(morphStart - 0.7, morphStart + 1.1, local);
  if (ribbonFade > 0.01) {
    const segs = 76;
    const spanX = lerp(1760, 120, pinch);
    for (let r = 0; r < 5; r++) {
      const col = RIBBON_COLORS[r];
      ctx.save();
      ctx.strokeStyle = withAlpha(col, (0.74 + 0.18 * Math.sin(t * 2.2 + r)) * ribbonFade);
      ctx.lineWidth = lerp(4.4, 7.6, pinch);
      ctx.lineCap = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 22 * ribbonFade;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = (u - 0.5) * spanX;
        const freq = 2.6 + r * 0.22;
        const amp = lerp(146, 8, pinch) * Math.sin(u * Math.PI);
        const braidOffset = (r - 2) * lerp(48, 0, pinch);
        const y =
          Math.sin(u * Math.PI * freq - t * 2.6 + r * 1.15) * amp +
          braidOffset * Math.cos(u * Math.PI * 1.4 + t * 1.05);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Traveling luminous hero packet zooming along braided ribbons
    drawWithMotionTrail(
      ctx,
      (st, ta) => {
        const sl = st - QD_TT.inference;
        const u = clamp01(((sl - (morphStart - 0.5)) / 5.4) % 1);
        const sp = Easing.sleekInOut(smoothstep(QD_TT.pinchStart - QD_TT.inference, chamberDur - 0.35, sl));
        const x = lerp((u - 0.5) * 1640, 0, sp);
        const y = lerp(Math.sin(u * Math.PI * 2.6 - st * 2.6) * 130 * Math.sin(u * Math.PI), 0, sp);
        drawOpticalSeed(ctx, x, y, lerp(11, 18, sp), mixHexOkLch(CYAN, GOLD, u), '#FFFFFF', 5, ta * ribbonFade);
      },
      t,
      4,
      0.045
    );

    const modalities = [
      { label: 'VISION', x: -560, y: -255 },
      { label: 'LOGIC', x: 0, y: -310 },
      { label: 'LANGUAGE', x: 560, y: -255 },
      { label: 'AUDIO', x: -460, y: 260 },
      { label: 'CODE', x: 460, y: 260 },
    ];
    const labelA =
      smoothstep(morphStart + 0.3, morphStart + 1.4, local) *
      (1 - smoothstep(QD_TT.pinchStart - QD_TT.inference - 0.4, QD_TT.pinchStart - QD_TT.inference + 0.8, local));
    if (labelA > 0.01) {
      ctx.save();
      ctx.font = '600 20px "IBM Plex Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
      }
      const converge = smoothstep(morphStart + 4.5, QD_TT.pinchStart - QD_TT.inference + 0.9, local);
      for (let i = 0; i < modalities.length; i++) {
        const m = modalities[i];
        ctx.fillStyle = withAlpha(RIBBON_COLORS[i], labelA * 0.88);
        ctx.fillText(m.label, lerp(m.x, 0, converge), lerp(m.y, 0, converge * 0.65));
      }
      ctx.restore();
    }
  }

  for (let i = 0; i < SPIRAL_NODES.length; i++) {
    const n = SPIRAL_NODES[i];
    const p = getNodePos(n);
    if (p.alpha <= 0.02) continue;
    const nodeR = n.size * lerp(1.0, 0.52, morphToRibbons) * lerp(1.0, 0.2, pinch);
    drawOpticalSeed(ctx, p.x, p.y, nodeR, n.color, '#FFFFFF', 2.6, p.alpha * (1 - pinch * 0.4));
  }

  drawOpticalSeed(ctx, 0, 0, lerp(18, 12, morphToRibbons) * lerp(1.0, 1.85, pinch), mixHexOkLch(COBALT, GOLD, pinch), '#FFFFFF', 5.2, 1);

  ctx.restore();
  drawRegistrationReticles(ctx, BONE, 0.34 * (1 - pinch * 0.5), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT IV — Scientific Ignition (28.2 – 40.2s)                           */
/* 3D Manifold: Plane -> Proof Lattice -> Bio Torus -> Climate Sphere         */
/* -------------------------------------------------------------------------- */
function renderMovement4Ignition(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - QD_TT.ignition; // 0 .. 12.0s
  const darken = Easing.sleekInOut(smoothstep(9.8, 11.9, local));
  ctx.fillStyle = mixHexOkLab(BONE, INDIGO, darken);
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const gridA = 0.08 * (1 - darken);
  if (gridA > 0.005) {
    ctx.strokeStyle = withAlpha(INK, gridA);
    ctx.lineWidth = 1.2;
    const step = 120;
    const driftX = (local * 18) % step;
    for (let x = -step + driftX; x < STAGE_W + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, STAGE_H);
      ctx.stroke();
    }
    for (let y = 0; y < STAGE_H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(STAGE_W, y);
      ctx.stroke();
    }
  }

  const w1 = Easing.sleekInOut(smoothstep(2.3, 3.25, local));  // Plane -> Lattice (Math)
  const w2 = Easing.sleekInOut(smoothstep(5.3, 6.25, local));  // Lattice -> Torus (Bio)
  const w3 = Easing.sleekInOut(smoothstep(8.1, 9.05, local));  // Torus -> Sphere (Climate)
  const flatten = Easing.sleekInOut(smoothstep(10.0, 11.85, local));

  const rotY = local * 0.68 * (1 - flatten * 0.55) + 0.3;
  const rotX = Math.sin(local * 0.45) * 0.42 + 0.28 * (1 - flatten);
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const fov = 920;
  const camZ = lerp(0.92, 1.12, smoothstep(0, 9.2, local));

  const projected: { x: number; y: number; depth: number; col: string }[] = new Array(MANIFOLD_N);
  for (let i = 0; i < MANIFOLD_N; i++) {
    const p0 = SHAPE_PLANE[i];
    const p1 = SHAPE_LATTICE[i];
    const p2 = SHAPE_TORUS[i];
    const p3 = SHAPE_SPHERE[i];

    const x = lerp(lerp(lerp(p0.x, p1.x, w1), p2.x, w2), p3.x, w3);
    const y = lerp(lerp(lerp(p0.y, p1.y, w1), p2.y, w2), p3.y, w3);
    const z = lerp(lerp(lerp(p0.z, p1.z, w1), p2.z, w2), p3.z, w3);

    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const scale = (fov / (fov + z2 + 220)) * camZ;
    projected[i] = {
      x: x1 * scale * lerp(1, 2.35, flatten),
      y: y2 * scale * (1 - flatten),
      depth: clamp01((z2 + 320) / 640),
      col: mixHexOkLch(COBALT, GOLD, i / MANIFOLD_N),
    };
  }

  ctx.save();
  ctx.translate(CX, CY - 24);

  ctx.strokeStyle = withAlpha(mixHexOkLab(INK, GOLD, darken), 0.16 * (1 - flatten));
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 295 * camZ, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  for (let i = 0; i < MANIFOLD_N - 1; i++) {
    const a = projected[i];
    const b = projected[i + 1];
    ctx.strokeStyle = withAlpha(mixHexOkLab(INK, CYAN, darken), (0.14 + 0.18 * a.depth) * (1 - flatten * 0.7));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (let i = 0; i < MANIFOLD_N; i++) {
    const pt = projected[i];
    const r = lerp(3.4, 6.5, pt.depth) * (1 - flatten * 0.5);
    const fill = darken > 0.35 ? mixHexOkLab(pt.col, '#FFFFFF', 0.4) : i % 4 === 0 ? COBALT : INK;
    ctx.fillStyle = withAlpha(fill, lerp(0.35, 0.96, pt.depth) * (1 - flatten * 0.85));
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(1.5, r), 0, Math.PI * 2);
    ctx.fill();
  }

  if (flatten > 0.05) {
    const hw = STAGE_W * Easing.sleekOut(flatten);
    ctx.strokeStyle = withAlpha(GOLD, flatten * 0.92);
    ctx.lineWidth = lerp(2, 3.5, flatten);
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 22 * flatten;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.5, 24);
    ctx.lineTo(hw * 0.5, 24);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.restore();

  const phrases = [
    { text: 'MATHEMATICS', start: 0.4, end: 3.4 },
    { text: 'BIOLOGY', start: 3.4, end: 6.8 },
    { text: 'CLIMATE & PHYSICS', start: 6.8, end: 9.8 },
  ];
  for (const ph of phrases) {
    if (local >= ph.start - 0.1 && local <= ph.end + 0.35) {
      drawMaskedLine(
        ctx,
        ph.text,
        CX,
        152,
        '700 44px "IBM Plex Mono", "JetBrains Mono", monospace',
        mixHexOkLab(COBALT, GOLD, darken),
        clamp01((local - ph.start) / 0.45),
        clamp01((local - (ph.end - 0.3)) / 0.4),
        10
      );
    }
  }

  drawRegistrationReticles(ctx, mixHexOkLab(INK, BONE, darken), 0.36 * (1 - flatten * 0.4), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT V — The Open Horizon (40.2 – 47.4s)                               */
/* Mirror horizon + honest 5-Level AGI Spectrum Arc                           */
/* -------------------------------------------------------------------------- */
function renderMovement5Horizon(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - QD_TT.horizon; // 0 .. 7.2s
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sky.addColorStop(0, '#090E21');
  sky.addColorStop(0.56, '#131A38');
  sky.addColorStop(1, '#070A14');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  drawDust(ctx, t, 0.72);

  // Subtle 5-Level AGI Spectrum Arc (grounded, honest, serene)
  const arcReveal = Easing.sleekOut(smoothstep(0.6, 2.2, local));
  const arcFade = 1 - smoothstep(6.2, 7.1, local);
  if (arcReveal > 0.01 && arcFade > 0.01) {
    const levels = ['EMERGING', 'COMPETENT', 'EXPERT', 'VIRTUOSO', 'GENERAL'];
    const r = 420;
    const startA = Math.PI * 1.12;
    const endA = Math.PI * 1.88;
    const activeProg = lerp(0.08, 0.36, smoothstep(1.2, 5.2, local)); // Honesty: solidly Emerging -> pushing Competent!

    ctx.save();
    ctx.globalAlpha = arcFade;
    // Track arc
    ctx.strokeStyle = withAlpha(BONE, 0.16);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CX, CY + 120, r, startA, startA + (endA - startA) * arcReveal);
    ctx.stroke();

    // Lit active span
    ctx.strokeStyle = withAlpha(GOLD, 0.9);
    ctx.lineWidth = 5;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(CX, CY + 120, r, startA, startA + (endA - startA) * activeProg * arcReveal);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 5 Level nodes
    levels.forEach((lbl, idx) => {
      const frac = idx / (levels.length - 1);
      const ang = lerp(startA, endA, frac);
      const nx = CX + Math.cos(ang) * r;
      const ny = CY + 120 + Math.sin(ang) * r;
      const lit = frac <= activeProg;
      ctx.fillStyle = lit ? GOLD : withAlpha(BONE, 0.32);
      ctx.beginPath();
      ctx.arc(nx, ny, lit ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();

      const lx = CX + Math.cos(ang) * (r + 48);
      const ly = CY + 120 + Math.sin(ang) * (r + 48);
      ctx.font = '600 18px "IBM Plex Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = lit ? '#FFF4D6' : withAlpha(BONE, 0.38);
      ctx.fillText(lbl, lx, ly);
    });
    ctx.restore();
  }

  // Horizon line & Hero Seed mirror reflection
  ctx.save();
  ctx.strokeStyle = withAlpha('#FFF2D6', 0.72);
  ctx.lineWidth = 2.6;
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, CY);
  ctx.lineTo(STAGE_W, CY);
  ctx.stroke();
  ctx.restore();

  const seedY = CY - 82 + Math.sin(local * 1.8) * 10;
  drawOpticalSeed(ctx, CX, seedY, 13, GOLD, '#FFFFFF', 4.8, 1);

  const refGrad = ctx.createLinearGradient(CX, CY, CX, CY + 200);
  refGrad.addColorStop(0, withAlpha(GOLD, 0.36));
  refGrad.addColorStop(1, 'rgba(255, 181, 71, 0)');
  ctx.fillStyle = refGrad;
  ctx.fillRect(CX - 34, CY + 4, 68, 190);

  drawRegistrationReticles(ctx, BONE, 0.3, t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT VI — Eclipse Dawn (47.4 – 53.4s)                                  */
/* Rising golden eclipse corona + living optimistic harmonic waveform         */
/* -------------------------------------------------------------------------- */
function renderMovement6EclipseDawn(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - QD_TT.eclipse; // 0 .. 6.0s
  const dawn = Easing.sleekInOut(clamp01(local / 5.9));

  const skyTop = mixHexOkLch('#12183B', '#4A2898', dawn);
  const skyMid = mixHexOkLch('#2E2459', '#E060A2', dawn);
  const skyBot = mixHexOkLch('#5B3A4D', '#FFD166', dawn);
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.56, skyMid);
  sky.addColorStop(1, skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  drawDust(ctx, t, 0.55 * (1 - dawn * 0.4));

  const eclipseRise = Easing.sleekInOut(clamp01(local / 5.8));
  const eclipseR = lerp(80, 320, eclipseRise);
  const eclipseY = lerp(CY + 70, CY - 10, eclipseRise);

  const corona = ctx.createRadialGradient(CX, eclipseY, eclipseR * 0.55, CX, eclipseY, eclipseR * 2.8);
  corona.addColorStop(0, withAlpha('#FFF6D8', 0.48 + 0.42 * dawn));
  corona.addColorStop(0.35, withAlpha(GOLD, 0.4 + 0.25 * dawn));
  corona.addColorStop(0.7, withAlpha(ROSE, 0.16));
  corona.addColorStop(1, 'rgba(18, 24, 59, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(CX, eclipseY, eclipseR * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = withAlpha('#FFF6DC', 0.94);
  ctx.lineWidth = lerp(3, 7, eclipseRise);
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 32;
  ctx.beginPath();
  ctx.arc(CX, eclipseY, eclipseR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = mixHexOkLab('#0A0E1E', BONE, smoothstep(0.68, 1.0, eclipseRise));
  ctx.beginPath();
  ctx.arc(CX, eclipseY, eclipseR * 0.985, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Living delicate optimistic white waveform dancing smoothly across sunrise center
  const count = 48;
  const spacing = 28;
  const sx = CX - ((count - 1) * spacing) * 0.5;
  const waveAlpha = smoothstep(0.15, 0.55, dawn) * (1 - smoothstep(0.86, 1.0, dawn));
  if (waveAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = waveAlpha * 0.85;
    for (let i = 0; i < count; i++) {
      const wave = 0.28 + 0.72 * Math.abs(Math.sin(t * 5.6 + i * 0.36));
      const env = Math.sin((i / (count - 1)) * Math.PI);
      const bh = 16 + wave * 135 * env;
      ctx.fillStyle = '#FFFFFF';
      traceRoundedRect(ctx, sx + i * spacing - 5, eclipseY - bh * 0.5, 10, bh, 5);
      ctx.fill();
    }
    ctx.restore();
  }

  drawOpticalSeed(ctx, CX, eclipseY, lerp(14, 22, dawn), GOLD, '#FFFFFF', 4.6, 1);
  drawRegistrationReticles(ctx, BONE, 0.28 * (1 - dawn * 0.5), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT VII — Quiet Dawn Resolve (53.4 – 60.0s, 6.6s serene hold)         */
/* -------------------------------------------------------------------------- */
function renderMovement7Resolve(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - QD_TT.resolve; // 0 .. 6.6s

  const bg = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  bg.addColorStop(0, '#FAF8F3');
  bg.addColorStop(1, '#EBE6DA');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const aura = ctx.createRadialGradient(CX, CY, 20, CX, CY, 620);
  aura.addColorStop(0, withAlpha(GOLD, 0.17 * (0.75 + 0.25 * Math.sin(local * 1.5))));
  aura.addColorStop(0.5, withAlpha(COBALT, 0.07));
  aura.addColorStop(1, 'rgba(244, 242, 236, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const driftZ = Math.exp(lerp(Math.log(1.0), Math.log(1.052), clamp01(local / 6.6)));
  ctx.save();
  ctx.translate(CX, CY - 14);
  ctx.scale(driftZ, driftZ);

  const snap = evalSpring(local, 0, 1, SpringPresets.sleek).position;
  const ringR = lerp(310, 62, clamp01(snap));
  const ringX = lerp(0, 190, Easing.sleekOut(clamp01(local / 0.85)));
  const ringY = lerp(0, -4, Easing.sleekOut(clamp01(local / 0.85)));

  ctx.save();
  ctx.translate(ringX, ringY);
  const ringGrad = ctx.createLinearGradient(-ringR, -ringR, ringR, ringR);
  ringGrad.addColorStop(0, COBALT);
  ringGrad.addColorStop(0.55, VIOLET);
  ringGrad.addColorStop(1, GOLD);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = lerp(6, 13, clamp01(snap));
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();

  const sparkA = local * 1.15 - Math.PI * 0.3;
  drawOpticalSeed(
    ctx,
    Math.cos(sparkA) * ringR,
    Math.sin(sparkA) * ringR,
    5.5,
    GOLD,
    '#FFFFFF',
    3.6,
    smoothstep(0.5, 1.3, local)
  );

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0, 12 * snap), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const wordP = Easing.sleekOut(smoothstep(0.18, 0.95, local));
  if (wordP > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-560, -140, 720, 280);
    ctx.clip();
    ctx.globalAlpha = wordP;
    ctx.fillStyle = INK;
    ctx.font = '800 186px "Plus Jakarta Sans", "Space Grotesk", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
    }
    ctx.fillText('AGI', 96, lerp(58, 0, wordP));
    ctx.restore();
  }

  const ruleP = Easing.sleekOut(smoothstep(0.65, 1.45, local));
  const ruleW = 550 * ruleP;
  if (ruleW > 2) {
    const rGrad = ctx.createLinearGradient(-ruleW * 0.5, 0, ruleW * 0.5, 0);
    rGrad.addColorStop(0, COBALT);
    rGrad.addColorStop(1, GOLD);
    ctx.fillStyle = rGrad;
    traceRoundedRect(ctx, -ruleW * 0.5, 96, ruleW, 3.5, 2);
    ctx.fill();
  }

  drawMaskedLine(
    ctx,
    'THE QUIET DAWN',
    0,
    144,
    '600 26px "IBM Plex Mono", "JetBrains Mono", monospace',
    withAlpha(INK, 0.74),
    smoothstep(0.85, 1.55, local),
    0,
    12
  );

  ctx.restore();

  const metaA = smoothstep(1.2, 2.0, local) * 0.42;
  if (metaA > 0.01) {
    ctx.save();
    ctx.globalAlpha = metaA;
    ctx.fillStyle = INK;
    ctx.font = '500 17px "IBM Plex Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('moven studio  ·  agi-quiet-dawn-60s.mp4  ·  100 bpm  ·  60.0s', CX, STAGE_H - 132);
    ctx.restore();
  }

  drawRegistrationReticles(ctx, INK, 0.24 * smoothstep(0.6, 1.4, local), t);
}
