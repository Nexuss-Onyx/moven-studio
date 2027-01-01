/**
 * Generic, data-driven scene renderer.
 *
 * Renders any compiled Moven program using ONLY the data in the bundle:
 * act titles/subtitles/roles/palette, program title/subtitle/author/palette,
 * and active voice cue text. No hardcoded demo stories, no brand names,
 * no preset timelines.
 */

import { clamp01, Easing, lerp, smoothstep } from '../math';
import type { CompiledMvnFile, MvnSceneAct } from '../mvn/schema';
import { STAGE_H, STAGE_W, traceRoundedRect } from './primitives';
import type { ActiveActInfo } from './renderer';

const W = STAGE_W;
const H = STAGE_H;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

function withAlpha(hex: string, a: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(255,255,255,${clamp01(a)})`;
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${clamp01(a)})`;
}

function activeVoiceText(bundle: CompiledMvnFile, t: number): string {
  const cue = bundle.program.voiceCues.find((c) => t >= c.start && t <= c.end);
  return cue?.text?.trim() ?? '';
}

function roleLayout(role: MvnSceneAct['role']): {
  titleY: number;
  subtitleY: number;
  align: CanvasTextAlign;
  anchorX: number;
  maxWidth: number;
  titleSize: number;
} {
  switch (role) {
    case 'hook':
      return { titleY: H * 0.46, subtitleY: H * 0.62, align: 'center', anchorX: W * 0.5, maxWidth: W * 0.72, titleSize: 92 };
    case 'resolve':
      return { titleY: H * 0.48, subtitleY: H * 0.62, align: 'center', anchorX: W * 0.5, maxWidth: W * 0.7, titleSize: 84 };
    case 'turn':
      return { titleY: H * 0.42, subtitleY: H * 0.58, align: 'left', anchorX: W * 0.12, maxWidth: W * 0.64, titleSize: 76 };
    case 'proof':
      return { titleY: H * 0.38, subtitleY: H * 0.54, align: 'left', anchorX: W * 0.12, maxWidth: W * 0.6, titleSize: 72 };
    default:
      return { titleY: H * 0.44, subtitleY: H * 0.6, align: 'left', anchorX: W * 0.12, maxWidth: W * 0.68, titleSize: 78 };
  }
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct | null,
  t: number,
  progress: number
): void {
  const pal = bundle.program.palette;
  const bg = act?.palette.bg || pal.cream || '#F7F5F0';
  const primary = act?.palette.primary || pal.emerald || '#38D962';
  const accent = act?.palette.accent || pal.amber || '#F5A623';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft stage light (deterministic, time-based drift)
  const driftX = W * (0.3 + 0.08 * Math.sin(t * 0.18));
  const driftY = H * (0.28 + 0.06 * Math.cos(t * 0.14));
  const glow = ctx.createRadialGradient(driftX, driftY, 40, driftX, driftY, W * 0.55);
  glow.addColorStop(0, withAlpha(primary, 0.16));
  glow.addColorStop(0.55, withAlpha(accent, 0.06));
  glow.addColorStop(1, withAlpha(bg, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle grid / structure lines for a designed, not-empty frame
  ctx.strokeStyle = withAlpha(act?.palette.ink || pal.ink || '#171816', 0.05);
  ctx.lineWidth = 1;
  for (let i = 1; i < 12; i++) {
    const x = (W / 12) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let j = 1; j < 7; j++) {
    const y = (H / 7) * j;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Progress rail
  const railX = W * 0.12;
  const railY = H * 0.86;
  const railW = W * 0.76;
  ctx.fillStyle = withAlpha(act?.palette.ink || pal.ink || '#171816', 0.08);
  traceRoundedRect(ctx, railX, railY, railW, 4, 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(primary, 0.75);
  traceRoundedRect(ctx, railX, railY, railW * clamp01(progress), 4, 2);
  ctx.fill();
}

function drawActContent(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  act: MvnSceneAct,
  progress: number,
  t: number
): void {
  const pal = bundle.program.palette;
  const ink = act.palette.ink || pal.ink || '#171816';
  const primary = act.palette.primary || pal.emerald || '#38D962';
  const accent = act.palette.accent || pal.amber || '#F5A623';
  const layout = roleLayout(act.role);

  const enter = Easing.cubicOut(clamp01(progress * 4));
  const fade = 1 - Easing.cubicIn(clamp01((progress - 0.88) / 0.12));
  const alpha = clamp01(enter * fade);
  const yShift = lerp(24, 0, enter);

  // Role / chapter label
  ctx.save();
  ctx.globalAlpha = alpha * 0.75;
  ctx.fillStyle = primary;
  ctx.font = '700 18px "Space Grotesk", "DM Sans", sans-serif';
  ctx.textAlign = layout.align;
  ctx.textBaseline = 'middle';
  ctx.fillText(act.role.toUpperCase(), layout.anchorX, layout.titleY - 72 + yShift);
  ctx.restore();

  // Act title (the main message on screen)
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ink;
  ctx.font = `700 ${layout.titleSize}px "Space Grotesk", "DM Sans", sans-serif`;
  ctx.textAlign = layout.align;
  ctx.textBaseline = 'middle';
  drawWrappedText(ctx, act.title || bundle.program.title, layout.anchorX, layout.titleY + yShift, layout.maxWidth, layout.titleSize * 1.08);
  ctx.restore();

  // Act subtitle / body
  const subtitle = (act.subtitle || '').trim();
  if (subtitle) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.86;
    ctx.fillStyle = ink;
    ctx.font = '400 34px "DM Sans", "Inter", sans-serif';
    ctx.textAlign = layout.align;
    ctx.textBaseline = 'middle';
    drawWrappedText(ctx, subtitle, layout.anchorX, layout.subtitleY + yShift, layout.maxWidth * 0.92, 44);
    ctx.restore();
  }

  // Simple motif block (data-driven geometry, no story props)
  const motifX = layout.align === 'center' ? W * 0.5 : W * 0.76;
  const motifY = layout.align === 'center' ? H * 0.26 : H * 0.46;
  const pulse = 1 + 0.03 * Math.sin(t * 1.4 + progress * Math.PI);
  ctx.save();
  ctx.globalAlpha = alpha * 0.9;
  ctx.translate(motifX, motifY);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = withAlpha(primary, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(accent, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 122, -Math.PI * 0.2, Math.PI * 1.1);
  ctx.stroke();
  ctx.fillStyle = withAlpha(primary, 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProgramChrome(ctx: CanvasRenderingContext2D, bundle: CompiledMvnFile, t: number): void {
  const pal = bundle.program.palette;
  const ink = pal.ink || '#171816';
  const primary = pal.emerald || '#38D962';

  // Top-left program title
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = ink;
  ctx.font = '600 18px "Space Grotesk", "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(bundle.program.title || 'Untitled film', 64, 40);
  ctx.restore();

  // Top-right time
  const total = Math.max(0.001, bundle.program.duration);
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60);
  const tmm = Math.floor(total / 60);
  const tss = Math.floor(total % 60);
  const stamp = `${mm}:${String(ss).padStart(2, '0')} / ${tmm}:${String(tss).padStart(2, '0')}`;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = ink;
  ctx.font = '500 16px "DM Sans", "Inter", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(stamp, W - 64, 42);
  ctx.restore();

  // Bottom-left author/subtitle small
  const byline = [bundle.program.subtitle, bundle.program.author].filter(Boolean).join(' · ');
  if (byline) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = ink;
    ctx.font = '400 16px "DM Sans", "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(byline, 64, H - 44);
    ctx.restore();
  }

  // Tiny brand mark: a simple aperture ring (Moven identity) — no text lockup, no demo name
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W - 72, H - 56, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - 72, H - 56, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawVoiceCaption(ctx: CanvasRenderingContext2D, bundle: CompiledMvnFile, t: number): void {
  const text = activeVoiceText(bundle, t);
  if (!text) return;
  const ink = bundle.program.palette.ink || '#171816';
  const bg = bundle.program.palette.cream || '#F7F5F0';
  const maxWidth = W * 0.72;
  ctx.save();
  ctx.font = '500 28px "DM Sans", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapLines(ctx, text, maxWidth);
  const lineH = 38;
  const boxH = lines.length * lineH + 24;
  const boxY = H - 148;
  ctx.fillStyle = withAlpha(bg, 0.82);
  traceRoundedRect(ctx, W * 0.14, boxY - boxH / 2, W * 0.72, boxH, 14);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.92;
  lines.forEach((line, i) => {
    const y = boxY - ((lines.length - 1) * lineH) / 2 + i * lineH;
    ctx.fillText(line, W * 0.5, y);
  });
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const lines = wrapLines(ctx, text, maxWidth);
  const totalH = (lines.length - 1) * lineHeight;
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y - totalH / 2 + i * lineHeight);
  });
}

function renderEmptyState(ctx: CanvasRenderingContext2D, bundle: CompiledMvnFile): void {
  const pal = bundle.program.palette;
  ctx.fillStyle = pal.cream || '#F7F5F0';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = pal.ink || '#171816';
  ctx.globalAlpha = 0.7;
  ctx.font = '600 42px "Space Grotesk", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bundle.program.title || 'No scenes yet', W / 2, H / 2 - 10);
  ctx.globalAlpha = 0.45;
  ctx.font = '400 24px "DM Sans", "Inter", sans-serif';
  ctx.fillText('Add acts to this film to render frames.', W / 2, H / 2 + 36);
  ctx.globalAlpha = 1;
}

export function renderGenericSceneFrame(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  t: number,
  activeInfo?: ActiveActInfo
): void {
  const acts = bundle.program.acts;
  if (!acts.length) {
    renderEmptyState(ctx, bundle);
    return;
  }

  const info = activeInfo ?? (() => {
    const clampedT = clamp(t, 0, bundle.program.duration);
    let actIndex = acts.findIndex((a) => clampedT >= a.start && clampedT <= a.end);
    if (actIndex === -1) actIndex = clampedT < acts[0].start ? 0 : acts.length - 1;
    const act = acts[actIndex];
    const progress = act
      ? clamp01((clampedT - act.start) / Math.max(0.001, act.end - act.start))
      : 0;
    return { act, progress, activeCount: 1 };
  })();

  const act = info.act ?? acts[0];
  drawBackground(ctx, bundle, act, t, info.progress);
  drawActContent(ctx, bundle, act, info.progress, t);
  drawProgramChrome(ctx, bundle, t);
  drawVoiceCaption(ctx, bundle, t);
}
