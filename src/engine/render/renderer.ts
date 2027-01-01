/**
 * Moven Master Frame Renderer — Pure Deterministic Evaluator
 *
 * Signature: renderMovenFrame(bundle, timeSec, ctx, width, height)
 * Zero mutable simulation state between frames: scrubbing backward, jumping to
 * arbitrary timestamps, or exporting at any resolution yields pixel-exact frames.
 *
 * This renderer is 100% data-driven. It reads only the compiled MvnSourceProgram
 * (acts, palette, voiceCues, chapters, assets) and draws generic cinematic scenes.
 * There are NO hardcoded demo films, brands, or preset story templates.
 */

import { IntervalIndex } from '../math';
import { CompiledMvnFile, MvnSceneAct } from '../mvn/schema';
import { createActIndex } from '../mvn/compiler';
import { STAGE_H, STAGE_W } from './primitives';
import { drawSafeZoneGuide } from './kit';
import { renderGenericSceneFrame } from './genericScenes';

export interface ActiveActInfo {
  act: MvnSceneAct | null;
  progress: number;
  activeCount: number;
}

export class MovenRenderer {
  private cachedBundleChecksum: string | null = null;
  private actIndex: IntervalIndex<MvnSceneAct> | null = null;

  getActiveAct(bundle: CompiledMvnFile, timeSec: number): ActiveActInfo {
    if (this.cachedBundleChecksum !== bundle.checksum || !this.actIndex) {
      this.actIndex = createActIndex(bundle);
      this.cachedBundleChecksum = bundle.checksum;
    }
    const active = this.actIndex.query(timeSec);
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
    opts?: { showSafeZones?: boolean }
  ): ActiveActInfo {
    const t = Math.max(0, Math.min(bundle.program.duration, timeSec));
    const activeInfo = this.getActiveAct(bundle, t);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Scale logical 1920x1080 stage to requested export dimensions (e.g. 3840x2160 4K)
    const scale = Math.min(canvasWidth / STAGE_W, canvasHeight / STAGE_H);
    const offsetX = (canvasWidth - STAGE_W * scale) / 2;
    const offsetY = (canvasHeight - STAGE_H * scale) / 2;

    ctx.fillStyle = '#0D0F0E';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to logical stage
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_W, STAGE_H);
    ctx.clip();

    try {
      renderGenericSceneFrame(ctx, bundle, t, activeInfo);

      if (opts?.showSafeZones) {
        drawSafeZoneGuide(
          ctx,
          bundle.program.aspect === '9:16' ? '9:16_reels' : bundle.program.aspect === '1:1' ? '1:1' : '16:9'
        );
      }
    } finally {
      ctx.restore();
    }
    return activeInfo;
  }
}

export function renderMovenFrame(
  bundle: CompiledMvnFile,
  timeSec: number,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts?: { showSafeZones?: boolean }
): ActiveActInfo {
  const renderer = new MovenRenderer();
  return renderer.renderFrame(bundle, timeSec, ctx, width, height, opts);
}
