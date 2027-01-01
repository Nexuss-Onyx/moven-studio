/**
 * Moven Master Frame Renderer — Pure Deterministic Evaluator
 *
 * Signature: renderMovenFrame(bundle, timeSec, ctx, width, height)
 * Zero mutable simulation state between frames: scrubbing backward, jumping to
 * arbitrary timestamps, or exporting at any resolution yields pixel-exact frames.
 *
 * Uses `MotionRenderPlan` directly (synthesizing a canonical plan on the fly for
 * legacy bundles without `renderPlan`). Both Remotion preview and headless export
 * call this exact single source of truth.
 */

import { IntervalIndex } from '../math';
import { evaluateRenderPlanFrame, type MotionRenderPlan } from '../mv';
import { createActIndex, synthesizeRenderPlanFromLegacy } from '../mvn/compiler';
import type { CompiledMvnFile, MvnSceneAct } from '../mvn/schema';
import { renderMv2PlanFrame, type RenderMv2Options } from './compositor';
import { drawSafeZoneGuide } from './kit';
import { renderEvaluatedPlanFrame, type RenderPlanOptions } from './renderPlan';

export interface ActiveActInfo {
  act: MvnSceneAct | null;
  progress: number;
  activeCount: number;
  warnings?: string[];
}

export class MovenRenderer {
  private cachedBundleChecksum: string | null = null;
  private actIndex: IntervalIndex<MvnSceneAct> | null = null;
  private cachedPlan: MotionRenderPlan | null = null;

  private ensureCache(bundle: CompiledMvnFile): MotionRenderPlan {
    if (this.cachedBundleChecksum !== bundle.checksum || !this.actIndex || !this.cachedPlan) {
      this.actIndex = createActIndex(bundle);
      this.cachedPlan = bundle.renderPlan ?? synthesizeRenderPlanFromLegacy(bundle.program);
      this.cachedBundleChecksum = bundle.checksum;
    }
    return this.cachedPlan;
  }

  getActiveAct(bundle: CompiledMvnFile, timeSec: number): ActiveActInfo {
    this.ensureCache(bundle);
    const active = this.actIndex!.query(timeSec);
    const act = active[active.length - 1] ?? null;
    const progress = act
      ? Math.max(0, Math.min(1, (timeSec - act.start) / Math.max(0.001, act.end - act.start)))
      : 0;
    return { act, progress, activeCount: active.length };
  }

  /**
   * Evaluates the motion graph purely as a function of t. Renders at any resolution.
   */
  renderFrame(
    bundle: CompiledMvnFile,
    timeSec: number,
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    opts?: {
      showSafeZones?: boolean;
      imageCache?: RenderPlanOptions['imageCache'];
      mediaCache?: RenderMv2Options['mediaCache'];
      layerPass?: RenderMv2Options['layerPass'];
      videoZThreshold?: number;
    }
  ): ActiveActInfo {
    // Stage 1 v2 / Stage 2 Continuous Cinema path (preferred when bundle carries renderPlanV2)
    if (bundle.renderPlanV2) {
      const planV2 = bundle.renderPlanV2;
      const t = Math.max(0, Math.min(planV2.duration, Number.isFinite(timeSec) ? timeSec : 0));
      const activeInfo = this.getActiveAct(bundle, t);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      const scale = Math.min(canvasWidth / planV2.stageWidth, canvasHeight / planV2.stageHeight);
      const offsetX = (canvasWidth - planV2.stageWidth * scale) / 2;
      const offsetY = (canvasHeight - planV2.stageHeight * scale) / 2;
      if (opts?.layerPass !== 'fg') {
        ctx.fillStyle = planV2.color.palette.bg ?? '#0E1322';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      }
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.rect(0, 0, planV2.stageWidth, planV2.stageHeight);
      ctx.clip();
      let warnings: string[] = [];
      try {
        const frameV2 = renderMv2PlanFrame(ctx, planV2, t, {
          mediaCache: opts?.mediaCache,
          layerPass: opts?.layerPass,
          videoZThreshold: opts?.videoZThreshold,
        });
        warnings = frameV2.warnings;
        if (opts?.showSafeZones && opts?.layerPass !== 'bg') {
          drawSafeZoneGuide(
            ctx,
            planV2.aspect === '9:16' ? '9:16_reels' : planV2.aspect === '1:1' ? '1:1' : '16:9'
          );
        }
      } finally {
        ctx.restore();
      }
      return { ...activeInfo, warnings };
    }

    const plan = this.ensureCache(bundle);
    const t = Math.max(0, Math.min(plan.duration, Number.isFinite(timeSec) ? timeSec : 0));
    const activeInfo = this.getActiveAct(bundle, t);
    const frameState = evaluateRenderPlanFrame(plan, t);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const stageW = plan.stageWidth;
    const stageH = plan.stageHeight;
    const scale = Math.min(canvasWidth / stageW, canvasHeight / stageH);
    const offsetX = (canvasWidth - stageW * scale) / 2;
    const offsetY = (canvasHeight - stageH * scale) / 2;

    ctx.fillStyle = '#0D0F0E';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.rect(0, 0, stageW, stageH);
    ctx.clip();

    try {
      renderEvaluatedPlanFrame(ctx, plan, frameState, {
        showSafeZones: opts?.showSafeZones,
        imageCache: opts?.imageCache,
      });

      if (opts?.showSafeZones) {
        drawSafeZoneGuide(
          ctx,
          plan.aspect === '9:16' ? '9:16_reels' : plan.aspect === '1:1' ? '1:1' : '16:9'
        );
      }
    } finally {
      ctx.restore();
    }

    return {
      ...activeInfo,
      warnings: frameState.warnings,
    };
  }
}

export function renderMovenFrame(
  bundle: CompiledMvnFile,
  timeSec: number,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts?: {
    showSafeZones?: boolean;
    imageCache?: RenderPlanOptions['imageCache'];
    mediaCache?: RenderMv2Options['mediaCache'];
    layerPass?: RenderMv2Options['layerPass'];
    videoZThreshold?: number;
  }
): ActiveActInfo {
  const renderer = new MovenRenderer();
  return renderer.renderFrame(bundle, timeSec, ctx, width, height, opts);
}
