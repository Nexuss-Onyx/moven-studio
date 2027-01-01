/**
 * MV2 Render Engine — Unified Hybrid 2.5D Continuous Frame Compositor
 *
 * Pure deterministic function:
 *   renderMv2PlanFrame(ctx, plan, timeSec)
 *
 * Depth-sorts all active actors (`zDepth < 0` background -> `0` hero -> `> 0` foreground),
 * applies perspective projection, rack-focus DoF blur, 12 fps line boil, blend modes,
 * screen-space baked particles & spring tether ribbons, and finishing post-FX.
 */

import { evaluateRenderPlanV2Frame } from '../mv/v2/compileMv2';
import type { EvaluatedActorState, MotionRenderPlanV2 } from '../mv/v2/schema';
import { actorBoilTransform } from '../mv/primitives/boil';
import { projectWorldPoint } from '../mv/primitives/camera25d';
import {
  drawCalloutActor,
  drawCaptionActor,
  drawCounterActor,
  drawCursorActor,
  drawKineticTextActor,
  drawMediaFallbackActor,
  drawParticleEmitterActor,
  drawRibbonActor,
  drawRigActor,
  drawSquircleActor,
  drawVectorActor,
  drawWaveformActor,
} from './drawActors';
import { drawEnvironmentActor } from './drawWorld';
import { getMotionBlurOffsets } from './motionBlur';
import { applyPostFx, drawLightActor } from './postFx';

function renderSingleActor(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlanV2,
  state: EvaluatedActorState,
  timeSec: number,
  audioSample: { rms: number; low: number; mid: number; high: number },
  actorPositions: Map<string, { x: number; y: number }>,
  camera: ReturnType<typeof evaluateRenderPlanV2Frame>['camera']
): void {
  const { actor } = state;

  // World-space particles and ribbons render in camera-projected coordinates directly
  if (actor.payload.kind === 'particles') {
    const emitterId = actor.payload.emitterId;
    const emitter = plan.bakedEmitters.find((e) => e.id === emitterId);
    if (!emitter) return;
    ctx.save();
    const pCenter = projectWorldPoint(plan.stageWidth * 0.5, plan.stageHeight * 0.5, actor.zDepth, camera, plan.stageWidth, plan.stageHeight);
    ctx.translate(pCenter.screenX - plan.stageWidth * 0.5 * pCenter.screenScale, pCenter.screenY - plan.stageHeight * 0.5 * pCenter.screenScale);
    ctx.scale(pCenter.screenScale, pCenter.screenScale);
    ctx.globalAlpha = state.opacity;
    drawParticleEmitterActor(ctx, emitter, timeSec);
    ctx.restore();
    return;
  }

  if (actor.payload.kind === 'ribbon') {
    ctx.save();
    ctx.globalAlpha = state.opacity;
    drawRibbonActor(ctx, state, timeSec, actorPositions);
    ctx.restore();
    return;
  }

  if (actor.kind === 'group') return;

  const boil = actor.boil?.enabled
    ? actorBoilTransform(timeSec, actor.boil.seed ?? plan.seed + actor.id.length * 13, actor.boil.amplitudePx ?? 1.2, actor.boil.fps ?? 12)
    : { dx: 0, dy: 0, drotDeg: 0 };

  ctx.save();
  ctx.globalAlpha = state.opacity;
  if (actor.blendMode && actor.blendMode !== 'source-over') {
    ctx.globalCompositeOperation = actor.blendMode as GlobalCompositeOperation;
  }

  ctx.translate(state.screenX + boil.dx, state.screenY + boil.dy);
  ctx.rotate(((state.rotationDeg + boil.drotDeg) * Math.PI) / 180);
  ctx.scale(state.scaleX * state.screenScale, state.scaleY * state.screenScale);

  const totalBlur = state.blurPx + state.depthBlurPx;
  const isSkyDome = actor.payload.kind === 'environment' && actor.payload.module === 'sky_dome';
  if (totalBlur > 1.8 && !isSkyDome && 'filter' in ctx && actor.kind !== 'light') {
    (ctx as CanvasRenderingContext2D & { filter: string }).filter = `blur(${Math.min(8, totalBlur).toFixed(1)}px)`;
  }

  switch (actor.payload.kind) {
    case 'environment':
      drawEnvironmentActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'light':
      drawLightActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'vector':
      drawVectorActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'squircle':
      drawSquircleActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'kinetic_text':
      drawKineticTextActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'cursor':
      drawCursorActor(ctx, state, timeSec);
      break;
    case 'counter':
      drawCounterActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'waveform':
      drawWaveformActor(ctx, state, timeSec, audioSample);
      break;
    case 'rig':
      drawRigActor(ctx, state, timeSec, plan.color.space);
      break;
    case 'callout':
      drawCalloutActor(ctx, state);
      break;
    case 'media':
      drawMediaFallbackActor(ctx, state);
      break;
    case 'caption':
      drawCaptionActor(ctx, state);
      break;
  }

  if ('filter' in ctx) {
    (ctx as CanvasRenderingContext2D & { filter: string }).filter = 'none';
  }
  ctx.restore();
}

export function renderMv2PlanFrame(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlanV2,
  timeSec: number
): ReturnType<typeof evaluateRenderPlanV2Frame> {
  const frame = evaluateRenderPlanV2Frame(plan, timeSec);
  const bg = plan.color.palette.bg ?? '#0E1322';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, plan.stageWidth, plan.stageHeight);

  // Build world-projected screen anchor map so spring ribbons follow moving actors smoothly
  const actorPositions = new Map<string, { x: number; y: number }>();
  for (const a of frame.actors) {
    actorPositions.set(a.actor.id, { x: a.screenX, y: a.screenY });
  }

  // Optional deterministic temporal velocity blur passes during very fast whips
  const rawBlurOffsets = getMotionBlurOffsets(frame.estimatedMotionEnergy, plan.fps, plan.post.motionBlur);
  const blurOffsets = rawBlurOffsets.length > 3 ? [rawBlurOffsets[0], 0, rawBlurOffsets[rawBlurOffsets.length - 1]] : rawBlurOffsets;
  const threshold = plan.post.motionBlur?.velocityThreshold ?? 420;
  const hasFastActor =
    blurOffsets.length > 1 &&
    frame.actors.some(
      (a) => a.actor.kind !== 'environment' && a.actor.kind !== 'light' && Math.hypot(a.velocityX, a.velocityY) > threshold
    );

  if (!hasFastActor) {
    for (const actorState of frame.actors) {
      renderSingleActor(ctx, plan, actorState, frame.clampedTimeSec, frame.audioSample, actorPositions, frame.camera);
    }
  } else {
    // Hoist subframe evaluations once per frame instead of per fast actor
    const subFrames = blurOffsets.map((off) => ({
      off,
      sub: off === 0 ? frame : evaluateRenderPlanV2Frame(plan, frame.clampedTimeSec + off),
    }));
    const weight = 1 / blurOffsets.length;
    for (const actorState of frame.actors) {
      const spd = Math.hypot(actorState.velocityX, actorState.velocityY);
      const isFast = actorState.actor.kind !== 'environment' && actorState.actor.kind !== 'light' && spd > threshold;
      if (!isFast) {
        renderSingleActor(ctx, plan, actorState, frame.clampedTimeSec, frame.audioSample, actorPositions, frame.camera);
      } else {
        for (const { off, sub } of subFrames) {
          const subActor = sub.actors.find((s) => s.actor.id === actorState.actor.id);
          if (subActor) {
            renderSingleActor(
              ctx,
              plan,
              { ...subActor, opacity: subActor.opacity * (off === 0 ? 0.58 : weight * 0.72) },
              sub.clampedTimeSec,
              frame.audioSample,
              actorPositions,
              sub.camera
            );
          }
        }
      }
    }
  }

  // Subtle match-link luminous bridge pulse during morph/handoff overlaps
  for (const ml of frame.activeMatchLinks) {
    if (ml.link.mode === 'iris_portal') {
      const r = (1 - Math.abs(ml.progress * 2 - 1)) * Math.max(plan.stageWidth, plan.stageHeight) * 0.65;
      ctx.save();
      ctx.strokeStyle = plan.color.palette.accent ?? '#63D2FF';
      ctx.globalAlpha = 0.25 * Math.sin(ml.progress * Math.PI);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(plan.stageWidth * 0.5, plan.stageHeight * 0.5, Math.max(4, r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  applyPostFx(
    ctx,
    plan.stageWidth,
    plan.stageHeight,
    plan.post,
    frame.frameIndex,
    frame.audioSample.rms,
    plan.color.palette.accent ?? plan.color.palette.primary ?? '#63D2FF'
  );

  return frame;
}
