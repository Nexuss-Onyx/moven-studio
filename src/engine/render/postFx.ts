/**
 * MV2 Render Engine — Atmospheric Lighting, Optical Bloom, Vignette & Grain Post-FX
 */

import { hash2D } from '../mv/primitives/boil';
import { evalColorTrack, withAlpha } from '../mv/primitives/colorOklab';
import type {
  EvaluatedActorState,
  LightActorPayload,
  MvV2ColorSpace,
  MvV2PostFxSpec,
  ResolvedAssetManifest,
} from '../mv/v2/schema';
import type { MediaAssetCache } from './drawMedia';
import { applyLut3dToImageData, getCachedLut, parseCubeLut } from './lut';

export function drawLightActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as LightActorPayload;
  const color = evalColorTrack(payload.colorTracks, timeSec, payload.color, colorSpace);
  const intensity = Math.max(0, Math.min(1.5, payload.intensity * state.opacity * (1 + state.glow * 0.4)));
  if (intensity <= 0.005) return;

  ctx.save();
  ctx.globalCompositeOperation = (state.actor.blendMode ?? 'screen') as GlobalCompositeOperation;
  const r = Math.max(state.w, state.h) * 0.5;

  if (payload.lightType === 'lamp_cone') {
    const len = payload.coneLength ?? state.h;
    const spread = ((payload.coneAngleDeg ?? 46) * Math.PI) / 180;
    const hw = Math.tan(spread * 0.5) * len;
    const grad = ctx.createLinearGradient(0, -len * 0.5, 0, len * 0.5);
    grad.addColorStop(0, withAlpha(color, Math.min(0.9, intensity * 0.65)));
    grad.addColorStop(0.55, withAlpha(color, intensity * 0.24));
    grad.addColorStop(1, withAlpha(color, 0));

    ctx.beginPath();
    ctx.moveTo(-state.w * 0.08, -len * 0.5);
    ctx.lineTo(state.w * 0.08, -len * 0.5);
    ctx.lineTo(hw, len * 0.5);
    ctx.lineTo(-hw, len * 0.5);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (payload.lightType === 'sunrise_bloom') {
    const grad = ctx.createRadialGradient(0, state.h * 0.16, r * 0.02, 0, state.h * 0.16, r * 1.15);
    grad.addColorStop(0, withAlpha('#FFF6D6', Math.min(1, intensity * 0.9)));
    grad.addColorStop(0.28, withAlpha(color, Math.min(0.85, intensity * 0.55)));
    grad.addColorStop(0.62, withAlpha(payload.secondaryColor ?? color, intensity * 0.22));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  } else if (payload.lightType === 'rim_light') {
    const grad = ctx.createRadialGradient(0, -r * 0.45, r * 0.04, 0, 0, r);
    grad.addColorStop(0, withAlpha(color, Math.min(0.85, intensity * 0.5)));
    grad.addColorStop(0.65, withAlpha(color, intensity * 0.12));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, withAlpha(color, Math.min(0.9, intensity * 0.58)));
    grad.addColorStop(0.5, withAlpha(color, intensity * 0.2));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Apply unified optical finishing pass (bloom veil, vignette, deterministic film grain).
 */
export function applyPostFx(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  post: MvV2PostFxSpec,
  frameIndex: number,
  audioRms: number,
  accentColor: string,
  manifest?: ResolvedAssetManifest,
  mediaCache?: MediaAssetCache,
): void {
  // Subtle audio-breathing optical bloom halo around frame core
  if (post.bloom?.enabled && post.bloom.strength > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const bStr = Math.min(0.28, post.bloom.strength * (0.28 + audioRms * 0.24));
    const g = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    g.addColorStop(0, withAlpha(accentColor, bStr));
    g.addColorStop(0.65, withAlpha(accentColor, bStr * 0.22));
    g.addColorStop(1, withAlpha(accentColor, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Stage 2: Optical light-leak / grain / dust overlay SVG (composited cleanly, zero pixel readback)
  if (post.opticalOverlay?.assetSlot && manifest && mediaCache) {
    const entry = manifest.entries.find((e) => e.slotId === post.opticalOverlay!.assetSlot);
    const img = entry ? mediaCache.images.get(entry.sha256) : undefined;
    if (img) {
      ctx.save();
      ctx.globalCompositeOperation = (post.opticalOverlay.blendMode ?? 'screen') as GlobalCompositeOperation;
      ctx.globalAlpha = Math.max(0, Math.min(1, post.opticalOverlay.opacity ?? 0.32));
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Stage 2: Global 3D .cube LUT pass — strictly bypassed when strength <= 0 or no LUT bound
  if (post.lutAssetSlot && (post.lutStrength ?? 0) > 0.005 && manifest) {
    const entry = manifest.entries.find((e) => e.slotId === post.lutAssetSlot);
    if (entry) {
      let lut = mediaCache?.luts.get(entry.sha256) ?? getCachedLut(entry.sha256);
      if (!lut && entry.inlineText) {
        try {
          lut = parseCubeLut(entry.inlineText, entry.sha256);
          mediaCache?.luts.set(entry.sha256, lut);
        } catch {
          lut = undefined;
        }
      }
      if (lut && w > 0 && h > 0) {
        try {
          const imgData = ctx.getImageData(0, 0, Math.round(w), Math.round(h));
          applyLut3dToImageData(imgData, lut, post.lutStrength ?? 1);
          ctx.putImageData(imgData, 0, 0);
        } catch {
          // Cross-origin tainted canvas guard
        }
      }
    }
  }

  // Cinematic edge vignette
  if (post.vignette > 0) {
    ctx.save();
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(6,9,18,${Math.min(0.75, post.vignette).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Deterministic lightweight micro-grain specks (12 fps quantized feel, zero Math.random)
  if (post.grainAmount > 0.002) {
    ctx.save();
    const count = Math.min(180, Math.round(post.grainAmount * 3600));
    const qf = Math.floor(frameIndex / 2);
    for (let i = 0; i < count; i++) {
      const gx = ((hash2D(i, qf, 103) + 1) * 0.5) * w;
      const gy = ((hash2D(i + 509, qf, 211) + 1) * 0.5) * h;
      const bright = hash2D(i + 97, qf, 307) > 0;
      ctx.fillStyle = bright
        ? `rgba(255,255,255,${(post.grainAmount * 0.9).toFixed(3)})`
        : `rgba(0,0,0,${(post.grainAmount * 0.75).toFixed(3)})`;
      ctx.fillRect(gx, gy, 2.2, 2.2);
    }
    ctx.restore();
  }
}
