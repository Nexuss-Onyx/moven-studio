/**
 * Flagship Film Renderer: "AGI — First Light" (Completely Original, Voiceless)
 *
 * 36.0s @ 100.0 BPM (60 beats exact) — zero narration, zero subtitles, zero slide cuts.
 * Built around ONE continuous optical protagonist ("The Seed") inside a single
 * uninterrupted vector world where every movement physically morphs into the next:
 *
 *   I.   Singularity  ( 0.0 –  6.0s) Bone alabaster, AGI monogram, orbiting Seed -> aperture dive
 *   II.  Inference    ( 6.0 – 12.0s) Obsidian chamber, Fermat spiral mitosis -> neural graph pulses
 *   III. Synthesis    (12.0 – 18.0s) Nodes morph directly into 5 braided OkLCH ribbons -> shutter close
 *   IV.  Ignition     (18.0 – 24.0s) Alabaster 3D morphing manifold (Plane->Lattice->Torus->Sphere)
 *   V.   Stillness    (24.0 – 30.0s) Manifold flattens to horizon beam -> eclipse dawn swell
 *   VI.  First Light  (30.0 – 36.0s) Eclipse snaps into AGI lockup with breathing optical drift
 *
 * Complexity:
 *   - All node graphs, 3D geometries, and starfields are precomputed once at module load.
 *   - Per-frame cost is strictly O(n) where n <= 96 vertices, pure in timestamp `t`.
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
import { STAGE_H, STAGE_W, traceRoundedRect } from './primitives';
import { drawWithMotionTrail } from './kit';

// Original optical palette — warm bone alabaster, graphite obsidian, electric cobalt, champagne gold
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

/* -------------------------------------------------------------------------- */
/* Precomputed Deterministic Structures (zero per-frame allocations)          */
/* -------------------------------------------------------------------------- */

interface SpiralNode {
  idx: number;
  spiralX: number;
  spiralY: number;
  ribbonIdx: number; // 0..4
  ribbonU: number; // 0..1 across screen
  phase: number;
  birthBeat: number; // 0..1 staggered mitosis emergence
  size: number;
  color: string;
}

const RIBBON_COLORS = [COBALT, CYAN, VIOLET, ROSE, GOLD];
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
      spiralY: Math.sin(theta) * r * 0.88,
      ribbonIdx,
      ribbonU,
      phase: hashFloat(i, 17) * Math.PI * 2,
      birthBeat: Math.pow(frac, 0.72),
      size: 4.5 + hashFloat(i, 53) * 6.5,
      color: RIBBON_COLORS[ribbonIdx],
    });
  }
  return out;
})();

// Precomputed sparse nearest-neighbor synaptic edges (k=2 per node, zero O(n²) per frame!)
const SPIRAL_EDGES: { a: number; b: number; dist: number; phase: number }[] = (() => {
  const edges: { a: number; b: number; dist: number; phase: number }[] = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    let best1 = -1;
    let d1 = Infinity;
    let best2 = -1;
    let d2 = Infinity;
    const ni = SPIRAL_NODES[i];
    for (let j = i + 1; j < NODE_COUNT; j++) {
      const nj = SPIRAL_NODES[j];
      const dx = ni.spiralX - nj.spiralX;
      const dy = ni.spiralY - nj.spiralY;
      const d = Math.hypot(dx, dy);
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
    if (best1 >= 0 && d1 < 230) {
      edges.push({ a: i, b: best1, dist: d1, phase: hashFloat(i, best1) });
    }
    if (best2 >= 0 && d2 < 230) {
      edges.push({ a: i, b: best2, dist: d2, phase: hashFloat(best2, i) });
    }
  }
  return edges;
})();

// Precomputed ambient optical dust points (reused calmly in obsidian & indigo acts)
const DUST_POINTS = (() => {
  const rng = createRng(88421);
  return Array.from({ length: 70 }, (_, i) => ({
    x: rng() * STAGE_W,
    y: rng() * STAGE_H,
    r: 1.1 + rng() * 2.4,
    speed: 6 + rng() * 16,
    phase: rng() * Math.PI * 2,
    tint: i % 5 === 0 ? GOLD : i % 3 === 0 ? CYAN : '#FFFFFF',
  }));
})();

// Precomputed 3D Manifold Vertex Cloud (96 points morphing smoothly: Plane -> Lattice -> Torus -> Sphere -> Horizon)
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
    // 1. Flat architectural Plane grid (12 x 8)
    const gx = (i % 12) / 11 - 0.5;
    const gy = Math.floor(i / 12) / 7 - 0.5;
    SHAPE_PLANE.push({ x: gx * 640, y: gy * 340, z: Math.sin(gx * 5 + gy * 4) * 28 });

    // 2. Crisp 3D Lattice cube (6 x 4 x 4)
    const lx = ((i % 6) / 5 - 0.5) * 440;
    const ly = ((Math.floor(i / 6) % 4) / 3 - 0.5) * 320;
    const lz = (Math.floor(i / 24) / 3 - 0.5) * 320;
    SHAPE_LATTICE.push({ x: lx, y: ly, z: lz });

    // 3. Interlaced Torus
    const u = (i / MANIFOLD_N) * Math.PI * 2 * 6;
    const v = (i / MANIFOLD_N) * Math.PI * 2;
    const R = 235;
    const r = 82;
    SHAPE_TORUS.push({
      x: (R + r * Math.cos(u)) * Math.cos(v),
      y: r * Math.sin(u),
      z: (R + r * Math.cos(u)) * Math.sin(v),
    });

    // 4. Fibonacci Geodesic Sphere
    const y = 1 - (i / (MANIFOLD_N - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = goldenAngle * i;
    SHAPE_SPHERE.push({
      x: Math.cos(th) * rad * 265,
      y: y * 265,
      z: Math.sin(th) * rad * 265,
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
  ctx.save();
  ctx.strokeStyle = withAlpha(color, alpha);
  ctx.lineWidth = 2;
  // 4 precision L-brackets at optical safe corners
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
  // Subtle tabular coordinate whisper (purely visual craft, zero telemetry clutter)
  ctx.fillStyle = withAlpha(color, alpha * 0.72);
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`0${Math.min(6, Math.floor(t / 6) + 1)}`, pad + 36, pad + 2);
  ctx.textAlign = 'right';
  const deg = ((t * 18) % 360).toFixed(0).padStart(3, '0');
  ctx.fillText(`${deg}°`, STAGE_W - pad - 36, pad + 2);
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
  const slideIn = (1 - Easing.sleekOut(clamp01(enterP))) * 88;
  const slideOut = Easing.gentleIn(clamp01(exitP)) * -88;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 760, y - 95, 1520, 190);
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
    const x = (d.x + t * d.speed * 0.45) % STAGE_W;
    const y = (d.y + Math.sin(t * 0.45 + d.phase) * 26 + STAGE_H) % STAGE_H;
    const tw = 0.35 + 0.65 * Math.sin(t * 1.9 + d.phase);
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
  closeAmount: number, // 0 = wide open, 1 = fully sealed
  rotation: number,
  bladeColor: string,
  edgeAccent: string
): void {
  if (closeAmount <= 0.005) return;
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(rotation);
  const outerR = Math.hypot(CX, CY) * 1.28;
  // Inner polygonal opening shrinks smoothly to 0
  const holeR = Math.max(0, (1 - closeAmount) * outerR * 0.92);

  // Build inverted aperture polygon (even-odd fill creates razor-crisp camera iris!)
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

  // Hairline blade seam lines radiating from inner hexagon vertices for authentic lens craft
  if (holeR > 1.5 && closeAmount > 0.05) {
    ctx.strokeStyle = withAlpha(edgeAccent, 0.45 * Math.sin(closeAmount * Math.PI));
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

/* -------------------------------------------------------------------------- */
/* Master Pure Frame Evaluator (continuous across all 36.0s)                  */
/* -------------------------------------------------------------------------- */

export function renderAgiFilmFrame(ctx: CanvasRenderingContext2D, t: number): void {
  // Base fill
  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Seamless overlapping movement bands (NEVER hard-cut without shared geometry!)
  if (t < 6.0) {
    renderMovement1Singularity(ctx, t);
  } else if (t < 18.0) {
    // Movements II & III share one uninterrupted obsidian optical chamber!
    renderMovements2And3Chamber(ctx, t);
  } else if (t < 24.4) {
    renderMovement4Ignition(ctx, t);
  } else if (t < 30.0) {
    renderMovement5Stillness(ctx, t);
  } else {
    renderMovement6Resolve(ctx, t);
  }

  // Transition I -> II: Expanding obsidian circular aperture plunge centered on the Seed (4.75 -> 6.05s)
  if (t >= 4.75 && t <= 6.25) {
    if (t < 6.0) {
      const openP = Easing.sleekInOut(clamp01((t - 4.85) / 1.15));
      const r = openP * Math.hypot(CX, CY) * 1.12;
      if (r > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.clip();
        renderMovements2And3Chamber(ctx, Math.max(6.0, t + 0.01));
        ctx.restore();

        // Luminous optical rim ring on expanding aperture edge
        ctx.save();
        ctx.strokeStyle = withAlpha(COBALT, 0.85 * (1 - openP * 0.6));
        ctx.lineWidth = lerp(6, 2.5, openP);
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Transition III -> IV: 6-Blade Rotating Optical Shutter sealing obsidian -> opening bone alabaster (17.25 -> 18.85s)
  if (t >= 17.25 && t <= 18.85) {
    const isClosing = t < 18.0;
    const p = isClosing
      ? Easing.sleekInOut(clamp01((t - 17.25) / 0.75))
      : 1 - Easing.sleekOut(clamp01((t - 18.0) / 0.85));
    const rot = lerp(-0.35, 0.48, clamp01((t - 17.25) / 1.6));
    drawSixBladeShutter(ctx, p, rot, BONE, COBALT);
    // Warm core flash precisely at shutter apex
    const apexGlow = 1 - Math.abs(t - 18.0) / 0.28;
    if (apexGlow > 0) {
      drawOpticalSeed(ctx, CX, CY, 14 * apexGlow, GOLD, '#FFFFFF', 9, apexGlow * 0.85);
    }
  }

  // Transition V -> VI: Seamless radiant solar bloom as eclipse snaps into bone alabaster (29.45 -> 30.65s)
  if (t >= 29.45 && t <= 30.65) {
    const dist = Math.abs(t - 30.0);
    const bloom = Math.pow(Math.max(0, 1 - dist / 0.65), 1.8);
    if (bloom > 0.01) {
      ctx.save();
      const rg = ctx.createRadialGradient(CX, CY, 0, CX, CY, STAGE_W * 0.82);
      rg.addColorStop(0, withAlpha('#FFFFFF', bloom * 0.92));
      rg.addColorStop(0.45, withAlpha(GOLD, bloom * 0.42));
      rg.addColorStop(1, withAlpha(BONE, bloom * 0.15));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }
  }
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT I — Singularity (0.0 – 6.0s)                                      */
/* -------------------------------------------------------------------------- */
function renderMovement1Singularity(ctx: CanvasRenderingContext2D, t: number): void {
  // Subtle warm alabaster radial studio falloff
  const bg = ctx.createRadialGradient(CX, CY, 60, CX, CY, 1280);
  bg.addColorStop(0, '#FCFBF8');
  bg.addColorStop(1, '#E7E3D8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Perceptual log-space continuous camera push (zero static hold!)
  const logZ = lerp(Math.log(1.0), Math.log(1.18), Easing.sleekInOut(clamp01(t / 5.4)));
  const camZ = Math.exp(logZ);

  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(camZ, camZ);

  // Rotating ultra-thin concentric optical lens rings expanding around center
  const ringExpand = Easing.sleekOut(clamp01((t + 0.35) / 2.2));
  for (let i = 0; i < 4; i++) {
    const r = (195 + i * 112) * (0.85 + 0.15 * ringExpand) + Math.sin(t * 0.9 + i) * 6;
    const alpha = (0.16 - i * 0.03) * (1 - smoothstep(4.6, 5.2, t));
    ctx.strokeStyle = withAlpha(INK, alpha);
    ctx.lineWidth = i === 0 ? 1.8 : 1.2;
    ctx.setLineDash(i % 2 === 1 ? [8, 12] : []);
    ctx.lineDashOffset = -t * (18 + i * 9);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Horizontal precision optical hairline slicing across the entire frame
  const lineW = STAGE_W * Easing.sleekOut(clamp01((t + 0.45) / 1.4));
  ctx.strokeStyle = withAlpha(INK, 0.22);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-lineW * 0.5, 0);
  ctx.lineTo(lineW * 0.5, 0);
  ctx.stroke();

  // Frame-0 legible sculptural monogram: "AGI" (pre-rolled -0.45s so t=0 is crisp & iconic!)
  const enterT = clamp01((t + 0.45) / 0.9);
  const wordFade = 1 - smoothstep(4.35, 5.05, t);
  const track = lerp(22, 58, smoothstep(0.0, 5.0, t));
  if (wordFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = Easing.sleekOut(enterT) * wordFade;
    ctx.font = '800 220px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${track}px`;
    }
    ctx.fillStyle = INK;
    // Slight offset compensating trailing letterSpacing centering
    ctx.fillText('AGI', track * 0.42, 4);

    // Subtle hairline cobalt accent bar sweeping below "AGI"
    const barW = lerp(120, 460, smoothstep(0.15, 2.8, t));
    ctx.fillStyle = COBALT;
    traceRoundedRect(ctx, -barW * 0.5, 118, barW, 4, 2);
    ctx.fill();
    ctx.restore();
  }

  // Hero Optical Seed orbiting smoothly on elliptical path -> snapping dead center to trigger dive!
  const snapP = smoothstep(3.8, 4.75, t);
  const orbitAngle = t * 1.65 - Math.PI * 0.15;
  const rx = lerp(330, 0, Easing.sleekInOut(snapP));
  const ry = lerp(155, 0, Easing.sleekInOut(snapP));
  const sx = Math.cos(orbitAngle) * rx;
  const sy = Math.sin(orbitAngle) * ry;

  // Motion trail ribbon trailing gracefully behind the orbiting Seed
  drawWithMotionTrail(
    ctx,
    (st, trailA) => {
      const sp = smoothstep(3.8, 4.75, st);
      const oa = st * 1.65 - Math.PI * 0.15;
      const trx = lerp(330, 0, Easing.sleekInOut(sp));
      const try_ = lerp(155, 0, Easing.sleekInOut(sp));
      const tx = Math.cos(oa) * trx;
      const ty = Math.sin(oa) * try_;
      const pulse = 1 + 0.18 * Math.sin(st * 4.5);
      drawOpticalSeed(ctx, tx, ty, lerp(11, 22, sp) * pulse, COBALT, '#FFFFFF', 4.6, trailA);
    },
    t,
    5,
    0.09
  );

  // Subtle orbital ring impulse when Seed locks center at t=4.75s
  if (t >= 4.45) {
    const imp = clamp01((t - 4.45) / 0.65);
    ctx.strokeStyle = withAlpha(COBALT, (1 - imp) * 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, lerp(18, 220, Easing.sleekOut(imp)), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Quiet crisp descriptor under bottom margin — pre-rolled so Frame 0 feels museum-finished
  ctx.save();
  ctx.globalAlpha = 0.55 * wordFade;
  ctx.fillStyle = INK;
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '8px';
  }
  ctx.fillText('FIRST LIGHT', 4, 210);
  ctx.restore();

  void sx;
  void sy;
  ctx.restore();

  drawRegistrationReticles(ctx, INK, 0.36 * wordFade, t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENTS II & III — Continuous Obsidian Chamber (6.0 – 18.0s)             */
/* Spiral Mitosis -> Seamless Morph into 5 Braided OkLCH Optical Ribbons      */
/* -------------------------------------------------------------------------- */
function renderMovements2And3Chamber(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - 6.0; // 0..12s

  // Smooth deep obsidian -> rich cobalt-tinted midnight shift as ribbons synthesize
  const synthMix = smoothstep(5.4, 9.2, local);
  const bgTop = mixHexOkLab(OBSIDIAN, '#070D1F', synthMix);
  const bgBot = mixHexOkLab('#0A0E17', '#101530', synthMix);
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Ambient central radial lift
  const lift = ctx.createRadialGradient(CX, CY, 40, CX, CY, 880);
  lift.addColorStop(0, withAlpha(mixHexOkLch(COBALT, GOLD, smoothstep(8.2, 11.4, local)), 0.16));
  lift.addColorStop(1, 'rgba(7, 9, 12, 0)');
  ctx.fillStyle = lift;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  drawDust(ctx, t, 0.65);

  // Continuous morph factor: 0 = Fermat Spiral Graph (Mvt II), 1 = Braided Spectral Ribbons (Mvt III)
  const morphToRibbons = Easing.sleekInOut(smoothstep(4.9, 6.9, local));
  // Pinch factor at end of Mvt III pulling all ribbons tightly into the shutter apex!
  const pinch = Easing.sleekInOut(smoothstep(10.2, 11.75, local));

  // Smooth camera breathing & slow rotation in Mvt II -> steady horizontal glide in Mvt III
  const rotAngle = (1 - morphToRibbons) * (local * 0.18);
  const camZoom = lerp(
    lerp(0.84, 1.06, Easing.sleekOut(clamp01(local / 2.2))),
    1.0 + smoothstep(6.0, 11.5, local) * 0.12,
    morphToRibbons
  );

  // Subtle background kinetic words behind the geometry in Mvt II (zero slide boxes!)
  if (local < 6.4) {
    const words = [
      { label: 'PERCEIVE', start: 0.35, end: 2.15 },
      { label: 'REASON', start: 2.15, end: 3.95 },
      { label: 'SYNTHESIZE', start: 3.95, end: 5.85 },
    ];
    for (const w of words) {
      if (local >= w.start - 0.1 && local <= w.end + 0.35) {
        const ep = clamp01((local - w.start) / 0.48);
        const xp = clamp01((local - (w.end - 0.28)) / 0.4);
        drawMaskedLine(
          ctx,
          w.label,
          CX,
          CY,
          '800 184px "Space Grotesk", sans-serif',
          withAlpha('#F4F2EC', 0.14),
          ep,
          xp,
          18
        );
      }
    }
  }

  // Helper returning exact continuous (x, y) of any node at time t across BOTH movements
  const getNodePos = (node: SpiralNode, timeSec: number): { x: number; y: number; alpha: number } => {
    const l = timeSec - 6.0;
    const birth = spring01(Math.max(0, l - node.birthBeat * 2.2), SpringPresets.sleek);
    // 1. Fermat spiral position with gentle orbital drift
    const ca = Math.cos(rotAngle);
    const sa = Math.sin(rotAngle);
    const pulseR = 1 + 0.045 * Math.sin(timeSec * 2.1 + node.phase);
    const sx = (node.spiralX * ca - node.spiralY * sa) * pulseR * birth;
    const sy = (node.spiralX * sa + node.spiralY * ca) * pulseR * birth;

    // 2. Braided horizontal spectral ribbon position
    const spanX = lerp(1640, 120, pinch);
    const rx = (node.ribbonU - 0.5) * spanX;
    const freq = 2.6 + node.ribbonIdx * 0.22;
    const amp = lerp(145, 8, pinch) * Math.sin(node.ribbonU * Math.PI);
    const braidOffset = (node.ribbonIdx - 2) * lerp(48, 0, pinch);
    const ry =
      Math.sin(node.ribbonU * Math.PI * freq - timeSec * 2.8 + node.ribbonIdx * 1.15) * amp +
      braidOffset * Math.cos(node.ribbonU * Math.PI * 1.4 + timeSec * 1.1);

    return {
      x: lerp(sx, rx, morphToRibbons),
      y: lerp(sy, ry, morphToRibbons),
      alpha: clamp01(birth),
    };
  };

  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(camZoom, camZoom);

  // Draw sparse synaptic connections during Mvt II (smoothly fading into ribbons)
  const edgeFade = 1 - smoothstep(4.9, 6.2, local);
  if (edgeFade > 0.01) {
    for (let i = 0; i < SPIRAL_EDGES.length; i++) {
      const e = SPIRAL_EDGES[i];
      const pa = getNodePos(SPIRAL_NODES[e.a], t);
      const pb = getNodePos(SPIRAL_NODES[e.b], t);
      const ea = Math.min(pa.alpha, pb.alpha) * edgeFade;
      if (ea <= 0.02) continue;

      ctx.strokeStyle = withAlpha(CYAN, 0.2 * ea);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      // Traveling synaptic signal dot racing along edge
      const pulseU = (t * 0.85 + e.phase) % 1;
      const px = lerp(pa.x, pb.x, pulseU);
      const py = lerp(pa.y, pb.y, pulseU);
      ctx.fillStyle = withAlpha(e.phase > 0.66 ? GOLD : CYAN, 0.78 * ea);
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw 5 continuous glowing OkLCH optical filaments fading smoothly IN as nodes settle into braid
  const ribbonFade = smoothstep(5.0, 6.5, local);
  if (ribbonFade > 0.01) {
    const segs = 72;
    const spanX = lerp(1760, 120, pinch);
    for (let r = 0; r < 5; r++) {
      const col = RIBBON_COLORS[r];
      ctx.save();
      ctx.strokeStyle = withAlpha(col, (0.72 + 0.2 * Math.sin(t * 2.4 + r)) * ribbonFade);
      ctx.lineWidth = lerp(4.2, 7.5, pinch);
      ctx.lineCap = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 22 * ribbonFade;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = (u - 0.5) * spanX;
        const freq = 2.6 + r * 0.22;
        const amp = lerp(150, 8, pinch) * Math.sin(u * Math.PI);
        const braidOffset = (r - 2) * lerp(48, 0, pinch);
        const y =
          Math.sin(u * Math.PI * freq - t * 2.8 + r * 1.15) * amp +
          braidOffset * Math.cos(u * Math.PI * 1.4 + t * 1.1);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Traveling luminous hero packet zooming across the braided synthesis ribbon with motion trail!
    const packetU = ((local - 5.2) / 5.2) % 1;
    if (local >= 5.2) {
      drawWithMotionTrail(
        ctx,
        (st, ta) => {
          const sl = st - 6.0;
          const u = clamp01(((sl - 5.2) / 5.2) % 1);
          const sp = Easing.sleekInOut(smoothstep(10.2, 11.75, sl));
          const x = lerp((u - 0.5) * 1640, 0, sp);
          const y = lerp(Math.sin(u * Math.PI * 2.6 - st * 2.8) * 130 * Math.sin(u * Math.PI), 0, sp);
          drawOpticalSeed(ctx, x, y, lerp(11, 18, sp), mixHexOkLch(CYAN, GOLD, u), '#FFFFFF', 5, ta * ribbonFade);
        },
        t,
        4,
        0.045
      );
    }

    // Balanced symmetrical placement for the 5 modality labels drifting into convergence
    const modalities = [
      { label: 'VISION', x: -560, y: -255 },
      { label: 'LOGIC', x: 0, y: -310 },
      { label: 'LANGUAGE', x: 560, y: -255 },
      { label: 'AUDIO', x: -460, y: 270 },
      { label: 'CODE', x: 460, y: 270 },
    ];
    const labelA = smoothstep(5.8, 6.8, local) * (1 - smoothstep(10.0, 11.0, local));
    if (labelA > 0.01) {
      ctx.save();
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
      }
      const converge = smoothstep(8.2, 11.0, local);
      for (let i = 0; i < modalities.length; i++) {
        const m = modalities[i];
        ctx.fillStyle = withAlpha(RIBBON_COLORS[i], labelA * 0.85);
        ctx.fillText(m.label, lerp(m.x, 0, converge), lerp(m.y, 0, converge * 0.65));
      }
      ctx.restore();
    }
    void packetU;
  }

  // Draw all 80 morphing luminous nodes smoothly flowing from spiral -> ribbon -> pinch!
  for (let i = 0; i < SPIRAL_NODES.length; i++) {
    const n = SPIRAL_NODES[i];
    const p = getNodePos(n, t);
    if (p.alpha <= 0.02) continue;
    const nodeR = n.size * lerp(1.0, 0.52, morphToRibbons) * lerp(1.0, 0.2, pinch);
    drawOpticalSeed(ctx, p.x, p.y, nodeR, n.color, '#FFFFFF', 2.6, p.alpha * (1 - pinch * 0.4));
  }

  // Persistent center Hero Seed
  const coreScale = lerp(18, 12, morphToRibbons) * lerp(1.0, 1.8, pinch);
  drawOpticalSeed(ctx, 0, 0, coreScale, mixHexOkLch(COBALT, GOLD, pinch), '#FFFFFF', 5.2, 1);

  ctx.restore();

  drawRegistrationReticles(ctx, '#F4F2EC', 0.34 * (1 - pinch * 0.5), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT IV — Ignition: Alabaster 3D Morphing Manifold (18.0 – 24.4s)      */
/* Plane -> Lattice -> Torus Rings -> Geodesic Sphere -> Flatten to Horizon   */
/* -------------------------------------------------------------------------- */
function renderMovement4Ignition(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - 18.0;

  // Smooth transition from bone alabaster -> midnight indigo right in final 1.4s (flattening into Mvt V!)
  const darken = Easing.sleekInOut(smoothstep(4.9, 6.25, local));
  const bgCol = mixHexOkLab(BONE, INDIGO, darken);
  ctx.fillStyle = bgCol;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Subtle architectural Swiss grid fading smoothly with darkening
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

  // Smooth point-for-point morph weights across the 4 structural forms (1.5s bars)
  const w1 = Easing.sleekInOut(smoothstep(1.1, 1.85, local)); // Plane -> Lattice
  const w2 = Easing.sleekInOut(smoothstep(2.6, 3.35, local)); // Lattice -> Torus
  const w3 = Easing.sleekInOut(smoothstep(4.0, 4.75, local)); // Torus -> Sphere
  const flatten = Easing.sleekInOut(smoothstep(5.05, 6.2, local)); // Sphere -> Razor Horizon Line!

  // Continuous 3D rotation decelerating gently as it flattens
  const rotY = local * 0.72 * (1 - flatten * 0.55) + 0.3;
  const rotX = Math.sin(local * 0.48) * 0.42 + 0.28 * (1 - flatten);
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const fov = 920;
  const camZ = lerp(0.92, 1.12, smoothstep(0, 4.8, local));

  const projected: { x: number; y: number; depth: number; col: string }[] = new Array(MANIFOLD_N);
  for (let i = 0; i < MANIFOLD_N; i++) {
    const p0 = SHAPE_PLANE[i];
    const p1 = SHAPE_LATTICE[i];
    const p2 = SHAPE_TORUS[i];
    const p3 = SHAPE_SPHERE[i];

    let x = lerp(lerp(lerp(p0.x, p1.x, w1), p2.x, w2), p3.x, w3);
    let y = lerp(lerp(lerp(p0.y, p1.y, w1), p2.y, w2), p3.y, w3);
    let z = lerp(lerp(lerp(p0.z, p1.z, w1), p2.z, w2), p3.z, w3);

    // Rotate Y then X
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    // Perspective projection
    const scale = (fov / (fov + z2 + 220)) * camZ;
    // Compress Y directly into razor horizon line y = 0 during Mvt IV -> V transition!
    const px = x1 * scale * lerp(1, 2.35, flatten);
    const py = y2 * scale * (1 - flatten);

    const depth = clamp01((z2 + 320) / 640);
    const col = mixHexOkLch(COBALT, GOLD, i / MANIFOLD_N);
    projected[i] = { x: px, y: py, depth, col };
  }

  ctx.save();
  ctx.translate(CX, CY);

  // Subtle concentric background halo ring anchoring the manifold (clears bottom text cleanly)
  ctx.strokeStyle = withAlpha(mixHexOkLab(INK, GOLD, darken), 0.16 * (1 - flatten));
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 305 * camZ, 0, Math.PI * 2);
  ctx.stroke();

  // Hairline sequential structural spline threads linking adjacent manifold vertices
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

  // Crisp glowing nodes
  for (let i = 0; i < MANIFOLD_N; i++) {
    const pt = projected[i];
    const r = lerp(3.2, 6.4, pt.depth) * (1 - flatten * 0.5);
    const fill = darken > 0.35 ? mixHexOkLab(pt.col, '#FFFFFF', 0.4) : i % 4 === 0 ? COBALT : INK;
    ctx.fillStyle = withAlpha(fill, lerp(0.35, 0.96, pt.depth) * (1 - flatten * 0.85));
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(1.5, r), 0, Math.PI * 2);
    ctx.fill();
  }

  // Razor-sharp horizontal horizon line emerging smoothly right as manifold flattens!
  if (flatten > 0.05) {
    const hw = STAGE_W * Easing.sleekOut(flatten);
    ctx.strokeStyle = withAlpha(GOLD, flatten * 0.9);
    ctx.lineWidth = lerp(2, 3.5, flatten);
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 22 * flatten;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.5, 0);
    ctx.lineTo(hw * 0.5, 0);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.restore();

  // Sharp beat-locked editorial kinetic phrases slicing smoothly above/below the ring
  const phrases = [
    { text: 'NOT A SLIDE.', start: 0.2, end: 1.75 },
    { text: 'NOT A TOOL.', start: 1.75, end: 3.3 },
    { text: 'A LIVING MIND.', start: 3.3, end: 4.95 },
  ];
  for (const ph of phrases) {
    if (local >= ph.start - 0.1 && local <= ph.end + 0.35) {
      const ep = clamp01((local - ph.start) / 0.42);
      const xp = clamp01((local - (ph.end - 0.25)) / 0.38);
      drawMaskedLine(
        ctx,
        ph.text,
        CX,
        STAGE_H - 138,
        '800 72px "Space Grotesk", sans-serif',
        mixHexOkLab(INK, BONE, darken),
        ep,
        xp,
        10
      );
    }
  }

  drawRegistrationReticles(ctx, mixHexOkLab(INK, BONE, darken), 0.36 * (1 - flatten * 0.4), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT V — Stillness & Eclipse Dawn (24.0 – 30.0s)                       */
/* Stop-time horizon calm -> rising golden eclipse flooding to bone alabaster */
/* -------------------------------------------------------------------------- */
function renderMovement5Stillness(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - 24.0;

  // Deep midnight indigo sky warming into golden-amber dawn as eclipse swells!
  const dawn = Easing.sleekInOut(smoothstep(3.6, 5.95, local));
  const skyTop = mixHexOkLch(INDIGO, '#1B2552', dawn);
  const skyMid = mixHexOkLch('#0B1021', '#5D3D6B', dawn);
  const skyBot = mixHexOkLch('#070A14', GOLD, dawn * 0.92);

  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.58, skyMid);
  sky.addColorStop(1, skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  drawDust(ctx, t, 0.8 * (1 - dawn * 0.6));

  // Rising eclipse halo behind the horizon beam
  const eclipseRise = Easing.sleekInOut(smoothstep(2.9, 5.9, local));
  const eclipseR = lerp(24, 340, eclipseRise);
  const eclipseY = lerp(CY + 45, CY, eclipseRise);

  // Soft solar corona expanding seamlessly
  const corona = ctx.createRadialGradient(CX, eclipseY, eclipseR * 0.6, CX, eclipseY, eclipseR * 2.8);
  corona.addColorStop(0, withAlpha('#FFF2D1', 0.45 + 0.45 * dawn));
  corona.addColorStop(0.35, withAlpha(GOLD, 0.35 + 0.3 * dawn));
  corona.addColorStop(0.7, withAlpha(COBALT, 0.16));
  corona.addColorStop(1, 'rgba(11, 16, 33, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(CX, eclipseY, eclipseR * 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Crisp rising eclipse ring & dark inner disc (high-craft optical silhouette)
  if (eclipseRise > 0.02) {
    ctx.save();
    ctx.strokeStyle = withAlpha('#FFF4DA', 0.92);
    ctx.lineWidth = lerp(2, 6.5, eclipseRise);
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 34;
    ctx.beginPath();
    ctx.arc(CX, eclipseY, eclipseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = mixHexOkLab('#090D1B', BONE, smoothstep(0.78, 1.0, eclipseRise));
    ctx.beginPath();
    ctx.arc(CX, eclipseY, eclipseR * 0.985, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Serene horizontal mirror horizon line (carries seamlessly over from Mvt IV!)
  const horizonAlpha = 1 - smoothstep(4.6, 5.7, local);
  if (horizonAlpha > 0.01) {
    ctx.save();
    ctx.strokeStyle = withAlpha('#FFF2D6', 0.72 * horizonAlpha);
    ctx.lineWidth = 2.6;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(0, CY);
    ctx.lineTo(STAGE_W, CY);
    ctx.stroke();
    ctx.restore();
  }

  // Original Hero Seed levitating calmly above horizon with delicate water reflection below
  const seedBob = Math.sin(local * 1.9) * 10;
  const seedY = lerp(CY - 90, CY, smoothstep(3.5, 5.5, local)) + seedBob * (1 - dawn);
  drawOpticalSeed(ctx, CX, seedY, lerp(11, 20, dawn), GOLD, '#FFFFFF', 4.8, 1);
  if (horizonAlpha > 0.05) {
    // Symmetric mirror reflection fading gently underneath horizon line
    const refGrad = ctx.createLinearGradient(CX, CY, CX, CY + 190);
    refGrad.addColorStop(0, withAlpha(GOLD, 0.36 * horizonAlpha));
    refGrad.addColorStop(1, 'rgba(255, 181, 71, 0)');
    ctx.fillStyle = refGrad;
    ctx.fillRect(CX - 32, CY + 4, 64, 180);
  }

  // Whisper-quiet editorial typography fading out gracefully before the eclipse peaks
  const textFade = smoothstep(0.35, 1.2, local) * (1 - smoothstep(3.6, 4.4, local));
  if (textFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = textFade;
    ctx.fillStyle = '#F4F2EC';
    ctx.font = '600 42px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const spread = lerp(12, 26, clamp01(local / 4.2));
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spread}px`;
    }
    ctx.fillText('BUILT FOR CLARITY', CX + spread * 0.35, CY - 210);
    ctx.restore();
  }

  drawRegistrationReticles(ctx, BONE, 0.28 * (1 - dawn * 0.5), t);
}

/* -------------------------------------------------------------------------- */
/* MOVEMENT VI — First Light Resolve (30.0 – 36.0s, 6.0s breathing hold)      */
/* Eclipse snaps into precision ring beside monumental AGI wordmark           */
/* -------------------------------------------------------------------------- */
function renderMovement6Resolve(ctx: CanvasRenderingContext2D, t: number): void {
  const local = t - 30.0;

  // Warm bone alabaster canvas with soft golden horizon lift underneath
  const bg = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  bg.addColorStop(0, '#FAF8F3');
  bg.addColorStop(1, '#EBE6DA');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Subtle ambient gold-cobalt glow behind logo center
  const aura = ctx.createRadialGradient(CX, CY, 20, CX, CY, 620);
  aura.addColorStop(0, withAlpha(GOLD, 0.16 * (0.75 + 0.25 * Math.sin(local * 1.6))));
  aura.addColorStop(0.5, withAlpha(COBALT, 0.07));
  aura.addColorStop(1, 'rgba(244, 242, 236, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Gentle perceptual log-space camera drift so even the 6s resolve breathes alive!
  const driftZ = Math.exp(lerp(Math.log(1.0), Math.log(1.055), clamp01(local / 6.0)));
  ctx.save();
  ctx.translate(CX, CY);
  ctx.scale(driftZ, driftZ);

  // Sculptural optical ring snapping inward from eclipse scale via analytical spring
  const snap = evalSpring(local, 0, 1, SpringPresets.sleek).position;
  const ringR = lerp(310, 62, clamp01(snap));
  const ringX = lerp(0, 190, Easing.sleekOut(clamp01(local / 0.85)));
  const ringY = lerp(0, -4, Easing.sleekOut(clamp01(local / 0.85)));

  // Thin sweeping cobalt-to-gold gradient ring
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

  // Gentle orbiting tiny spark node tracing the optical mark perimeter
  const sparkA = local * 1.1 - Math.PI * 0.3;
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

  // Solid focal seed at the center of the ring
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0, 12 * snap), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Monumental "AGI" wordmark sliding out cleanly from clip mask beside optical ring
  const wordP = Easing.sleekOut(smoothstep(0.18, 0.95, local));
  if (wordP > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-560, -140, 720, 280);
    ctx.clip();
    ctx.globalAlpha = wordP;
    ctx.fillStyle = INK;
    ctx.font = '800 186px "Space Grotesk", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
    }
    ctx.fillText('AGI', 96, lerp(58, 0, wordP));
    ctx.restore();
  }

  // Hairline baseline rule gliding open across lockup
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

  // Crisp restrained tagline gliding gently below baseline
  drawMaskedLine(
    ctx,
    'FIRST LIGHT',
    0,
    144,
    '600 26px "JetBrains Mono", monospace',
    withAlpha(INK, 0.72),
    smoothstep(0.85, 1.55, local),
    0,
    12
  );

  ctx.restore();

  // Subtle colophon at bottom safe margin
  const metaA = smoothstep(1.2, 2.0, local) * 0.38;
  if (metaA > 0.01) {
    ctx.save();
    ctx.globalAlpha = metaA;
    ctx.fillStyle = INK;
    ctx.font = '500 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('moven.engine  ·  agi-first-light.mvn  ·  100 bpm  ·  voiceless', CX, STAGE_H - 64);
    ctx.restore();
  }

  drawRegistrationReticles(ctx, INK, 0.24 * smoothstep(0.6, 1.4, local), t);
}
