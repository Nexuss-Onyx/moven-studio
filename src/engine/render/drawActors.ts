/**
 * MV2 Render Engine — All Actor Family Renderers (Vector, Squircle, Kinetic Text,
 * Cursor, Counter, Waveform/Dial, Articulated Rig, Particles, Ribbon, Callout, Media)
 */

import { evaluateCounter } from '../mv/actors/counter';
import { evaluateCursor } from '../mv/actors/cursor';
import { evaluateKineticText } from '../mv/actors/kineticText';
import { evaluateRig } from '../mv/actors/rig';
import { evaluateWaveform } from '../mv/actors/waveform';
import { sampleBakedEmitter } from '../mv/physics/particles';
import { evaluateRibbonGeometry } from '../mv/physics/ribbon';
import { evalColorTrack, mixHexOkLab, withAlpha } from '../mv/primitives/colorOklab';
import { evalMorphSequence } from '../mv/vector/morph';
import { drawSvgPathOnCanvas, heartPath, roundedStarPath } from '../mv/vector/paths';
import { traceSquirclePath2D } from '../mv/vector/squircle';
import { sampleTrimmedPath } from '../mv/vector/trim';
import type {
  BakedEmitter,
  CalloutActorPayload,
  CaptionActorPayload,
  CounterActorPayload,
  CursorActorPayload,
  EvaluatedActorState,
  KineticTextPayload,
  MediaActorPayload,
  MvV2ColorSpace,
  RibbonActorPayload,
  RigActorPayload,
  SquircleActorPayload,
  VectorActorPayload,
  WaveformActorPayload,
} from '../mv/v2/schema';

export function drawVectorActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as VectorActorPayload;
  const d = evalMorphSequence(payload.morphStates, payload.path, timeSec, state.w, state.h);
  const fill = payload.fill ? evalColorTrack(payload.fillTracks, timeSec, payload.fill, colorSpace) : undefined;

  ctx.save();
  if (payload.shadowColor && (payload.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = payload.shadowColor;
    ctx.shadowBlur = payload.shadowBlur ?? 18;
    ctx.shadowOffsetX = payload.shadowOffsetX ?? 0;
    ctx.shadowOffsetY = payload.shadowOffsetY ?? 10;
  } else if (payload.glowColor && (payload.glowBlur ?? 0) > 0) {
    ctx.shadowColor = payload.glowColor;
    ctx.shadowBlur = payload.glowBlur ?? 24;
  }

  const isTrimmed = state.trimStart > 0.002 || state.trimEnd < 0.998 || Math.abs(state.trimOffset) > 0.002;
  if (isTrimmed && payload.stroke) {
    const seg = sampleTrimmedPath(d, state.trimStart, state.trimEnd, state.trimOffset, 64);
    if (seg.points.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(seg.points[0].x, seg.points[0].y);
      for (let i = 1; i < seg.points.length; i++) ctx.lineTo(seg.points[i].x, seg.points[i].y);
      ctx.strokeStyle = payload.stroke;
      ctx.lineWidth = payload.strokeWidth ?? 5;
      ctx.lineCap = payload.lineCap ?? 'round';
      ctx.lineJoin = payload.lineJoin ?? 'round';
      ctx.stroke();
    }
  } else {
    drawSvgPathOnCanvas(ctx, d, {
      fill,
      stroke: payload.stroke,
      strokeWidth: payload.strokeWidth,
      lineCap: payload.lineCap,
      lineJoin: payload.lineJoin,
    });
  }
  ctx.restore();
}

export function drawSquircleActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as SquircleActorPayload;
  const fillA = evalColorTrack(payload.fillTracks, timeSec, payload.fill ?? '#63D2FF', colorSpace);
  const fillB = payload.gradientTo
    ? evalColorTrack(payload.gradientToTracks, timeSec, payload.gradientTo, colorSpace)
    : undefined;

  ctx.save();
  if (payload.shadowColor && (payload.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = payload.shadowColor;
    ctx.shadowBlur = payload.shadowBlur ?? 28;
    ctx.shadowOffsetY = payload.shadowOffsetY ?? 14;
  } else if (payload.glowColor && (payload.glowBlur ?? 0) > 0) {
    ctx.shadowColor = payload.glowColor;
    ctx.shadowBlur = (payload.glowBlur ?? 26) * (1 + state.glow * 0.6);
  }

  traceSquirclePath2D(ctx, 0, 0, state.w, state.h, payload.exponent ?? 4, 56);
  if (fillB) {
    const ang = ((payload.gradientAngleDeg ?? 135) * Math.PI) / 180;
    const dx = Math.cos(ang) * state.w * 0.5;
    const dy = Math.sin(ang) * state.h * 0.5;
    const g = ctx.createLinearGradient(-dx, -dy, dx, dy);
    g.addColorStop(0, fillA);
    g.addColorStop(1, fillB);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = fillA;
  }
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  if (payload.stroke && (payload.strokeWidth ?? 0) > 0) {
    ctx.strokeStyle = payload.stroke;
    ctx.lineWidth = payload.strokeWidth ?? 2;
    ctx.stroke();
  }

  if (payload.icon === 'play') {
    ctx.fillStyle = payload.labelColor ?? '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(14, 0);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
  } else if (payload.icon === 'dot_pair') {
    ctx.fillStyle = payload.labelColor ?? '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-state.w * 0.14, 0, Math.min(state.w, state.h) * 0.08, 0, Math.PI * 2);
    ctx.arc(state.w * 0.14, 0, Math.min(state.w, state.h) * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  if (payload.label) {
    ctx.fillStyle = payload.labelColor ?? '#FFFFFF';
    ctx.font = `600 ${payload.labelSize ?? Math.max(18, state.h * 0.36)}px ${payload.labelFont ?? 'Inter, system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(payload.label, 0, 1);
  }
  ctx.restore();
}

export function drawKineticTextActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as KineticTextPayload;
  const ev = evaluateKineticText(payload, timeSec);
  const color = evalColorTrack(payload.colorTracks, timeSec, payload.color, colorSpace);
  const fontSize = payload.fontSize;
  const weight = payload.fontWeight ?? 700;
  const align = payload.align ?? 'center';

  ctx.save();
  if (payload.backgroundColor) {
    traceSquirclePath2D(
      ctx,
      0,
      0,
      state.w + (payload.paddingX ?? 32),
      state.h + (payload.paddingY ?? 20),
      4,
      40
    );
    ctx.fillStyle = payload.backgroundColor;
    ctx.fill();
  }

  ctx.font = `${weight} ${fontSize}px ${payload.fontFamily}, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;

  if (payload.revealMode === 'typewriter' || payload.revealMode === 'instant' || payload.revealMode === 'tracking_contract' || payload.revealMode === 'blur_sharpen') {
    const unit = ev.units[0];
    ctx.textAlign = align;
    const xBase = align === 'left' ? -state.w * 0.48 : align === 'right' ? state.w * 0.48 : 0;
    const yBase = unit?.yOffset ?? 0;
    ctx.globalAlpha *= unit?.opacity ?? 1;

    if ((unit?.blurPx ?? 0) > 0.4 && 'filter' in ctx) {
      (ctx as CanvasRenderingContext2D & { filter: string }).filter = `blur(${unit.blurPx.toFixed(1)}px)`;
    }

    ctx.fillText(ev.displayText, xBase, yBase);

    if ('filter' in ctx) {
      (ctx as CanvasRenderingContext2D & { filter: string }).filter = 'none';
    }

    if (ev.caretVisible) {
      const m = ctx.measureText(ev.displayText);
      const caretX =
        align === 'left'
          ? xBase + m.width + 6
          : align === 'right'
            ? xBase + 6
            : m.width * 0.5 + 8;
      traceSquirclePath2D(ctx, caretX, yBase, 7, fontSize * 1.05, 3, 20);
      ctx.fillStyle = payload.caretColor ?? color;
      ctx.fill();
    }
  } else {
    // Multi-unit word/char kinetic choreography with clip mask slides
    const isChar = payload.revealMode === 'char_stagger_spring';
    const gap = isChar ? 1.5 : fontSize * 0.28;
    const widths = ev.units.map((u) => ctx.measureText(u.text).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, ev.units.length - 1);
    let cursorX = align === 'left' ? -state.w * 0.48 : align === 'right' ? state.w * 0.48 - totalW : -totalW * 0.5;
    ctx.textAlign = 'left';

    ev.units.forEach((u, i) => {
      const uw = widths[i];
      ctx.save();
      if (u.clipProgress < 0.995 && payload.revealMode === 'word_mask_slide') {
        ctx.beginPath();
        ctx.rect(cursorX - 6, -fontSize * 0.85, uw + 12, fontSize * 1.7);
        ctx.clip();
      }
      ctx.translate(cursorX + uw * 0.5 + u.xOffset, u.yOffset);
      ctx.scale(u.scale, u.scale);
      ctx.globalAlpha *= u.opacity;
      ctx.fillText(u.text, -uw * 0.5, 0);
      ctx.restore();
      cursorX += uw + gap;
    });
  }
  ctx.restore();
}

export function drawCursorActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number
): void {
  const payload = state.actor.payload as CursorActorPayload;
  const ev = evaluateCursor(payload, timeSec);

  ctx.save();
  // Click ripples behind pointer/caret
  for (const rip of ev.ripples) {
    ctx.strokeStyle = withAlpha(rip.color, rip.opacity);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, rip.radiusPx, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.scale(ev.pressScale, ev.pressScale);
  if (payload.style === 'caret') {
    ctx.globalAlpha *= ev.caretAlpha;
    traceSquirclePath2D(ctx, 0, 0, 8, payload.heightPx ?? state.h, 3, 20);
    ctx.fillStyle = payload.color;
    ctx.fill();
  } else {
    // Sleek collaborator arrow cursor
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(9, 25);
    ctx.lineTo(22, 24);
    ctx.closePath();
    ctx.fillStyle = payload.color;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (payload.tag) {
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    const tw = ctx.measureText(payload.tag).width;
    const tx = 20 + tw * 0.5 + 14;
    const ty = payload.style === 'caret' ? -(payload.heightPx ?? state.h) * 0.58 : 38;
    traceSquirclePath2D(ctx, tx, ty, tw + 26, 32, 3.2, 24);
    ctx.fillStyle = payload.tagBg ?? payload.color;
    ctx.fill();
    ctx.fillStyle = payload.tagColor ?? '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(payload.tag, tx, ty + 1);
  }
  ctx.restore();
}

export function drawCounterActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as CounterActorPayload;
  const ev = evaluateCounter(payload, timeSec, state.value);
  const col = evalColorTrack(payload.colorTracks, timeSec, payload.color, colorSpace);

  ctx.save();
  ctx.font = `${payload.fontWeight ?? 700} ${payload.fontSize}px ${payload.fontFamily}, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  if (state.glow > 0.05) {
    ctx.shadowColor = payload.accentColor ?? col;
    ctx.shadowBlur = 22 * state.glow;
  }
  ctx.fillText(ev.formatted, 0, 0);
  ctx.restore();
}

export function drawWaveformActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  audioSample: { rms: number; low: number; mid: number; high: number }
): void {
  const payload = state.actor.payload as WaveformActorPayload;
  const ev = evaluateWaveform(payload, timeSec, audioSample, state.w);
  const cols = payload.colors.length > 0 ? payload.colors : ['#FF6B4A', '#63D2FF'];

  ctx.save();
  if (payload.mode === 'ruler_ticks' || payload.mode === 'radial_dial') {
    ctx.lineCap = 'round';
    ev.ticks.forEach((tk, i) => {
      if (i >= ev.visibleCount && ev.dialMorph < 0.05) return;
      ctx.strokeStyle = tk.isMajor ? cols[0] : withAlpha(cols[cols.length - 1], 0.72);
      ctx.lineWidth = tk.isMajor ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(tk.x1, tk.y1);
      ctx.lineTo(tk.x2, tk.y2);
      ctx.stroke();
    });
  } else {
    const bw = payload.barWidth ?? Math.max(8, (state.w - (ev.visibleCount - 1) * (payload.gap ?? 12)) / ev.visibleCount);
    const gap = payload.gap ?? 12;
    const totalW = ev.visibleCount * bw + Math.max(0, ev.visibleCount - 1) * gap;
    const startX = -totalW * 0.5 + bw * 0.5;

    for (let i = 0; i < ev.visibleCount; i++) {
      const h = ev.bars[i] ?? 24;
      const bx = startX + i * (bw + gap);
      const col = cols[i % cols.length];
      ctx.fillStyle = col;
      if (payload.mode === 'dots') {
        ctx.beginPath();
        ctx.arc(bx, 0, Math.max(5, h * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else {
        traceSquirclePath2D(ctx, bx, 0, bw, h, 3.2, 20);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function drawRigActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as RigActorPayload;
  const ev = evaluateRig(payload, timeSec, state.w, state.h);
  const bodyCol = evalColorTrack(payload.bodyColorTracks, timeSec, payload.bodyColor, colorSpace);
  const eyeCol = payload.eyeColor ?? '#121826';
  const accent = payload.accentColor ?? mixHexOkLab(bodyCol, '#FFFFFF', 0.35);

  ctx.save();
  // Soft ground contact shadow
  if (payload.castShadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, state.h * 0.58, state.w * 0.42, state.h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Articulated 2-bone IK arms behind/around torso
  if (ev.hasHands) {
    const drawArm = (arm: typeof ev.leftArm) => {
      ctx.strokeStyle = mixHexOkLab(bodyCol, '#0E1322', 0.14);
      ctx.lineWidth = Math.max(12, state.w * 0.095);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(arm.shoulderX, arm.shoulderY);
      ctx.lineTo(arm.elbowX, arm.elbowY);
      ctx.lineTo(arm.wristX, arm.wristY);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(arm.wristX, arm.wristY, Math.max(9, state.w * 0.068), 0, Math.PI * 2);
      ctx.fill();
    };
    drawArm(ev.leftArm);
    drawArm(ev.rightArm);
  }

  // Body morph from sleek pill -> full character squircle
  ctx.scale(1, ev.breathScaleY);
  const bodyW = state.w * (0.72 + 0.28 * ev.bodyMorph);
  const bodyH = state.h * (0.48 + 0.52 * ev.bodyMorph);
  const exp = payload.archetype === 'minimal_orb' ? 2.1 : 3.6 + 0.6 * ev.bodyMorph;

  const grad = ctx.createLinearGradient(-bodyW * 0.4, -bodyH * 0.5, bodyW * 0.4, bodyH * 0.5);
  grad.addColorStop(0, mixHexOkLab(bodyCol, '#FFFFFF', 0.22));
  grad.addColorStop(1, mixHexOkLab(bodyCol, '#0B1120', 0.12));

  ctx.save();
  ctx.shadowColor = withAlpha(bodyCol, 0.35);
  ctx.shadowBlur = 26;
  traceSquirclePath2D(ctx, 0, 0, bodyW, bodyH, exp, 56);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Top specular rim highlight
  ctx.save();
  traceSquirclePath2D(ctx, -bodyW * 0.12, -bodyH * 0.24, bodyW * 0.48, bodyH * 0.22, 2.6, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.restore();

  // Expressive eyes & mouth (fade in cleanly with bodyMorph)
  if (ev.bodyMorph > 0.2) {
    const faceAlpha = Math.min(1, (ev.bodyMorph - 0.2) / 0.5);
    ctx.globalAlpha *= faceAlpha;
    const eyeGap = bodyW * 0.19;
    const eyeY = -bodyH * 0.08 + ev.eyeLookY;
    const eyeW = bodyW * 0.11;
    const eyeH = Math.max(3, bodyH * 0.16 * ev.blinkOpen);

    ctx.fillStyle = eyeCol;
    for (const side of [-1, 1]) {
      const ex = side * eyeGap + ev.eyeLookX;
      traceSquirclePath2D(ctx, ex, eyeY, eyeW, eyeH, 2.5, 20);
      ctx.fill();
      if (ev.blinkOpen > 0.55) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(ex - eyeW * 0.18, eyeY - eyeH * 0.2, Math.max(2.5, eyeW * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = eyeCol;
      }
    }

    // Cheek blush for happy/waving states
    if (ev.expression === 'happy' || ev.expression === 'waving') {
      ctx.fillStyle = 'rgba(255,143,163,0.45)';
      ctx.beginPath();
      ctx.ellipse(-bodyW * 0.28, bodyH * 0.09, bodyW * 0.08, bodyH * 0.04, 0, 0, Math.PI * 2);
      ctx.ellipse(bodyW * 0.28, bodyH * 0.09, bodyW * 0.08, bodyH * 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive mouth arc
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = Math.max(4, bodyW * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const mw = bodyW * 0.14;
    const my = bodyH * 0.16;
    ctx.moveTo(-mw, my);
    ctx.quadraticCurveTo(0, my + ev.mouthCurve * bodyH * 0.14, mw, my);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticleEmitterActor(
  ctx: CanvasRenderingContext2D,
  emitter: BakedEmitter,
  timeSec: number
): void {
  const parts = sampleBakedEmitter(emitter, timeSec);
  for (const p of parts) {
    if (p.alpha <= 0.01) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(p.scale, p.scale);
    ctx.globalAlpha = p.alpha;

    if (p.icon === 'heart') {
      drawSvgPathOnCanvas(ctx, heartPath(0, 0, p.size * 1.4), { fill: p.color });
    } else if (p.icon === 'star' || p.icon === 'spark') {
      drawSvgPathOnCanvas(ctx, roundedStarPath(0, 0, p.size * 0.85, p.size * 0.28, 4), { fill: p.color });
    } else if (p.icon === 'flower') {
      for (let k = 0; k < 5; k++) {
        ctx.save();
        ctx.rotate((k / 5) * Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.size * 0.42, 0, p.size * 0.42, p.size * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FFF9DB';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.icon === 'pause') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-p.size * 0.28, -p.size * 0.34, p.size * 0.18, p.size * 0.68);
      ctx.fillRect(p.size * 0.1, -p.size * 0.34, p.size * 0.18, p.size * 0.68);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawRibbonActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  actorPositions: Map<string, { x: number; y: number }>
): void {
  const payload = state.actor.payload as RibbonActorPayload;
  const p1 = (payload.fromActorId && actorPositions.get(payload.fromActorId)) || { x: payload.fromX, y: payload.fromY };
  const p2 = (payload.toActorId && actorPositions.get(payload.toActorId)) || { x: payload.toX, y: payload.toY };

  const geom = evaluateRibbonGeometry(p1.x, p1.y, p2.x, p2.y, timeSec, {
    sag: payload.sag ?? 90,
    waveAmp: payload.waveAmp ?? 12,
    waveFreq: payload.waveFreq ?? 2.2,
    beadCount: payload.beadCount ?? 5,
  });

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
  grad.addColorStop(0, payload.colorStart);
  grad.addColorStop(1, payload.colorEnd);

  ctx.beginPath();
  ctx.moveTo(geom.points[0].x, geom.points[0].y);
  for (let i = 1; i < geom.points.length; i++) {
    ctx.lineTo(geom.points[i].x, geom.points[i].y);
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = payload.strokeWidth ?? 6;
  ctx.lineCap = 'round';
  ctx.shadowColor = payload.colorStart;
  ctx.shadowBlur = payload.glowBlur ?? 22;
  ctx.stroke();

  // Traveling glowing energy beads along tether
  for (const bead of geom.beads) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bead.x, bead.y, (payload.strokeWidth ?? 6) * 0.9 * bead.pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCalloutActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState
): void {
  const payload = state.actor.payload as CalloutActorPayload;
  ctx.save();
  ctx.strokeStyle = payload.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(payload.targetX - state.worldX, payload.targetY - state.worldY);
  const midX = (payload.targetX + payload.anchorX) * 0.5 - state.worldX;
  const ancY = payload.anchorY - state.worldY;
  const ancX = payload.anchorX - state.worldX;
  ctx.lineTo(midX, ancY);
  ctx.lineTo(ancX, ancY);
  ctx.stroke();

  ctx.fillStyle = payload.color;
  ctx.beginPath();
  ctx.arc(payload.targetX - state.worldX, payload.targetY - state.worldY, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = payload.textColor;
  ctx.font = `600 24px ${payload.fontFamily}, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(payload.title, ancX + 10, ancY - 6);
  if (payload.subtitle) {
    ctx.font = `400 17px ${payload.fontFamily}, system-ui, sans-serif`;
    ctx.globalAlpha *= 0.78;
    ctx.textBaseline = 'top';
    ctx.fillText(payload.subtitle, ancX + 10, ancY + 4);
  }
  ctx.restore();
}

export function drawMediaFallbackActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState
): void {
  const payload = state.actor.payload as MediaActorPayload;
  traceSquirclePath2D(ctx, 0, 0, state.w, state.h, 4.5, 48);
  const g = ctx.createLinearGradient(-state.w * 0.5, -state.h * 0.5, state.w * 0.5, state.h * 0.5);
  g.addColorStop(0, payload.fallbackColor ?? '#1E2942');
  g.addColorStop(1, mixHexOkLab(payload.fallbackColor ?? '#1E2942', payload.fallbackAccent ?? '#63D2FF', 0.35));
  ctx.fillStyle = g;
  ctx.fill();
  if (payload.fallbackLabel) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(payload.fallbackLabel, 0, 0);
  }
}

export function drawCaptionActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState
): void {
  const payload = state.actor.payload as CaptionActorPayload;
  const fs = payload.fontSize ?? 32;
  ctx.save();
  ctx.font = `500 ${fs}px ${payload.fontFamily}, system-ui, sans-serif`;
  const tw = ctx.measureText(payload.text).width;
  traceSquirclePath2D(ctx, 0, 0, tw + 44, fs + 28, 3.6, 28);
  ctx.fillStyle = withAlpha(payload.bgColor ?? '#0A0F1A', payload.bgOpacity ?? 0.65);
  ctx.fill();
  ctx.fillStyle = payload.color ?? '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(payload.text, 0, 1);
  ctx.restore();
}
