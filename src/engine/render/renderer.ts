/**
 * Moven Master Frame Renderer — Pure Deterministic Evaluator
 *
 * Signature: renderMovenFrame(bundle, timeSec, ctx, width, height)
 * Zero mutable simulation state between frames: scrubbing backward, jumping to
 * arbitrary timestamps, or exporting 8K @ 120fps yields pixel-exact frames.
 */

import { IntervalIndex } from '../math';
import { CompiledMvnFile, MvnSceneAct } from '../mvn/schema';
import { createActIndex } from '../mvn/compiler';
import { renderAgiFilmFrame } from './agiScenes';
import { renderAgiQuietDawnFrame } from './agiQuietDawnScenes';
import { STAGE_H, STAGE_W } from './primitives';
import { drawSafeZoneGuide } from './kit';
import { renderLogoIdent, renderMovenProductReel } from './productReelScenes';
import { renderOptimisticStoryFrame } from './optimisticScenes';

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
    const clamped = Math.max(0, Math.min(bundle.program.duration, timeSec));
    const hits = this.actIndex.query(clamped);
    const primary = hits[hits.length - 1] ?? null;
    const progress = primary ? (clamped - primary.start) / Math.max(0.001, primary.end - primary.start) : 0;
    return { act: primary, progress, activeCount: hits.length };
  }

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

    // Uniform cover/letterbox scaling from logical 1920x1080 into target pixel buffer
    const scaleX = canvasWidth / STAGE_W;
    const scaleY = canvasHeight / STAGE_H;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (canvasWidth - STAGE_W * scale) * 0.5;
    const offsetY = (canvasHeight - STAGE_H * scale) * 0.5;

    ctx.fillStyle = '#0D0F0E';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to logical 16:9 stage
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_W, STAGE_H);
    ctx.clip();

    try {
      switch (bundle.program.rendererPreset) {
        case 'optimistic_story':
          renderOptimisticStoryFrame(ctx, bundle, t);
          break;
        case 'agi_quiet_dawn':
          renderAgiQuietDawnFrame(ctx, bundle, t);
          break;
        case 'agi_story_film':
          renderAgiFilmFrame(ctx, t);
          break;
        case 'moven_product_reel':
          renderMovenProductReel(ctx, t);
          break;
        case 'moven_logo_ident':
          renderLogoIdent(ctx, t);
          break;
        default:
          renderOptimisticStoryFrame(ctx, bundle, t);
          break;
      }

      if (opts?.showSafeZones) {
        drawSafeZoneGuide(ctx, bundle.program.aspect === '9:16' ? '9:16_reels' : bundle.program.aspect === '1:1' ? '1:1' : '16:9');
      }
    } finally {
      ctx.restore();
    }
    return activeInfo;
  }
}
