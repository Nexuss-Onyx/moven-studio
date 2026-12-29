/**
 * Moven Optimistic Product Story Renderer — Data-Driven Deterministic Evaluator
 *
 * Renders an ultra-optimistic, Nuzz-caliber product launch film directly from
 * any CompiledMvnFile's live `acts`, `voiceCues`, `palette`, `title`, and `subtitle`:
 * - Act 0 (hook): Warm cream kinetic typing stage + collaborator cursor tag + emerald pill button morph
 * - Act 1 (build/tension): Tactile countdown dial transitioning into dusk-to-night illustrated desk
 *   with focused companion, notification bubbles gently deflected, and sprouting botanical vines
 * - Act 2 (turn): Zoom-out panoramic city skyline with glowing companion windows & synaptic light bridge
 * - Act 3 (proof): Playful duo rhythm bars & day-by-day streak counter ("1 day" -> "31 days together")
 * - Act 4 (climax): Anticipation pulse into radiant sunrise rainbow waveform celebration
 * - Act 5 (resolve): Clean optimistic cream canvas with animated duo brand lockup & tagline
 *
 * Pure function of (bundle, t) — zero mutable state, scrub-safe in any direction.
 */

import {
  Easing,
  clamp,
  clamp01,
  mixHexOkLch,
  spring01,
  withAlpha,
} from '../math';
import type { CompiledMvnFile, MvnSceneAct } from '../mvn/schema';
import {
  STAGE_H,
  STAGE_W,
  createVineSegment,
  drawAgentCore,
  drawCursorTag,
  drawGlossyBubble,
  drawSubtitle,
  drawVineSegment,
  traceRoundedRect,
  traceSquircle,
} from './primitives';

const easeOutCubic = Easing.sleekOut;
const easeInOutCubic = Easing.easeInOutCubic;
const easeOutBack = Easing.snappyPop;
const mixOklch = mixHexOkLch;
const springEvaluate = (t: number, stiffness = 180, damping = 14, _mass = 1) =>
  spring01(Math.max(0, t), { stiffness, damping, mass: _mass });

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function activeSubtitle(bundle: CompiledMvnFile, t: number, act: MvnSceneAct | null): string {
  const cue = bundle.program.voiceCues.find((v) => t >= v.start && t <= v.end + 0.15);
  if (cue) {
    // Keep on-screen kinetic caption concise (first sentence or up to ~56 chars)
    const clean = cue.text.replace(/<[^>]+>/g, '').trim();
    if (clean.length <= 64) return clean;
    const first = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
    return first.length <= 68 ? first : `${first.slice(0, 65).trim()}…`;
  }
  return act?.subtitle ?? '';
}

function extractBrandName(title: string): string {
  const base = title.split(/[—–:\-|]/)[0]?.trim() || 'Moven';
  return base.slice(0, 18);
}

function extractCollaborator(bundle: CompiledMvnFile): string {
  const author = bundle.program.author?.trim();
  if (author && author.length <= 12 && !/moven/i.test(author)) return author;
  return 'Maya';
}

function renderHookAct(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const cream = bundle.program.palette.cream || '#FAF8F4';
  const ink = bundle.program.palette.ink || '#171816';
  const emerald = act.palette.primary || bundle.program.palette.emerald || '#38D962';
  const amber = act.palette.accent || bundle.program.palette.amber || '#F5A623';
  const collab = extractCollaborator(bundle);

  // Clean optimistic cream canvas
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Subtle radial warmth behind headline
  const glow = ctx.createRadialGradient(STAGE_W * 0.5, STAGE_H * 0.5, 40, STAGE_W * 0.5, STAGE_H * 0.5, 760);
  glow.addColorStop(0, withAlpha(emerald, 0.06 * smoothStep(0.35, 0.85, p)));
  glow.addColorStop(1, withAlpha(cream, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  const rawLine = (act.subtitle || bundle.program.subtitle || "i'll start tomorrow").trim();
  const baseLine = rawLine.length > 38 ? rawLine.slice(0, 38).trim() : rawLine;

  // Frame 0 thumbnail rule: pre-rolled text already visible at t=0
  const preRoll = act.preRollSec ?? 0.45;
  const typedProgress = clamp01((localT + preRoll) / Math.max(0.6, dur * 0.42));
  const charCount = Math.max(6, Math.ceil(baseLine.length * easeOutCubic(typedProgress)));
  const shown = baseLine.slice(0, charCount);

  ctx.save();
  ctx.font = '800 92px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const fullW = ctx.measureText(baseLine).width;
  const textX = STAGE_W * 0.5 - fullW * 0.5 - (p > 0.62 ? (p - 0.62) * 120 : 0);
  const textY = STAGE_H * 0.5;

  // Kinetic fade out of headline as Start button blooms
  const textMorph = smoothStep(0.66, 0.82, p);
  ctx.globalAlpha = 1 - textMorph;
  ctx.fillStyle = ink;
  ctx.fillText(shown, textX, textY);

  const caretX = textX + ctx.measureText(shown).width + 14;
  const blink = Math.sin(globalT * 7.2) > -0.15 ? 1 : 0.25;

  // Early dark caret morphs into collaborator cursor tag ("Maya")
  if (p < 0.38) {
    ctx.fillStyle = withAlpha(ink, blink);
    traceRoundedRect(ctx, caretX, textY - 48, 8, 96, 4);
    ctx.fill();
  } else if (p < 0.72) {
    const enter = springEvaluate(Math.max(0, p - 0.38) * 6, 160, 14, 1);
    drawCursorTag(ctx, caretX + (1 - enter) * 32, textY, collab, amber, 98, 1 - textMorph);
  }
  ctx.restore();

  // Emerald companion emblem hops in beside text then expands into tactile "Start" pill button
  const btnReveal = smoothStep(0.56, 0.76, p);
  if (btnReveal > 0.01) {
    const pop = springEvaluate((p - 0.56) * 4.5, 190, 13, 1);
    const expand = smoothStep(0.68, 0.84, p);
    const wipe = smoothStep(0.86, 1.0, p);

    ctx.save();
    ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);

    if (expand < 0.35) {
      drawAgentCore(ctx, {
        x: 190 * (1 - expand * 2.4),
        y: 0,
        size: 108 * clamp(pop, 0.5, 1.2),
        variant: 'emerald',
        mood: 'happy',
        time: globalT,
        armPose: 'wave',
      });
    } else {
      const btnW = 240 + easeOutBack(clamp01((expand - 0.35) / 0.65)) * 120;
      const btnH = 112;
      const scaleWipe = 1 + wipe * 20;
      ctx.scale(scaleWipe, scaleWipe);
      ctx.fillStyle = emerald;
      ctx.shadowColor = withAlpha(emerald, 0.32 * (1 - wipe));
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      traceRoundedRect(ctx, -btnW * 0.5, -btnH * 0.5, btnW, btnH, btnH * 0.5);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (wipe < 0.35) {
        ctx.globalAlpha = 1 - wipe * 2.8;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Start', -18, 2);
        // Play triangle
        ctx.beginPath();
        ctx.moveTo(64, -18);
        ctx.lineTo(94, 0);
        ctx.lineTo(64, 18);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function renderFocusDeskAct(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const emerald = act.palette.primary || '#38D962';
  const amber = act.palette.accent || '#F5A623';

  // Phase A (0..0.28): Crisp emerald dial tick counter
  if (p < 0.28) {
    const dp = p / 0.28;
    ctx.fillStyle = emerald;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    const mins = Math.max(5, Math.round(5 + easeOutCubic(dp) * 45));
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 220px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${mins}`, STAGE_W * 0.5 - 30, STAGE_H * 0.42);
    ctx.font = '600 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('min', STAGE_W * 0.5 + 165, STAGE_H * 0.48);

    // Sliding ruler ticks
    const tickCount = 34;
    const shift = dp * 380;
    for (let i = 0; i < tickCount; i++) {
      const tx = 140 + i * 54 - (shift % 54);
      const isMajor = i % 5 === 0;
      const distFromCenter = Math.abs(tx - STAGE_W * 0.5) / (STAGE_W * 0.5);
      ctx.globalAlpha = clamp01(1 - distFromCenter * 0.85);
      ctx.fillStyle = '#FFFFFF';
      const th = isMajor ? 88 : 42;
      traceRoundedRect(ctx, tx - 3, STAGE_H * 0.68 - th * 0.5, 6, th, 3);
      ctx.fill();
    }
    ctx.restore();

    // Soft iris into dusk studio room at end of phase A
    if (dp > 0.78) {
      const iris = (dp - 0.78) / 0.22;
      ctx.save();
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, STAGE_H * 0.5, easeInOutCubic(iris) * 1250, 0, Math.PI * 2);
      ctx.clip();
      drawCozyStudioDesk(ctx, 0.08, globalT, emerald, amber, bundle.program.title);
      ctx.restore();
    }
    return;
  }

  // Phase B (0.28..1.0): Dusk-to-night illustrated studio desk -> vines bloom -> night calm
  const rp = (p - 0.28) / 0.72;
  drawCozyStudioDesk(ctx, rp, globalT, emerald, amber, bundle.program.title);
}

function drawCozyStudioDesk(
  ctx: CanvasRenderingContext2D,
  rp: number,
  globalT: number,
  emerald: string,
  amber: string,
  _title: string
) {
  // Warm sunset amber wall shifts gracefully into deep cozy evening violet
  const nightMix = smoothStep(0.35, 0.88, rp);
  const wallTop = mixOklch('#F7CE96', '#2D264B', nightMix);
  const wallBottom = mixOklch('#D99B62', '#1C1633', nightMix);
  const wallGrad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  wallGrad.addColorStop(0, wallTop);
  wallGrad.addColorStop(1, wallBottom);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Arch window revealing sunset -> moonlit skyline
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(150, 560);
  ctx.lineTo(150, 290);
  ctx.arc(340, 290, 190, Math.PI, 0, false);
  ctx.lineTo(530, 560);
  ctx.closePath();
  ctx.save();
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, 100, 0, 560);
  skyGrad.addColorStop(0, mixOklch('#FF9E7D', '#141B3E', nightMix));
  skyGrad.addColorStop(1, mixOklch('#FFE2A8', '#3A306A', nightMix));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(140, 90, 400, 480);

  // Sun sets / crescent moon rises
  ctx.fillStyle = '#FFF4C9';
  ctx.beginPath();
  ctx.arc(340, 260 + nightMix * 260, 44, 0, Math.PI * 2);
  ctx.fill();

  if (nightMix > 0.3) {
    ctx.globalAlpha = smoothStep(0.3, 0.8, nightMix);
    ctx.fillStyle = '#FFF8D6';
    ctx.beginPath();
    ctx.arc(390, 210, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B214A';
    ctx.beginPath();
    ctx.arc(404, 200, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Distant silhouettes inside window
  ctx.fillStyle = mixOklch('#6A4A5C', '#12122B', nightMix);
  const bHeights = [140, 210, 165, 240, 180, 130];
  bHeights.forEach((h, i) => {
    ctx.fillRect(150 + i * 66, 560 - h, 58, h);
  });
  ctx.restore();
  ctx.lineWidth = 14;
  ctx.strokeStyle = mixOklch('#9C5A3D', '#3D305E', nightMix);
  ctx.stroke();
  ctx.restore();

  // Wall countdown clock
  const clockX = 1480;
  const clockY = 270;
  const clockR = 136;
  ctx.save();
  ctx.fillStyle = mixOklch('#5C2A3B', '#251D44', nightMix);
  ctx.beginPath();
  ctx.arc(clockX, clockY, clockR + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(emerald, 0.72);
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(clockX, clockY, clockR - 4, -Math.PI * 0.5, -Math.PI * 0.5 + (1 - rp * 0.82) * Math.PI * 2);
  ctx.stroke();
  const remMin = Math.max(1, Math.round(48 - rp * 40));
  const remSec = String(Math.floor(((1 - rp) * 59) % 60)).padStart(2, '0');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 54px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${remMin}:${remSec}`, clockX, clockY);
  ctx.restore();

  // Hanging desk lamp + warm volumetric cone
  const coneGrad = ctx.createLinearGradient(STAGE_W * 0.5, 240, STAGE_W * 0.5, 860);
  coneGrad.addColorStop(0, withAlpha('#FFE68A', 0.48));
  coneGrad.addColorStop(1, withAlpha('#FFE68A', 0.02));
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(STAGE_W * 0.5 - 70, 260);
  ctx.lineTo(STAGE_W * 0.5 + 70, 260);
  ctx.lineTo(STAGE_W * 0.5 + 490, 900);
  ctx.lineTo(STAGE_W * 0.5 - 490, 900);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2A2338';
  ctx.fillRect(STAGE_W * 0.5 - 3, 0, 6, 200);
  ctx.beginPath();
  ctx.moveTo(STAGE_W * 0.5 - 76, 260);
  ctx.quadraticCurveTo(STAGE_W * 0.5, 165, STAGE_W * 0.5 + 76, 260);
  ctx.closePath();
  ctx.fill();

  // Wooden desk surface
  ctx.fillStyle = mixOklch('#B25B3B', '#3E2739', nightMix);
  ctx.fillRect(0, 760, STAGE_W, 320);
  ctx.fillStyle = mixOklch('#8E442A', '#2B1A2B', nightMix);
  ctx.fillRect(0, 760, STAGE_W, 20);

  // Potted sprout that grows into lush botanical vines
  const potX = 505;
  const potY = 730;
  ctx.fillStyle = '#D96B4B';
  ctx.beginPath();
  ctx.moveTo(potX - 58, potY - 70);
  ctx.lineTo(potX + 58, potY - 70);
  ctx.lineTo(potX + 42, potY + 34);
  ctx.lineTo(potX - 42, potY + 34);
  ctx.closePath();
  ctx.fill();

  const vineGrowth = smoothStep(0.32, 0.98, rp);
  if (vineGrowth > 0.02) {
    const vineLeft = createVineSegment(
      { p0: { x: potX, y: potY - 70 }, p1: { x: potX - 110, y: 470 }, p2: { x: 380, y: 180 }, p3: { x: 1080, y: 150 } },
      12,
      [
        { u: 0.28, side: -1, scale: 1.0 },
        { u: 0.56, side: 1, scale: 1.15, hasBlossom: true },
        { u: 0.84, side: -1, scale: 0.95, hasBlossom: true },
      ]
    );
    const vineRight = createVineSegment(
      { p0: { x: potX + 20, y: potY - 70 }, p1: { x: potX + 220, y: 390 }, p2: { x: 1260, y: 160 }, p3: { x: 1780, y: 310 } },
      10,
      [
        { u: 0.32, side: 1, scale: 0.95 },
        { u: 0.65, side: -1, scale: 1.1, hasBlossom: true },
        { u: 0.9, side: 1, scale: 0.9, hasBlossom: true },
      ]
    );
    drawVineSegment(ctx, vineLeft, vineGrowth, '#34D86A', '#9BFF7C', globalT);
    drawVineSegment(ctx, vineRight, clamp01((vineGrowth - 0.1) * 1.15), '#2CC962', '#FFE066', globalT + 0.8);
  }

  // Notebook & Companion working with expressive mood shifts
  ctx.fillStyle = '#FFF9EC';
  traceRoundedRect(ctx, STAGE_W * 0.5 - 155, 728, 310, 44, 10);
  ctx.fill();

  const distractionWindow = rp > 0.12 && rp < 0.42;
  const mood = distractionWindow ? 'wow' : rp > 0.65 ? 'happy' : 'focus';
  const armPose = distractionWindow ? 'deflect' : rp > 0.72 ? 'celebrate' : rp > 0.55 ? 'coffee' : 'write';

  drawAgentCore(ctx, {
    x: STAGE_W * 0.5,
    y: 660,
    size: 205,
    variant: 'emerald',
    mood,
    armPose,
    time: globalT,
    glow: 0.25 + vineGrowth * 0.35,
  });

  // Notification phone on right + glossy bubbles deflected upward!
  ctx.fillStyle = '#382B4E';
  traceRoundedRect(ctx, 1185, 595, 112, 168, 22);
  ctx.fill();
  ctx.fillStyle = distractionWindow ? '#FF4DA6' : '#584B6E';
  traceRoundedRect(ctx, 1197, 610, 88, 134, 14);
  ctx.fill();

  if (rp > 0.08 && rp < 0.52) {
    const bp = (rp - 0.08) / 0.44;
    const bounce = bp > 0.58 ? Math.pow((bp - 0.58) / 0.42, 2) * 520 : 0;
    const floatY = easeOutCubic(Math.min(1, bp / 0.58));
    drawGlossyBubble(ctx, 1140 - floatY * 140, 560 - floatY * 220 - bounce, 52, '#FF4D94', '#FF99C8', 'heart', Math.sin(globalT * 2) * 0.15, 1 - bp * 0.35);
    drawGlossyBubble(ctx, 1280 - floatY * 40, 520 - floatY * 170 - bounce * 1.2, 46, '#7C5CFF', '#C4B5FD', 'play', Math.cos(globalT * 2.2) * 0.15, 1 - bp * 0.35);
    drawGlossyBubble(ctx, 980 - floatY * 100, 510 - floatY * 185 - bounce * 0.9, 44, '#26D0FE', '#A5F3FC', 'chat', Math.sin(globalT * 1.8) * 0.12, 1 - bp * 0.35);
  }

  // Warm floating firefly sparkles during bloom
  if (nightMix > 0.2) {
    for (let i = 0; i < 16; i++) {
      const fx = 220 + ((i * 197) % 1500) + Math.sin(globalT * 1.6 + i) * 18;
      const fy = 180 + ((i * 113) % 520) + Math.cos(globalT * 1.3 + i * 2) * 16;
      const fr = 4 + (i % 3) * 3;
      const alpha = smoothStep(0.25, 0.75, nightMix) * (0.45 + 0.5 * Math.sin(globalT * 4 + i * 1.7));
      ctx.fillStyle = withAlpha(i % 2 === 0 ? '#FFE875' : '#9BFFB2', alpha);
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function renderSkylineAct(
  ctx: CanvasRenderingContext2D,
  _bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const emerald = act.palette.primary || '#38D962';
  const amber = act.palette.accent || '#F5A623';

  // Deep calm indigo night sky
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sky.addColorStop(0, '#10163B');
  sky.addColorStop(1, '#262C63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Full moon
  ctx.fillStyle = '#FFF7CE';
  ctx.beginPath();
  ctx.arc(1540, 170, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha('#FFF7CE', 0.16);
  ctx.beginPath();
  ctx.arc(1540, 170, 118, 0, Math.PI * 2);
  ctx.fill();

  // Gentle camera zoom centered cleanly on both lit neighbor windows
  const zoom = 1 + smoothStep(0.3, 0.9, p) * 0.14;
  ctx.save();
  ctx.translate(STAGE_W * 0.5, STAGE_H * 0.44);
  ctx.scale(zoom, zoom);
  ctx.translate(-STAGE_W * 0.5, -STAGE_H * 0.44);

  // Layered buildings with warm little pill-eye windows lighting up
  const towers = [
    { x: 60, y: 400, w: 220, h: 680, c: '#1E2452' },
    { x: 250, y: 310, w: 260, h: 770, c: '#232A5F' },
    { x: 470, y: 380, w: 460, h: 700, c: '#2A306C' },
    { x: 960, y: 360, w: 460, h: 720, c: '#252B62' },
    { x: 1390, y: 300, w: 280, h: 780, c: '#1F2557' },
    { x: 1640, y: 430, w: 240, h: 650, c: '#181E47' },
  ];
  towers.forEach((b) => {
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    // Warm tiny lit companion windows
    const cols = Math.floor((b.w - 40) / 52);
    const rows = Math.floor((b.h - 140) / 64);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = (r * 37 + c * 17 + b.x) % 10;
        if (hash < 4) continue;
        const lit = hash % 2 === 0 ? emerald : '#FFD26A';
        ctx.fillStyle = withAlpha(lit, 0.28 + 0.55 * clamp01(p * 1.4 - (hash % 3) * 0.2));
        traceRoundedRect(ctx, b.x + 28 + c * 52, b.y + 44 + r * 64, 28, 36, 8);
        ctx.fill();
      }
    }
  });

  // Hero Window 1 (Emerald companion)
  ctx.fillStyle = '#171C3A';
  traceRoundedRect(ctx, 540, 440, 320, 220, 18);
  ctx.fill();
  ctx.fillStyle = '#1E3C37';
  traceRoundedRect(ctx, 554, 454, 292, 192, 12);
  ctx.fill();
  drawAgentCore(ctx, {
    x: 700,
    y: 565,
    size: 112,
    variant: 'emerald',
    mood: 'happy',
    armPose: 'wave',
    time: globalT,
    glow: 0.5,
  });

  // Hero Window 2 (Amber companion across the street)
  ctx.fillStyle = '#171C3A';
  traceRoundedRect(ctx, 1020, 440, 320, 220, 18);
  ctx.fill();
  ctx.fillStyle = '#4B2F21';
  traceRoundedRect(ctx, 1034, 454, 292, 192, 12);
  ctx.fill();
  drawAgentCore(ctx, {
    x: 1180,
    y: 565,
    size: 112,
    variant: 'amber',
    mood: 'happy',
    armPose: 'wave',
    time: globalT + 0.8,
    glow: 0.5,
  });

  // Glowing golden-emerald vine bridge arcing between the two windows
  const bridgeP = smoothStep(0.35, 0.88, p);
  if (bridgeP > 0.02) {
    const bridge = createVineSegment(
      { p0: { x: 860, y: 610 }, p1: { x: 915, y: 665 }, p2: { x: 965, y: 665 }, p3: { x: 1020, y: 610 } },
      9,
      [
        { u: 0.35, side: -1, scale: 0.8, hasBlossom: true },
        { u: 0.68, side: 1, scale: 0.8, hasBlossom: true },
      ]
    );
    drawVineSegment(ctx, bridge, bridgeP, emerald, amber, globalT);
  }
  ctx.restore();
}

function renderStreakProofAct(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const cream = bundle.program.palette.cream || '#FAF8F4';
  const ink = bundle.program.palette.ink || '#171816';
  const emerald = act.palette.primary || '#38D962';
  const amber = act.palette.accent || '#F5A623';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  bgGrad.addColorStop(0, cream);
  bgGrad.addColorStop(1, '#FCEFD8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Rhythmic expanding dual-color harmony bars (1 -> 3 -> 8 -> 30 days together)
  const day = Math.max(1, Math.min(30, Math.round(1 + easeOutCubic(clamp01(p * 1.15)) * 29)));
  const barCount = Math.min(36, 2 + Math.floor(easeOutCubic(clamp01(p * 1.18)) * 34));
  const spacing = barCount > 12 ? Math.min(48, 1280 / barCount) : 72;
  const startX = STAGE_W * 0.5 - ((barCount - 1) * spacing) * 0.5;

  for (let i = 0; i < barCount; i++) {
    const x = startX + i * spacing;
    const wave = 0.5 + 0.5 * Math.sin(globalT * 5.2 + i * 0.55);
    const h = 90 + wave * 175 * (1 - Math.abs(i - barCount * 0.5) / (barCount * 0.65));
    const w = barCount > 18 ? 18 : 34;
    ctx.fillStyle = i % 2 === 0 ? emerald : amber;
    traceRoundedRect(ctx, x - w * 0.5, STAGE_H * 0.46 - h * 0.5, w, h, w * 0.5);
    ctx.fill();
  }

  // Duo characters dancing smoothly above early frame
  if (p < 0.25) {
    const fade = 1 - smoothStep(0.18, 0.25, p);
    ctx.save();
    ctx.globalAlpha = fade;
    drawAgentCore(ctx, { x: STAGE_W * 0.5 - 120, y: 270, size: 120, variant: 'emerald', mood: 'happy', time: globalT });
    drawAgentCore(ctx, { x: STAGE_W * 0.5 + 120, y: 270, size: 120, variant: 'amber', mood: 'happy', time: globalT + 1.2 });
    ctx.restore();
  }

  // Crisp milestone counter
  ctx.fillStyle = ink;
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${day} ${day === 1 ? 'day' : 'days'} together`, STAGE_W * 0.5, STAGE_H * 0.72);
}

function renderClimaxSunriseAct(
  ctx: CanvasRenderingContext2D,
  _bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const emerald = act.palette.primary || '#38D962';
  const amber = act.palette.accent || '#F5A623';

  // First 35%: dramatic obsidian pause ("11:59 PM") -> then explosive optimistic sunrise!
  if (p < 0.34) {
    const tp = p / 0.34;
    ctx.fillStyle = '#090D0B';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = withAlpha(emerald, 0.28 + Math.sin(globalT * 6) * 0.08);
    ctx.beginPath();
    ctx.arc(STAGE_W * 0.5, STAGE_H * 0.46, 260, 0, Math.PI * 2);
    ctx.fill();

    // Glowing green pause bar + ticking clock
    ctx.fillStyle = '#A7FFC0';
    traceRoundedRect(ctx, STAGE_W * 0.5 - 240, STAGE_H * 0.34, 24, 150, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 132px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tp < 0.55 ? '11:58' : '11:59', STAGE_W * 0.5 - 170, STAGE_H * 0.46);
    ctx.font = '600 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = withAlpha('#FFFFFF', 0.65);
    ctx.fillText('PM', STAGE_W * 0.5 + 260, STAGE_H * 0.5);
    return;
  }

  // Radiant violet-to-magenta-to-gold sunrise bloom!
  const sp = (p - 0.34) / 0.66;
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, mixOklch('#5C2AE8', '#7938F2', sp));
  grad.addColorStop(0.55, '#F25FB2');
  grad.addColorStop(1, '#FFD166');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Rising golden sun disc
  const sunY = STAGE_H * 0.94 - easeOutCubic(sp) * 140;
  ctx.fillStyle = '#FFF4BF';
  ctx.beginPath();
  ctx.arc(STAGE_W * 0.5, sunY, 390, 0, Math.PI * 2);
  ctx.fill();

  // Animated bright white sunrise waveform
  const count = 48;
  const spacing = 29;
  const sx = STAGE_W * 0.5 - ((count - 1) * spacing) * 0.5;
  for (let i = 0; i < count; i++) {
    const wave = 0.25 + 0.75 * Math.abs(Math.sin(globalT * 6.5 + i * 0.38));
    const envelope = Math.sin((i / (count - 1)) * Math.PI);
    const bh = 22 + wave * 180 * envelope * easeOutBack(clamp01(sp * 1.4));
    ctx.fillStyle = '#FFFFFF';
    traceRoundedRect(ctx, sx + i * spacing - 6, STAGE_H * 0.48 - bh * 0.5, 12, bh, 6);
    ctx.fill();
  }

  // Companions leaping joyfully across the waveform
  drawAgentCore(ctx, {
    x: STAGE_W * 0.38 + sp * 420,
    y: STAGE_H * 0.34 - Math.abs(Math.sin(globalT * 5.2)) * 120,
    size: 132,
    variant: 'emerald',
    mood: 'happy',
    armPose: 'celebrate',
    rot: Math.sin(globalT * 4) * 0.14,
    time: globalT,
  });
  drawAgentCore(ctx, {
    x: STAGE_W * 0.62 - sp * 140,
    y: STAGE_H * 0.26 - Math.abs(Math.cos(globalT * 4.8)) * 90,
    size: 120,
    variant: 'amber',
    mood: 'happy',
    armPose: 'celebrate',
    rot: Math.cos(globalT * 4.5) * 0.16,
    time: globalT + 0.9,
  });

  ctx.fillStyle = '#241B35';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('31 days together', STAGE_W * 0.5, STAGE_H * 0.7);
}

function renderResolveBrandAct(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct,
  localT: number,
  dur: number,
  globalT: number
) {
  const p = clamp01(localT / Math.max(0.01, dur));
  const cream = bundle.program.palette.cream || '#FAF8F4';
  const ink = bundle.program.palette.ink || '#171816';
  const emerald = act.palette.primary || bundle.program.palette.emerald || '#38D962';
  const brand = extractBrandName(bundle.program.title).toLowerCase();
  const tagline = (bundle.program.subtitle || act.subtitle || 'Focus better, together.').trim();

  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Subtle iris-in opening feel
  const enter = springEvaluate(p * 5.2, 180, 14, 1);

  // Centered brand lockup with emerald squircle icon + brand wordmark + playful amber mascot
  ctx.save();
  ctx.translate(STAGE_W * 0.5, STAGE_H * 0.45);
  const scale = clamp(0.84 + enter * 0.16, 0.84, 1.08);
  ctx.scale(scale, scale);

  // Wordmark measurement
  ctx.font = '800 132px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(brand).width;
  const totalW = 148 + tw;

  // Emerald squircle mark
  ctx.fillStyle = emerald;
  traceSquircle(ctx, -totalW * 0.5 + 58, 4, 58, 56, 3.8);
  ctx.fill();
  // Pill eyes
  ctx.fillStyle = '#FFFFFF';
  traceRoundedRect(ctx, -totalW * 0.5 + 38, -22, 16, 48, 8);
  ctx.fill();
  traceRoundedRect(ctx, -totalW * 0.5 + 62, -22, 16, 48, 8);
  ctx.fill();

  // Brand text
  ctx.fillStyle = emerald;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, -totalW * 0.5 + 148, 8);

  // Amber companion peeking happily above last letter
  const peekY = -74 + Math.sin(globalT * 3.2) * 8;
  drawAgentCore(ctx, {
    x: totalW * 0.5 - 32,
    y: peekY,
    size: 88,
    variant: 'amber',
    mood: 'happy',
    armPose: 'wave',
    time: globalT,
  });
  ctx.restore();

  // Crisp tagline
  ctx.fillStyle = withAlpha(ink, smoothStep(0.12, 0.35, p));
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagline.length > 54 ? `${tagline.slice(0, 52)}…` : tagline, STAGE_W * 0.5, STAGE_H * 0.62);

  // Quiet clean domain/slug footer
  ctx.fillStyle = withAlpha(emerald, smoothStep(0.24, 0.5, p));
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.fillText(`${brand.replace(/[^a-z0-9]/g, '')}.studio`, STAGE_W * 0.5, STAGE_H * 0.69);
}

export function renderOptimisticStoryFrame(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  t: number
): void {
  const acts = bundle.program.acts;
  if (!acts.length) {
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    return;
  }

  const clampedT = clamp(t, 0, bundle.program.duration);
  let actIndex = acts.findIndex((a) => clampedT >= a.start && clampedT <= a.end);
  if (actIndex === -1) actIndex = acts.length - 1;
  const act = acts[actIndex];
  const localT = Math.max(0, clampedT - act.start);
  const dur = Math.max(0.01, act.end - act.start);

  switch (act.role) {
    case 'hook':
      renderHookAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    case 'build':
    case 'tension':
      renderFocusDeskAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    case 'turn':
      renderSkylineAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    case 'proof':
      renderStreakProofAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    case 'climax':
      renderClimaxSunriseAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    case 'resolve':
      renderResolveBrandAct(ctx, bundle, act, localT, dur, clampedT);
      break;
    default:
      renderHookAct(ctx, bundle, act, localT, dur, clampedT);
      break;
  }

  // Sync kinetic caption on middle story acts (never clutter hook or final resolve lockup)
  if (act.role !== 'hook' && act.role !== 'resolve') {
    const caption = activeSubtitle(bundle, clampedT, act);
    if (caption) {
      const darkScene = act.role === 'build' || act.role === 'tension' || act.role === 'turn';
      drawSubtitle(
        ctx,
        caption,
        smoothStep(0.05, 0.22, localT) * smoothStep(0, 0.2, dur - localT),
        darkScene ? '#FFFFFF' : '#171816',
        STAGE_H - 78,
        darkScene
      );
    }
  }

  // Subtle emerald transition wipe across act boundaries if transitionIn === 'emerald_wipe'
  if (act.transitionIn === 'emerald_wipe' && localT < 0.36) {
    const wp = 1 - easeOutCubic(localT / 0.36);
    ctx.fillStyle = act.palette.primary || '#38D962';
    ctx.fillRect(0, 0, STAGE_W * wp, STAGE_H);
  }
}
