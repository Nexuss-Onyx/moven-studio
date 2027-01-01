/**
 * Real-Media Renderer, Ken Burns Math, Device Mockups, Media Grids & Video Sync (`WP-S2-5`, `WP-S2-6`)
 *
 * All geometry/time calculations are pure TypeScript so they are 100% unit-testable
 * in Node.js and guaranteed identical between interactive preview and headless export.
 */

import { evaluateEasing } from '../mv/primitives/easing';
import { evalMorphSequence } from '../mv/vector/morph';
import { drawSvgPathOnCanvas } from '../mv/vector/paths';
import { traceSquirclePath2D } from '../mv/vector/squircle';
import { sampleTrimmedPath } from '../mv/vector/trim';
import { findActiveCaptionCue } from '../assets/captions';
import type {
  CalloutActorPayload,
  CaptionActorPayload,
  EvaluatedActorState,
  MediaActorPayload,
  MediaEditSpec,
  MediaGridActorPayload,
  MediaGridLayout,
  MediaMockupSpec,
  ResolvedAssetEntry,
  ResolvedAssetManifest,
} from '../mv/v2/schema';
import {
  applyPixelPassesToCanvas,
  getCachedLut,
  hasActiveColorGrade,
  parseCubeLut,
  type ParsedCubeLut,
} from './lut';

export interface MediaAssetCache {
  images: Map<string, CanvasImageSource & { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number }>;
  luts: Map<string, ParsedCubeLut>;
  svgs: Map<string, { sanitizedSvg: string; paths: string[] }>;
}

/**
 * Pure source-rect & focal-point Ken Burns framing calculator.
 * Guarantees focal point stays safely inside image bounds with zero NaN.
 */
export interface ComputedMediaRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  zoom: number;
  focalX: number;
  focalY: number;
}

export function computeMediaFraming(
  naturalW: number,
  naturalH: number,
  destW: number,
  destH: number,
  edit: MediaEditSpec | undefined,
  progress01: number,
  defaultFit: 'cover' | 'contain' | 'fill' = 'cover',
): ComputedMediaRect {
  const nw = Math.max(1, naturalW);
  const nh = Math.max(1, naturalH);
  const dwBox = Math.max(1, destW);
  const dhBox = Math.max(1, destH);
  const fit = edit?.fit ?? defaultFit;

  // Apply normalized crop first
  const crop = edit?.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const cx = Math.max(0, Math.min(0.99, crop.x));
  const cy = Math.max(0, Math.min(0.99, crop.y));
  const cw = Math.max(0.01, Math.min(1 - cx, crop.w));
  const ch = Math.max(0.01, Math.min(1 - cy, crop.h));

  let baseSx = cx * nw;
  let baseSy = cy * nh;
  let baseSw = cw * nw;
  let baseSh = ch * nh;

  // Compute Ken Burns interpolated zoom & focal anchor
  const t = Math.max(0, Math.min(1, progress01));
  let zoom = 1;
  let focalX = edit?.focalPoint?.x ?? 0.5;
  let focalY = edit?.focalPoint?.y ?? 0.5;

  if (edit?.kenBurns) {
    const kb = edit.kenBurns;
    const e = kb.easing ? evaluateEasing(kb.easing, t) : t;
    zoom = Math.max(1, kb.fromZoom + (kb.toZoom - kb.fromZoom) * e);
    focalX = Math.max(0, Math.min(1, kb.fromX + (kb.toX - kb.fromX) * e));
    focalY = Math.max(0, Math.min(1, kb.fromY + (kb.toY - kb.fromY) * e));
  }

  let sx = baseSx;
  let sy = baseSy;
  let sw = baseSw;
  let sh = baseSh;
  let dx = -dwBox * 0.5;
  let dy = -dhBox * 0.5;
  let dw = dwBox;
  let dh = dhBox;

  if (fit === 'cover') {
    const srcAspect = baseSw / baseSh;
    const dstAspect = dwBox / dhBox;
    if (srcAspect > dstAspect) {
      sw = baseSh * dstAspect;
      sh = baseSh;
    } else {
      sw = baseSw;
      sh = baseSw / dstAspect;
    }
    // Zoom in around focal point clamped safely inside cropped region
    sw /= zoom;
    sh /= zoom;
    const targetCx = baseSx + focalX * baseSw;
    const targetCy = baseSy + focalY * baseSh;
    sx = Math.max(baseSx, Math.min(baseSx + baseSw - sw, targetCx - sw * 0.5));
    sy = Math.max(baseSy, Math.min(baseSy + baseSh - sh, targetCy - sh * 0.5));
  } else if (fit === 'contain') {
    const srcAspect = baseSw / baseSh;
    const dstAspect = dwBox / dhBox;
    if (srcAspect > dstAspect) {
      dw = dwBox;
      dh = dwBox / srcAspect;
    } else {
      dh = dhBox;
      dw = dhBox * srcAspect;
    }
    dw *= zoom;
    dh *= zoom;
    dx = -dw * 0.5;
    dy = -dh * 0.5;
  }

  return { sx, sy, sw, sh, dx, dy, dw, dh, zoom, focalX, focalY };
}

/**
 * Pure frame-accurate video source timestamp evaluator synchronized identically
 * between preview scrubbing and Remotion `<OffthreadVideo>` headless export.
 */
export function evaluateVideoSourceTimeSec(
  localTimeSec: number,
  clipDurationSec: number | undefined,
  edit: MediaEditSpec | undefined,
): number {
  const trimIn = Math.max(0, edit?.trimInSec ?? 0);
  const rawTrimOut = edit?.trimOutSec ?? clipDurationSec;
  const trimOut = rawTrimOut !== undefined ? Math.max(trimIn + 0.04, rawTrimOut) : undefined;
  const span = trimOut !== undefined ? trimOut - trimIn : undefined;

  if (edit?.freezeAtSec !== undefined) {
    const frozen = Math.max(0, edit.freezeAtSec);
    return trimOut !== undefined ? Math.min(trimOut, Math.max(trimIn, frozen)) : frozen;
  }

  const rate = Math.max(0.25, Math.min(4.0, edit?.playbackRate ?? 1));
  const elapsed = Math.max(0, localTimeSec) * rate;

  if (edit?.holdFirstFrame && localTimeSec <= 0) {
    return trimIn;
  }

  if (span !== undefined && span > 0) {
    if (edit?.loop) {
      return trimIn + (elapsed % span);
    }
    const clamped = Math.min(span, elapsed);
    return trimIn + clamped;
  }
  return trimIn + elapsed;
}

/**
 * Pure grid cell geometry calculator — guarantees non-overlapping cells inside actor bounds.
 */
export interface GridCellBox {
  index: number;
  x: number; // center x relative to grid actor center
  y: number; // center y relative to grid actor center
  w: number;
  h: number;
}

export function computeMediaGridBoxes(
  layout: MediaGridLayout,
  totalW: number,
  totalH: number,
  gapPx = 18,
): GridCellBox[] {
  const gap = Math.max(0, gapPx);
  if (layout === '2-up') {
    const cw = (totalW - gap) / 2;
    return [
      { index: 0, x: -(cw + gap) / 2, y: 0, w: cw, h: totalH },
      { index: 1, x: (cw + gap) / 2, y: 0, w: cw, h: totalH },
    ];
  }
  if (layout === '3-up') {
    const leftW = (totalW - gap) * 0.56;
    const rightW = totalW - gap - leftW;
    const rh = (totalH - gap) / 2;
    return [
      { index: 0, x: -totalW / 2 + leftW / 2, y: 0, w: leftW, h: totalH },
      { index: 1, x: totalW / 2 - rightW / 2, y: -(rh + gap) / 2, w: rightW, h: rh },
      { index: 2, x: totalW / 2 - rightW / 2, y: (rh + gap) / 2, w: rightW, h: rh },
    ];
  }
  if (layout === 'bento-4') {
    const cw = (totalW - gap) / 2;
    const rh = (totalH - gap) / 2;
    return [
      { index: 0, x: -(cw + gap) / 2, y: -(rh + gap) / 2, w: cw, h: rh },
      { index: 1, x: (cw + gap) / 2, y: -(rh + gap) / 2, w: cw, h: rh },
      { index: 2, x: -(cw + gap) / 2, y: (rh + gap) / 2, w: cw, h: rh },
      { index: 3, x: (cw + gap) / 2, y: (rh + gap) / 2, w: cw, h: rh },
    ];
  }
  // 'pip'
  const pipW = totalW * 0.3;
  const pipH = totalH * 0.34;
  return [
    { index: 0, x: 0, y: 0, w: totalW, h: totalH },
    {
      index: 1,
      x: totalW / 2 - pipW / 2 - gap * 1.4,
      y: totalH / 2 - pipH / 2 - gap * 1.4,
      w: pipW,
      h: pipH,
    },
  ];
}

/**
 * Compute screen aperture bounds inside a device mockup frame.
 */
export function computeMockupAperture(
  kind: MediaMockupSpec['kind'],
  w: number,
  h: number,
): { ax: number; ay: number; aw: number; ah: number; radius: number } {
  switch (kind) {
    case 'phone': {
      const pad = Math.min(w, h) * 0.045;
      return { ax: 0, ay: 0, aw: w - pad * 2, ah: h - pad * 2, radius: Math.min(w, h) * 0.095 };
    }
    case 'tablet': {
      const pad = Math.min(w, h) * 0.055;
      return { ax: 0, ay: 0, aw: w - pad * 2, ah: h - pad * 2, radius: 22 };
    }
    case 'browser': {
      const chromeH = Math.max(38, h * 0.082);
      return { ax: 0, ay: chromeH * 0.5, aw: w - 8, ah: h - chromeH - 4, radius: 12 };
    }
    case 'laptop':
    default: {
      const lidH = h * 0.86;
      const pad = Math.min(w, lidH) * 0.036;
      return {
        ax: 0,
        ay: -h * 0.055,
        aw: w * 0.86 - pad * 2,
        ah: lidH - pad * 2,
        radius: 14,
      };
    }
  }
}

function findManifestEntry(
  manifest: ResolvedAssetManifest | undefined,
  slotId: string | undefined,
): ResolvedAssetEntry | undefined {
  if (!manifest || !slotId) return undefined;
  return manifest.entries.find((e) => e.slotId === slotId);
}

function resolveLutForSlot(
  slotId: string | undefined,
  manifest: ResolvedAssetManifest | undefined,
  cache?: MediaAssetCache,
): ParsedCubeLut | null {
  if (!slotId) return null;
  const entry = findManifestEntry(manifest, slotId);
  if (!entry) return null;
  if (cache?.luts.has(entry.sha256)) return cache.luts.get(entry.sha256)!;
  const globalCached = getCachedLut(entry.sha256);
  if (globalCached) return globalCached;
  if (entry.inlineText) {
    try {
      const parsed = parseCubeLut(entry.inlineText, entry.sha256);
      cache?.luts.set(entry.sha256, parsed);
      return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

function traceMaskShape(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  edit: MediaEditSpec | undefined,
  fallbackRadius = 0,
): void {
  const shape = edit?.maskShape ?? 'none';
  if (shape === 'circle') {
    const r = Math.min(w, h) * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (shape === 'pill') {
    const r = Math.min(w, h) * 0.5;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, r);
  } else if (shape === 'squircle') {
    traceSquirclePath2D(ctx, 0, 0, w, h, edit?.squircleExponent ?? 4, 48);
  } else {
    const r = Math.max(0, edit?.cornerRadius ?? fallbackRadius);
    if (r > 0) {
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, Math.min(r, w * 0.5, h * 0.5));
    } else {
      ctx.beginPath();
      ctx.rect(-w * 0.5, -h * 0.5, w, h);
    }
  }
}

function drawMockupChrome(
  ctx: CanvasRenderingContext2D,
  mockup: MediaMockupSpec,
  w: number,
  h: number,
  aperture: { ax: number; ay: number; aw: number; ah: number; radius: number },
  drawScreenContent: () => void,
): void {
  const frameColor = mockup.frameColor ?? (mockup.kind === 'browser' ? '#F5F2EB' : '#161B22');

  ctx.save();
  // Ground drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 20;

  if (mockup.kind === 'laptop') {
    // Laptop lid
    const lidW = w * 0.86;
    const lidH = h * 0.86;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(-lidW * 0.5, -h * 0.485, lidW, lidH, 24);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Aluminum base deck
    const baseGrad = ctx.createLinearGradient(-w * 0.5, h * 0.36, w * 0.5, h * 0.46);
    baseGrad.addColorStop(0, '#CBD5E1');
    baseGrad.addColorStop(0.5, '#F1F5F9');
    baseGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, h * 0.365, w, Math.max(18, h * 0.055), [4, 4, 18, 18]);
    ctx.fill();

    // Notch indent
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(-w * 0.09, h * 0.365, w * 0.18, 6, [0, 0, 6, 6]);
    ctx.fill();
  } else if (mockup.kind === 'browser') {
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 18);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Traffic lights & address bar
    const topY = -h * 0.5 + Math.max(20, h * 0.041);
    const dotColors = ['#FF5F57', '#FEBC2E', '#28C840'];
    dotColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(-w * 0.5 + 26 + i * 20, topY, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (mockup.urlBar) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.beginPath();
      ctx.roundRect(-w * 0.25, topY - 11, w * 0.5, 22, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(20,24,22,0.58)';
      ctx.font = '500 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mockup.urlBar, 0, topY);
    }
  } else {
    // Phone or Tablet outer chassis
    const outerR = mockup.kind === 'phone' ? Math.min(w, h) * 0.125 : 30;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, outerR);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (mockup.bevel !== false) {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // Clip screen aperture & draw content
  ctx.save();
  ctx.translate(aperture.ax, aperture.ay);
  ctx.beginPath();
  ctx.roundRect(-aperture.aw * 0.5, -aperture.ah * 0.5, aperture.aw, aperture.ah, aperture.radius);
  ctx.clip();
  ctx.fillStyle = '#090D16';
  ctx.fillRect(-aperture.aw * 0.5, -aperture.ah * 0.5, aperture.aw, aperture.ah);
  drawScreenContent();

  // Dynamic Island notch for phone
  if (mockup.kind === 'phone') {
    ctx.fillStyle = '#070A0F';
    ctx.beginPath();
    ctx.roundRect(-aperture.aw * 0.16, -aperture.ah * 0.5 + 10, aperture.aw * 0.32, Math.max(18, aperture.ah * 0.036), 14);
    ctx.fill();
  }

  // Subtle diagonal glass sheen reflection
  if (mockup.reflection !== false) {
    const sheen = ctx.createLinearGradient(
      -aperture.aw * 0.5,
      -aperture.ah * 0.5,
      aperture.aw * 0.35,
      aperture.ah * 0.4,
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-aperture.aw * 0.5, -aperture.ah * 0.5, aperture.aw, aperture.ah);
  }
  ctx.restore();
  ctx.restore();
}

export function drawRealMediaActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  manifest: ResolvedAssetManifest | undefined,
  cache: MediaAssetCache | undefined,
  colorPalette?: Record<string, string>,
): void {
  const payload = state.actor.payload as MediaActorPayload;
  const edit = payload.edit;
  const entry = findManifestEntry(manifest, payload.assetSlot);
  const dur = Math.max(0.1, state.actor.exitSec - state.actor.enterSec);
  const progress = Math.max(0, Math.min(1, (timeSec - state.actor.enterSec) / dur));

  // If this is a real video actor, Canvas2D renders only the mockup frame/shadow while
  // Remotion `<OffthreadVideo>` renders the frame-accurate video plate at exact Z-layer!
  const renderMediaContent = (cw: number, ch: number) => {
    // 1. Morph-ready sanitized SVG icon / brand mark path mode
    if (payload.mediaKind === 'svg' && entry?.svgPaths && entry.svgPaths.length > 0) {
      const morphPath =
        payload.morphStates && payload.morphStates.length > 0
          ? evalMorphSequence(payload.morphStates, entry.svgPaths[0], timeSec, cw, ch)
          : null;

      ctx.save();
      const fill = payload.fallbackColor ?? colorPalette?.primary ?? '#1B4332';
      const stroke = payload.fallbackAccent ?? colorPalette?.accent ?? fill;
      if (morphPath) {
        const isTrimmed = state.trimStart > 0.002 || state.trimEnd < 0.998;
        if (isTrimmed) {
          const seg = sampleTrimmedPath(morphPath, state.trimStart, state.trimEnd, state.trimOffset, 64);
          if (seg.points.length >= 2) {
            ctx.beginPath();
            ctx.moveTo(seg.points[0].x, seg.points[0].y);
            for (let i = 1; i < seg.points.length; i++) ctx.lineTo(seg.points[i].x, seg.points[i].y);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = Math.max(4, Math.min(cw, ch) * 0.045);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        } else {
          drawSvgPathOnCanvas(ctx, morphPath, { fill, stroke, strokeWidth: 2 });
        }
        ctx.restore();
        return;
      }

      // Draw all extracted SVG paths scaled cleanly inside target box
      const img = cache?.images.get(entry.sha256);
      if (img) {
        const iw = Number((img as HTMLImageElement).naturalWidth || img.width || cw);
        const ih = Number((img as HTMLImageElement).naturalHeight || img.height || ch);
        const rect = computeMediaFraming(iw, ih, cw, ch, edit, progress, 'contain');
        ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, rect.dx, rect.dy, rect.dw, rect.dh);
      } else {
        const scale = Math.min(cw, ch) / 220;
        ctx.scale(scale, scale);
        for (const d of entry.svgPaths) {
          drawSvgPathOnCanvas(ctx, d, { fill });
        }
      }
      ctx.restore();
      return;
    }

    // 2. Real raster/SVG decoded image from preloader cache
    const decoded = entry ? cache?.images.get(entry.sha256) : undefined;
    if (decoded) {
      const nw = Number((decoded as HTMLImageElement).naturalWidth || decoded.width || entry?.width || cw);
      const nh = Number((decoded as HTMLImageElement).naturalHeight || decoded.height || entry?.height || ch);
      const rect = computeMediaFraming(nw, nh, cw, ch, edit, progress, payload.fit ?? 'cover');

      const lut = resolveLutForSlot(edit?.lutAssetSlot, manifest, cache);
      const needsPixelPass = Boolean(
        (lut && (edit?.lutStrength ?? 0) > 0.001) ||
        hasActiveColorGrade(edit?.grade) ||
        edit?.chromaKey,
      );

      ctx.save();
      if (edit?.flipX || edit?.flipY) {
        ctx.scale(edit.flipX ? -1 : 1, edit.flipY ? -1 : 1);
      }

      if (needsPixelPass && typeof document !== 'undefined') {
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(cw));
        off.height = Math.max(1, Math.round(ch));
        const octx = off.getContext('2d');
        if (octx) {
          octx.drawImage(
            decoded,
            rect.sx,
            rect.sy,
            rect.sw,
            rect.sh,
            0,
            0,
            off.width,
            off.height,
          );
          applyPixelPassesToCanvas(octx, off.width, off.height, {
            lut,
            lutStrength: edit?.lutStrength ?? 1,
            grade: edit?.grade,
            chromaKey: edit?.chromaKey,
          });
          ctx.drawImage(off, -cw * 0.5, -ch * 0.5, cw, ch);
        }
      } else {
        ctx.drawImage(decoded, rect.sx, rect.sy, rect.sw, rect.sh, rect.dx, rect.dy, rect.dw, rect.dh);
      }

      // Per-clip vignette
      if (edit?.grade?.vignette && edit.grade.vignette > 0.01) {
        const vg = ctx.createRadialGradient(0, 0, Math.min(cw, ch) * 0.28, 0, 0, Math.max(cw, ch) * 0.72);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, edit.grade.vignette).toFixed(3)})`);
        ctx.fillStyle = vg;
        ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      }
      ctx.restore();
      return;
    }

    // 3. Video placeholder background (OffthreadVideo draws above in hybrid stack)
    if (payload.mediaKind === 'video' && entry) {
      ctx.fillStyle = 'rgba(12,17,28,0.18)';
      ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      return;
    }

    // 4. Stylized editorial fallback when optional slot is unresolved
    const g = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
    g.addColorStop(0, payload.fallbackColor ?? colorPalette?.surface ?? '#1E2942');
    g.addColorStop(1, payload.fallbackAccent ?? colorPalette?.primary ?? '#1B4332');
    ctx.fillStyle = g;
    ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
    if (payload.fallbackLabel) {
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = '600 24px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(payload.fallbackLabel, 0, 0);
    }
  };

  ctx.save();
  if (edit?.opacity !== undefined) ctx.globalAlpha *= edit.opacity;
  if (edit?.blendMode && edit.blendMode !== 'source-over') {
    ctx.globalCompositeOperation = edit.blendMode as GlobalCompositeOperation;
  }

  if (edit?.mockup) {
    const aperture = computeMockupAperture(edit.mockup.kind, state.w, state.h);
    drawMockupChrome(ctx, edit.mockup, state.w, state.h, aperture, () => {
      renderMediaContent(aperture.aw, aperture.ah);
    });
  } else {
    traceMaskShape(ctx, state.w, state.h, edit, payload.cornerRadius ?? 0);
    ctx.clip();
    renderMediaContent(state.w, state.h);
  }
  ctx.restore();
}

export function drawMediaGridActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  manifest: ResolvedAssetManifest | undefined,
  cache: MediaAssetCache | undefined,
  colorPalette?: Record<string, string>,
): void {
  const payload = state.actor.payload as MediaGridActorPayload;
  const boxes = computeMediaGridBoxes(payload.layout, state.w, state.h, payload.gapPx ?? 18);
  const wipeDur = Math.max(0.15, payload.wipeDurationSec ?? 0.75);
  const cornerR = payload.cornerRadius ?? 22;

  boxes.forEach((box, idx) => {
    const cell = payload.cells[idx];
    if (!cell) return;
    const delay = cell.wipeDelaySec ?? idx * 0.14;
    const rawT = (timeSec - state.actor.enterSec - delay) / wipeDur;
    const wipeProgress = Math.max(0, Math.min(1, rawT));
    if (wipeProgress <= 0.005) return;
    const eased = 1 - Math.pow(1 - wipeProgress, 3);

    ctx.save();
    ctx.translate(box.x, box.y);

    // Animated divider reveal wipe mask
    ctx.beginPath();
    ctx.roundRect(-box.w * 0.5, -box.h * 0.5, box.w * eased, box.h, cornerR);
    ctx.clip();

    if (payload.layout === 'pip' && idx === 1) {
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 24;
    }

    const fakeState: EvaluatedActorState = {
      ...state,
      w: box.w,
      h: box.h,
      actor: {
        ...state.actor,
        payload: {
          kind: 'media',
          assetSlot: cell.assetSlot,
          mediaKind: cell.mediaKind,
          fit: cell.edit?.fit ?? 'cover',
          cornerRadius: cornerR,
          fallbackLabel: cell.label,
          fallbackColor: cell.fallbackColor,
          fallbackAccent: cell.fallbackAccent,
          edit: cell.edit,
        },
      },
    };
    drawRealMediaActor(ctx, fakeState, timeSec, manifest, cache, colorPalette);

    // Crisp subtle border around cells
    if (payload.dividerColor) {
      ctx.strokeStyle = payload.dividerColor;
      ctx.lineWidth = payload.layout === 'pip' && idx === 1 ? 4 : 2;
      ctx.beginPath();
      ctx.roundRect(-box.w * 0.5, -box.h * 0.5, box.w, box.h, cornerR);
      ctx.stroke();
    }

    // Optional minimalist editorial label tag inside cell
    if (cell.label) {
      ctx.font = '600 18px Inter, system-ui, sans-serif';
      const tw = ctx.measureText(cell.label).width;
      const lx = -box.w * 0.5 + 18;
      const ly = box.h * 0.5 - 46;
      ctx.fillStyle = 'rgba(12,16,20,0.62)';
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw + 24, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.label, lx + 12, ly + 15);
    }

    ctx.restore();
  });
}

/**
 * Compute world-screen coordinates of a tracked media actor's focal point across zoom & Ken Burns.
 */
export function resolveTrackedFocalTarget(
  callout: CalloutActorPayload,
  actors: EvaluatedActorState[],
  timeSec: number,
): { targetScreenX: number; targetScreenY: number } | null {
  if (!callout.trackMediaActorId) return null;
  const mediaState = actors.find((a) => a.actor.id === callout.trackMediaActorId);
  if (!mediaState || mediaState.actor.payload.kind !== 'media') return null;

  const edit = mediaState.actor.payload.edit;
  const dur = Math.max(0.1, mediaState.actor.exitSec - mediaState.actor.enterSec);
  const t = Math.max(0, Math.min(1, (timeSec - mediaState.actor.enterSec) / dur));

  let fx = callout.trackFocalPoint?.x ?? edit?.focalPoint?.x ?? 0.5;
  let fy = callout.trackFocalPoint?.y ?? edit?.focalPoint?.y ?? 0.5;
  if (edit?.kenBurns) {
    const kb = edit.kenBurns;
    const e = kb.easing ? evaluateEasing(kb.easing, t) : t;
    fx = kb.fromX + (kb.toX - kb.fromX) * e;
    fy = kb.fromY + (kb.toY - kb.fromY) * e;
  }

  const localX = (fx - 0.5) * mediaState.w * mediaState.scaleX * mediaState.screenScale;
  const localY = (fy - 0.5) * mediaState.h * mediaState.scaleY * mediaState.screenScale;
  const rad = (mediaState.rotationDeg * Math.PI) / 180;
  return {
    targetScreenX: mediaState.screenX + localX * Math.cos(rad) - localY * Math.sin(rad),
    targetScreenY: mediaState.screenY + localX * Math.sin(rad) + localY * Math.cos(rad),
  };
}

/**
 * Draw kinetic safe-zone captions with optional active-word highlight synced to audio cues.
 */
export function drawKineticCaptionActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
): void {
  const payload = state.actor.payload as CaptionActorPayload;
  const fs = payload.fontSize ?? 32;
  const active = payload.cues?.length ? findActiveCaptionCue(payload.cues, timeSec) : null;
  const text = active ? active.cue.text : payload.text;
  if (!text) return;

  ctx.save();
  ctx.font = `600 ${fs}px ${payload.fontFamily}, system-ui, sans-serif`;
  const words = active?.cue.words ?? text.split(/\s+/).map((w) => ({ word: w, startSec: 0, endSec: 0 }));
  const spaceW = ctx.measureText(' ').width;
  const wordWidths = words.map((w) => ctx.measureText(w.word).width);
  const totalW = wordWidths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1);

  const bgAlpha = payload.bgOpacity ?? 0.68;
  ctx.fillStyle = payload.bgColor ?? '#0A0F1A';
  ctx.globalAlpha *= bgAlpha;
  ctx.beginPath();
  ctx.roundRect(-(totalW + 48) * 0.5, -(fs + 26) * 0.5, totalW + 48, fs + 26, 14);
  ctx.fill();
  ctx.globalAlpha = state.opacity;

  let cursorX = -totalW * 0.5;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const hiColor = payload.highlightColor ?? '#FDE68A';
  const baseColor = payload.color ?? '#FFFFFF';

  words.forEach((w, idx) => {
    const isCurrent = Boolean(payload.highlightActiveWord && active && idx === active.activeWordIndex);
    ctx.fillStyle = isCurrent ? hiColor : baseColor;
    ctx.fillText(w.word, cursorX, 1);
    cursorX += wordWidths[idx] + spaceW;
  });
  ctx.restore();
}
