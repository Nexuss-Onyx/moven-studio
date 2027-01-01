/**
 * Moven Stage 1 Data-Driven Render Plan Renderer
 *
 * Pure Canvas 2D frame renderer consuming ONLY `MotionRenderPlan` + `EvaluatedFrameState`.
 * - ZERO hardcoded demo films, brands, or story branches
 * - ZERO network calls, ZERO Date.now(), ZERO unseeded Math.random()
 * - Smart meaning-preserving word wrapping (never truncates words silently)
 * - Graceful visible fallback for unresolved image/video/overlay slots
 * - Full deterministic transition rendering (cut, crossfade, wipe, iris, camera/morph handoff)
 */

import { clamp01 } from '../math/curves';
import {
  evaluateRenderPlanFrame,
  type CompiledAssetEntry,
  type EvaluatedFrameState,
  type EvaluatedLayerState,
  type EvaluatedSceneFrame,
  type MotionRenderPlan,
  type MvBlendMode,
} from '../mv';
import { traceRoundedRect } from './primitives';

export interface RenderPlanOptions {
  showSafeZones?: boolean;
  /** Optional pre-loaded image map keyed by asset slot id or resolvedUri (used in Stage 2+) */
  imageCache?: Map<string, CanvasImageSource>;
  /** Override stage chrome visibility */
  showChrome?: boolean;
}

function hexToRgb(hex: string | undefined): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const clean = hex.trim();
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(clean);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

function withAlpha(hex: string | undefined, alpha: number): string {
  const rgb = hexToRgb(hex);
  const a = clamp01(alpha);
  if (!rgb) return `rgba(23, 25, 23, ${a})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

/** Deterministic PRNG for optional subtle surface grain (never unseeded Math.random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasCompositeForBlend(blend: MvBlendMode): GlobalCompositeOperation {
  switch (blend) {
    case 'multiply':
      return 'multiply';
    case 'screen':
      return 'screen';
    case 'overlay':
      return 'overlay';
    case 'soft-light':
      return 'soft-light';
    case 'hard-light':
      return 'hard-light';
    case 'darken':
      return 'darken';
    case 'lighten':
      return 'lighten';
    case 'normal':
    default:
      return 'source-over';
  }
}

/**
 * Meaning-preserving word wrapper.
 * Wraps cleanly at word boundaries; if text exceeds `maxLines`, shrinks font size
 * progressively down to 68% so meaning is never silently dropped or truncated.
 */
export function fitWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number,
  fontWeight: number,
  fontFamily: string,
  maxLines = 3
): { lines: string[]; fontSize: number } {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return { lines: [], fontSize };
  const words = clean.split(' ').filter(Boolean);

  const wrapAtSize = (size: number): string[] => {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  let size = fontSize;
  const minSize = Math.max(14, Math.round(fontSize * 0.62));
  let lines = wrapAtSize(size);
  while (lines.length > maxLines && size > minSize) {
    size = Math.max(minSize, Math.round(size * 0.9));
    lines = wrapAtSize(size);
  }
  return { lines, fontSize: size };
}

function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  layer: EvaluatedLayerState,
  stageW: number,
  stageH: number
): void {
  const s = layer.shapeStyle;
  if (!s) return;
  const x = layer.x;
  const y = layer.y;
  const w = layer.w;
  const h = layer.h;
  const cx = layer.centerX;
  const cy = layer.centerY;

  switch (s.shape) {
    case 'rect':
      if (s.fill) {
        ctx.fillStyle = withAlpha(s.fill, s.fillOpacity ?? 1);
        ctx.fillRect(x, y, w, h);
      }
      if (s.stroke && (s.strokeWidth ?? 0) > 0) {
        ctx.strokeStyle = withAlpha(s.stroke, s.strokeOpacity ?? 1);
        ctx.lineWidth = s.strokeWidth ?? 1;
        ctx.strokeRect(x, y, w, h);
      }
      break;

    case 'rounded_rect': {
      const r = s.cornerRadius ?? Math.min(w, h) * 0.12;
      traceRoundedRect(ctx, x, y, w, h, r);
      if (s.fill) {
        ctx.fillStyle = withAlpha(s.fill, s.fillOpacity ?? 1);
        ctx.fill();
      }
      if (s.stroke && (s.strokeWidth ?? 0) > 0) {
        ctx.strokeStyle = withAlpha(s.stroke, s.strokeOpacity ?? 1);
        ctx.lineWidth = s.strokeWidth ?? 1;
        ctx.stroke();
      }
      break;
    }

    case 'circle':
    case 'ellipse': {
      const rx = w * 0.5;
      const ry = h * 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      if (s.fill) {
        ctx.fillStyle = withAlpha(s.fill, s.fillOpacity ?? 1);
        ctx.fill();
      }
      if (s.stroke && (s.strokeWidth ?? 0) > 0) {
        ctx.strokeStyle = withAlpha(s.stroke, s.strokeOpacity ?? 1);
        ctx.lineWidth = s.strokeWidth ?? 2;
        ctx.stroke();
      }
      break;
    }

    case 'ring': {
      const radius = Math.min(w, h) * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, radius), 0, Math.PI * 2);
      ctx.strokeStyle = withAlpha(s.stroke ?? s.fill, s.strokeOpacity ?? 0.65);
      ctx.lineWidth = s.strokeWidth ?? 3;
      ctx.stroke();
      break;
    }

    case 'arc': {
      const radius = Math.min(w, h) * 0.5;
      const a0 = s.startAngle ?? -Math.PI * 0.5;
      const a1 = s.endAngle ?? a0 + Math.PI * 2 * clamp01(layer.progress);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, radius), a0, a1);
      ctx.strokeStyle = withAlpha(s.stroke ?? s.fill, s.strokeOpacity ?? 0.9);
      ctx.lineWidth = s.strokeWidth ?? 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'line': {
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x + w, cy);
      ctx.strokeStyle = withAlpha(s.stroke ?? s.fill, s.strokeOpacity ?? 0.8);
      ctx.lineWidth = s.strokeWidth ?? 2;
      ctx.stroke();
      break;
    }

    case 'glow': {
      const radius = Math.max(w, h) * 0.58;
      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(40, radius));
      grad.addColorStop(0, withAlpha(s.fill ?? '#1A5C45', s.fillOpacity ?? 0.2));
      grad.addColorStop(0.55, withAlpha(s.secondaryColor ?? s.fill ?? '#C98A2E', (s.fillOpacity ?? 0.2) * 0.42));
      grad.addColorStop(1, withAlpha(s.fill ?? '#1A5C45', 0));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, stageW, stageH);
      break;
    }

    case 'grid': {
      const cols = Math.max(2, Math.min(32, s.columns ?? 12));
      const rows = Math.max(2, Math.min(24, s.rows ?? 7));
      ctx.strokeStyle = withAlpha(s.stroke ?? '#171917', s.strokeOpacity ?? 0.05);
      ctx.lineWidth = s.strokeWidth ?? 1;
      for (let i = 1; i < cols; i++) {
        const gx = x + (w / cols) * i;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const gy = y + (h / rows) * j;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }
      break;
    }

    case 'progress_rail': {
      const r = s.cornerRadius ?? Math.max(2, h * 0.5);
      ctx.fillStyle = withAlpha(s.stroke ?? '#171917', s.strokeOpacity ?? 0.12);
      traceRoundedRect(ctx, x, y, w, Math.max(3, h), r);
      ctx.fill();
      const fillW = Math.max(0, w * clamp01(layer.progress));
      if (fillW > 1) {
        ctx.fillStyle = withAlpha(s.fill ?? '#1A5C45', s.fillOpacity ?? 0.9);
        traceRoundedRect(ctx, x, y, fillW, Math.max(3, h), r);
        ctx.fill();
      }
      break;
    }

    case 'aperture': {
      const r = Math.min(w, h) * 0.44;
      const primary = s.stroke ?? '#1A5C45';
      const secondary = s.secondaryColor ?? '#C98A2E';
      // Outer hairline ring
      ctx.strokeStyle = withAlpha(primary, 0.25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      // Three swept optical arc blades
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(3, r * 0.08);
      for (let i = 0; i < 3; i++) {
        const start = (i * Math.PI * 2) / 3;
        ctx.strokeStyle = i === 1 ? withAlpha(secondary, 0.78) : withAlpha(primary, 0.85);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.72, start, start + Math.PI * 0.42);
        ctx.stroke();
      }
      // Subtle translucent inner disc
      ctx.fillStyle = withAlpha(primary, 0.12);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      // Focal core dot
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

function drawTextLayer(ctx: CanvasRenderingContext2D, layer: EvaluatedLayerState): void {
  const rawText = (layer.text ?? '').trim();
  if (!rawText) return;
  const st = layer.textStyle ?? {};
  const text = st.uppercase ? rawText.toUpperCase() : rawText;
  const fontFamily = st.fontFamily ?? '"Space Grotesk", "DM Sans", sans-serif';
  const fontWeight = st.fontWeight ?? 600;
  const baseSize = st.fontSize ?? 48;
  const lineHeightMult = st.lineHeight ?? 1.15;
  const maxLines = st.maxLines ?? 3;
  const align = st.align ?? 'left';

  const padX = st.paddingX ?? 0;
  const padY = st.paddingY ?? 0;
  const contentMaxW = Math.max(60, layer.w - padX * 2);

  const fitted = fitWrappedText(ctx, text, contentMaxW, baseSize, fontWeight, fontFamily, maxLines);
  const lineH = fitted.fontSize * lineHeightMult;
  const blockH = fitted.lines.length * lineH;

  if (st.backgroundColor && (st.backgroundOpacity ?? 0.9) > 0.01) {
    const bgH = blockH + padY * 2;
    const bgY = layer.centerY - bgH * 0.5;
    traceRoundedRect(ctx, layer.x, bgY, layer.w, bgH, st.backgroundRadius ?? 12);
    ctx.fillStyle = withAlpha(st.backgroundColor, st.backgroundOpacity ?? 0.9);
    ctx.fill();
  }

  ctx.font = `${fontWeight} ${fitted.fontSize}px ${fontFamily}`;
  ctx.fillStyle = st.color ?? '#171917';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const anchorX =
    align === 'center' ? layer.centerX : align === 'right' ? layer.x + layer.w - padX : layer.x + padX;
  const firstY = layer.centerY - ((fitted.lines.length - 1) * lineH) * 0.5;

  // Apply letterSpacing only if browser canvas supports it cleanly
  if (typeof st.letterSpacing === 'number' && 'letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${st.letterSpacing}px`;
  }

  fitted.lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, firstY + idx * lineH);
  });

  if (typeof st.letterSpacing === 'number' && 'letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  }
}

/**
 * Architectural fallback visual frame for unresolved image/video/overlay asset slots.
 * Clearly communicates intent and kind without crashing or showing broken imagery.
 */
function drawAssetSlotFallback(
  ctx: CanvasRenderingContext2D,
  layer: EvaluatedLayerState,
  asset: CompiledAssetEntry | undefined,
  scene: EvaluatedSceneFrame
): void {
  const mode = asset?.fallback.mode ?? 'procedural_frame';
  if (mode === 'hide') return;

  const x = layer.x;
  const y = layer.y;
  const w = layer.w;
  const h = layer.h;
  const r = Math.min(20, Math.min(w, h) * 0.08);
  const darkScene = scene.role === 'turn' || scene.role === 'climax';
  const baseColor = asset?.fallback.color ?? (darkScene ? '#141B2D' : '#EAE6DD');
  const accentColor = asset?.fallback.secondaryColor ?? scene.palette.primary;
  const ink = darkScene ? '#E6ECF5' : scene.palette.ink;

  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();

  if (mode === 'solid_color') {
    ctx.fillStyle = baseColor;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }

  // Subtle diagonal tonal gradient
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, withAlpha(baseColor, 0.92));
  grad.addColorStop(1, withAlpha(accentColor, darkScene ? 0.24 : 0.14));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Fine architectural diagonal hatch (deterministic, subtle)
  ctx.strokeStyle = withAlpha(ink, darkScene ? 0.07 : 0.055);
  ctx.lineWidth = 1.2;
  const step = 28;
  for (let d = -h; d < w + h; d += step) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h, y + h);
    ctx.stroke();
  }

  // Inner concentric lens ring motif
  const ringR = Math.min(w, h) * 0.18;
  ctx.strokeStyle = withAlpha(accentColor, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(layer.centerX, layer.centerY - 14, Math.max(16, ringR), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = withAlpha(accentColor, 0.72);
  ctx.beginPath();
  ctx.arc(layer.centerX, layer.centerY - 14, Math.max(4, ringR * 0.2), 0, Math.PI * 2);
  ctx.fill();

  // Slot kind & query label (clean, compact, readable)
  const kindLabel = (asset?.kind ?? layer.kind).toUpperCase();
  const slotText = (asset?.fallback.label || asset?.query || layer.id).trim();
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillStyle = withAlpha(accentColor, 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SLOT · ${kindLabel}`, layer.centerX, layer.centerY + Math.max(22, ringR + 14));

  if (h >= 160 && w >= 200) {
    const fitted = fitWrappedText(
      ctx,
      slotText,
      Math.max(100, w - 56),
      15,
      500,
      '"DM Sans", "Inter", sans-serif',
      2
    );
    ctx.font = `500 ${fitted.fontSize}px "DM Sans", "Inter", sans-serif`;
    ctx.fillStyle = withAlpha(ink, 0.72);
    fitted.lines.forEach((line, i) => {
      ctx.fillText(line, layer.centerX, layer.centerY + Math.max(48, ringR + 38) + i * 20);
    });
  }
  ctx.restore();

  // Crisp outer frame border
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = withAlpha(ink, darkScene ? 0.22 : 0.16);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawMediaLayer(
  ctx: CanvasRenderingContext2D,
  layer: EvaluatedLayerState,
  scene: EvaluatedSceneFrame,
  imageCache?: Map<string, CanvasImageSource>
): void {
  const asset = layer.asset;
  const img =
    imageCache && asset
      ? imageCache.get(asset.id) ?? (asset.resolvedUri ? imageCache.get(asset.resolvedUri) : undefined)
      : undefined;

  if (img && asset?.status === 'resolved') {
    ctx.save();
    traceRoundedRect(ctx, layer.x, layer.y, layer.w, layer.h, 16);
    ctx.clip();
    ctx.drawImage(img, layer.x, layer.y, layer.w, layer.h);
    ctx.restore();
    return;
  }

  // Safe visible fallback (never crash on missing/unresolved media)
  drawAssetSlotFallback(ctx, layer, asset, scene);
}

function drawLayerRecursive(
  ctx: CanvasRenderingContext2D,
  layer: EvaluatedLayerState,
  scene: EvaluatedSceneFrame,
  stageW: number,
  stageH: number,
  opts?: RenderPlanOptions
): void {
  if (!layer.visible || layer.opacity <= 0.001) return;

  ctx.save();
  ctx.globalAlpha *= layer.opacity;
  ctx.globalCompositeOperation = canvasCompositeForBlend(layer.blend);

  // Apply transform around anchor origin
  ctx.translate(layer.originX, layer.originY);
  if (Math.abs(layer.rotationDeg) > 0.001) {
    ctx.rotate((layer.rotationDeg * Math.PI) / 180);
  }
  if (Math.abs(layer.scaleX - 1) > 0.0005 || Math.abs(layer.scaleY - 1) > 0.0005) {
    ctx.scale(layer.scaleX, layer.scaleY);
  }
  ctx.translate(-layer.originX, -layer.originY);

  if (layer.blur > 0.1 && 'filter' in ctx) {
    ctx.filter = `blur(${layer.blur.toFixed(1)}px)`;
  }

  switch (layer.kind) {
    case 'shape':
      drawShapeLayer(ctx, layer, stageW, stageH);
      break;
    case 'text':
    case 'caption':
      drawTextLayer(ctx, layer);
      break;
    case 'image':
    case 'video':
    case 'overlay':
      drawMediaLayer(ctx, layer, scene, opts?.imageCache);
      break;
    case 'group':
      for (const child of layer.children) {
        drawLayerRecursive(ctx, child, scene, stageW, stageH, opts);
      }
      break;
  }

  ctx.restore();
}

function drawSingleScene(
  ctx: CanvasRenderingContext2D,
  scene: EvaluatedSceneFrame,
  stageW: number,
  stageH: number,
  opts?: RenderPlanOptions
): void {
  ctx.save();
  // Base scene fill
  ctx.fillStyle = scene.backgroundColor;
  ctx.fillRect(0, 0, stageW, stageH);

  // Deterministic camera transform around focal point
  const fx = scene.camera.focusX * stageW;
  const fy = scene.camera.focusY * stageH;
  ctx.translate(fx + scene.camera.x, fy + scene.camera.y);
  if (Math.abs(scene.camera.rotationDeg) > 0.001) {
    ctx.rotate((scene.camera.rotationDeg * Math.PI) / 180);
  }
  if (Math.abs(scene.camera.zoom - 1) > 0.0005) {
    ctx.scale(scene.camera.zoom, scene.camera.zoom);
  }
  ctx.translate(-fx, -fy);

  for (const layer of scene.layers) {
    drawLayerRecursive(ctx, layer, scene, stageW, stageH, opts);
  }
  ctx.restore();
}

function drawProgramChrome(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlan,
  state: EvaluatedFrameState
): void {
  const darkScene = state.activeScene?.role === 'turn' || state.activeScene?.role === 'climax';
  const ink = darkScene ? '#F6F4EF' : plan.style.palette.ink;
  const accent = plan.style.palette.primary;
  const W = plan.stageWidth;
  const H = plan.stageHeight;

  // Top-left title
  ctx.save();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = ink;
  ctx.font = `600 18px ${plan.style.typography.displayFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(plan.title || 'Untitled film', 56, 36);
  ctx.restore();

  // Top-right timecode
  const cur = state.clampedTimeSec;
  const dur = Math.max(0.001, plan.duration);
  const stamp = `${Math.floor(cur / 60)}:${String(Math.floor(cur % 60)).padStart(2, '0')} / ${Math.floor(dur / 60)}:${String(Math.floor(dur % 60)).padStart(2, '0')}`;
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = ink;
  ctx.font = `500 15px ${plan.style.typography.monoFont || '"JetBrains Mono", monospace'}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(stamp, W - 56, 38);
  ctx.restore();

  // Bottom-left subtle byline
  const byline = [plan.subtitle, plan.author].filter(Boolean).join(' · ');
  if (byline) {
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = ink;
    ctx.font = `400 15px ${plan.style.typography.bodyFont}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(byline, 56, H - 30);
    ctx.restore();
  }

  // Minimal Moven aperture mark
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W - 64, H - 40, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - 64, H - 40, 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawActiveCaption(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlan,
  state: EvaluatedFrameState
): void {
  const cap = state.activeCaption;
  if (!cap || !cap.text.trim()) return;

  const W = plan.stageWidth;
  const H = plan.stageHeight;
  const darkScene = state.activeScene?.role === 'turn' || state.activeScene?.role === 'climax';
  const boxColor = darkScene ? '#0B0E14' : plan.style.palette.bg;
  const textColor = darkScene ? '#F6F4EF' : plan.style.palette.ink;

  const maxBoxW = W * 0.78;
  const padX = 28;
  const padY = 14;
  const fitted = fitWrappedText(
    ctx,
    cap.text,
    maxBoxW - padX * 2,
    Math.round(Math.min(30, W * 0.017 + 4)),
    500,
    plan.style.typography.bodyFont,
    2
  );
  const lineH = Math.round(fitted.fontSize * 1.32);
  const boxH = fitted.lines.length * lineH + padY * 2;
  const boxY = H - Math.max(134, H * 0.132) - boxH * 0.5;

  ctx.save();
  traceRoundedRect(ctx, (W - maxBoxW) * 0.5, boxY, maxBoxW, boxH, 14);
  ctx.fillStyle = withAlpha(boxColor, darkScene ? 0.78 : 0.88);
  ctx.fill();
  ctx.strokeStyle = withAlpha(textColor, 0.12);
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `500 ${fitted.fontSize}px ${plan.style.typography.bodyFont}`;
  ctx.fillStyle = withAlpha(textColor, 0.94);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitted.lines.forEach((line, idx) => {
    const y = boxY + padY + lineH * (idx + 0.5);
    ctx.fillText(line, W * 0.5, y);
  });
  ctx.restore();
}

function drawDeterministicGrain(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlan,
  frameIndex: number
): void {
  const amount = plan.style.grainAmount ?? 0;
  if (amount <= 0.002) return;
  const rand = mulberry32(plan.seed ^ (frameIndex * 2654435761));
  const count = 90;
  ctx.save();
  ctx.globalAlpha = Math.min(0.1, amount);
  for (let i = 0; i < count; i++) {
    const x = rand() * plan.stageWidth;
    const y = rand() * plan.stageHeight;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? '#FFFFFF' : '#000000';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

/**
 * Render an evaluated `MotionRenderPlan` frame onto `ctx` at logical stage size.
 */
export function renderEvaluatedPlanFrame(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlan,
  state: EvaluatedFrameState,
  opts?: RenderPlanOptions
): void {
  const W = plan.stageWidth;
  const H = plan.stageHeight;
  const tr = state.transition;

  if (!state.activeScene) {
    ctx.fillStyle = plan.style.palette.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = plan.style.palette.ink;
    ctx.font = `600 42px ${plan.style.typography.displayFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plan.title || 'Empty film', W * 0.5, H * 0.5);
    return;
  }

  // 1. Outgoing scene during active transition
  if (tr.active && state.outgoingScene && tr.outgoingAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha = clamp01(tr.outgoingAlpha);
    const ox = tr.outgoingOffsetX * W;
    const oy = tr.outgoingOffsetY * H;
    ctx.translate(W * 0.5 + ox, H * 0.5 + oy);
    ctx.scale(tr.outgoingScale, tr.outgoingScale);
    ctx.translate(-W * 0.5, -H * 0.5);
    drawSingleScene(ctx, state.outgoingScene, W, H, opts);
    ctx.restore();
  }

  // 2. Incoming/active scene with optional deterministic clip mask
  ctx.save();
  ctx.globalAlpha = tr.active ? clamp01(tr.incomingAlpha) : 1;

  if (tr.active && tr.clipKind !== 'none') {
    ctx.beginPath();
    const p = clamp01(tr.clipAmount);
    if (tr.clipKind === 'wipe_left') {
      ctx.rect(0, 0, W * p, H);
    } else if (tr.clipKind === 'wipe_right') {
      ctx.rect(W * (1 - p), 0, W * p, H);
    } else if (tr.clipKind === 'wipe_up') {
      ctx.rect(0, H * (1 - p), W, H * p);
    } else if (tr.clipKind === 'wipe_down') {
      ctx.rect(0, 0, W, H * p);
    } else if (tr.clipKind === 'iris') {
      const maxR = Math.hypot(W * 0.5, H * 0.5) * 1.05;
      ctx.arc(W * 0.5, H * 0.5, Math.max(0, maxR * p), 0, Math.PI * 2);
    }
    ctx.clip();
  }

  if (tr.active) {
    const ix = tr.incomingOffsetX * W;
    const iy = tr.incomingOffsetY * H;
    ctx.translate(W * 0.5 + ix, H * 0.5 + iy);
    ctx.scale(tr.incomingScale, tr.incomingScale);
    ctx.translate(-W * 0.5, -H * 0.5);
  }

  drawSingleScene(ctx, state.activeScene, W, H, opts);
  ctx.restore();

  // 3. Optional transition tint bloom (hard_obsidian / sunrise_bloom)
  if (tr.active && tr.tintAlpha > 0.005 && tr.tintColor) {
    ctx.save();
    ctx.fillStyle = withAlpha(tr.tintColor, tr.tintAlpha);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 4. Deterministic subtle film grain
  drawDeterministicGrain(ctx, plan, state.frameIndex);

  // 5. Program chrome & active captions
  if (opts?.showChrome ?? plan.style.showChrome ?? true) {
    drawProgramChrome(ctx, plan, state);
  }
  drawActiveCaption(ctx, plan, state);
}

/**
 * Pure convenience entrypoint: evaluates `plan` at `timeSec` and draws it onto `ctx`.
 */
export function renderPlanAtTime(
  ctx: CanvasRenderingContext2D,
  plan: MotionRenderPlan,
  timeSec: number,
  opts?: RenderPlanOptions
): EvaluatedFrameState {
  const state = evaluateRenderPlanFrame(plan, timeSec);
  renderEvaluatedPlanFrame(ctx, plan, state, opts);
  return state;
}
