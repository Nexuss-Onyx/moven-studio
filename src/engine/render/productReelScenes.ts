/**
 * Secondary `.mvn` Film Renderers (Product Launch Reel & Logo Ident)
 * Branded strictly with Moven's own geometric optical aperture identity.
 */

import { Easing, SpringPresets, clamp01, lerp, mixHexOkLch, smoothstep, spring01 } from '../math';
import { STAGE_H, STAGE_W, drawMovenApertureMark, traceRoundedRect } from './primitives';

const BONE = '#F4F2EC';
const INK = '#121418';
const COBALT = '#2D6BFF';
const GOLD = '#FFB547';

export function renderMovenProductReel(ctx: CanvasRenderingContext2D, t: number): void {
  if (t < 4.5) {
    // Beat 1: High-tempo kinetic intro on warm bone alabaster
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    const pop = spring01(t - 0.1, SpringPresets.snappy);
    ctx.save();
    ctx.translate(STAGE_W * 0.5, STAGE_H * 0.44);
    ctx.scale(pop, pop);
    ctx.fillStyle = INK;
    ctx.font = '800 132px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MOVEN .MVN', 0, -24);
    ctx.fillStyle = COBALT;
    ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Autonomous Motion Design Engine', 0, 86);
    ctx.restore();

    drawMovenApertureMark(ctx, STAGE_W * 0.5, STAGE_H * 0.72, 58 * pop, t * 1.4, COBALT, GOLD, INK);
  } else if (t < 10.5) {
    // Beat 2: Analytical Math Showcase (Obsidian -> Cobalt OkLCH sweep)
    const local = t - 4.5;
    const bg = mixHexOkLch('#07090C', '#0C1736', smoothstep(0, 4, local));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    ctx.strokeStyle = 'rgba(124, 231, 255, 0.16)';
    ctx.lineWidth = 2;
    for (let x = 160; x < STAGE_W - 120; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, STAGE_H - 120);
      ctx.stroke();
    }

    ctx.strokeStyle = '#7CE7FF';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const prog = Easing.sleekOut(clamp01(local / 2.2));
    for (let i = 0; i <= 80; i++) {
      const u = (i / 80) * prog;
      const px = lerp(180, STAGE_W - 180, u);
      const py = STAGE_H * 0.58 - Math.sin(u * Math.PI * 2.5 + local * 1.4) * 190 * Math.sin(u * Math.PI);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = BONE;
    ctx.font = '800 88px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('O(n log n) Compile · O(1) Springs', STAGE_W * 0.5, 220);

    ctx.fillStyle = '#7CE7FF';
    ctx.font = '500 34px "JetBrains Mono", monospace';
    ctx.fillText('Gauss-Legendre · Thomas C² Splines · OkLCH · Spatial Hash', STAGE_W * 0.5, STAGE_H - 170);
  } else if (t < 14.5) {
    // Beat 3: Resolution Ladder (360p -> 8K Master)
    const local = t - 10.5;
    ctx.fillStyle = '#090C14';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    const tiers = ['360p', '480p', '720p', '1080p', '1440p 2K', '2160p 4K', '4320p 8K'];
    const cx = STAGE_W * 0.5;
    const cy = STAGE_H * 0.5;
    tiers.forEach((tier, i) => {
      const pop = spring01(local - i * 0.22, SpringPresets.snappy);
      const w = 240 + i * 215;
      const h = w * (9 / 16);
      ctx.save();
      ctx.globalAlpha = clamp01(pop) * 0.85;
      ctx.strokeStyle = i === tiers.length - 1 ? GOLD : 'rgba(244,242,236,0.28)';
      ctx.lineWidth = i === tiers.length - 1 ? 6 : 3;
      traceRoundedRect(ctx, cx - (w * pop) * 0.5, cy - (h * pop) * 0.5, w * pop, h * pop, 18);
      ctx.stroke();
      ctx.fillStyle = i === tiers.length - 1 ? GOLD : BONE;
      ctx.font = `700 ${20 + i * 3}px "JetBrains Mono", monospace`;
      ctx.fillText(tier, cx - (w * pop) * 0.5 + 16, cy - (h * pop) * 0.5 + 32);
      ctx.restore();
    });
  } else {
    // Beat 4: Clean Bone Resolve
    const local = t - 14.5;
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    const pop = spring01(local, SpringPresets.bouncy);
    drawMovenApertureMark(ctx, STAGE_W * 0.5 - 275, STAGE_H * 0.48, 68 * pop, t * 0.9, COBALT, GOLD, INK);
    ctx.fillStyle = INK;
    ctx.font = '800 96px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('moven', STAGE_W * 0.5 - 165, STAGE_H * 0.48);
    ctx.fillStyle = '#535B66';
    ctx.font = '600 30px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BUILT FOR AUTONOMOUS AGENTS', STAGE_W * 0.5, STAGE_H * 0.65);
  }
}

export function renderLogoIdent(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const pop = spring01(t - 0.15, SpringPresets.sleek);
  const morph = smoothstep(1.2, 2.0, t);
  const xOffset = lerp(0, -185, morph);

  drawMovenApertureMark(ctx, STAGE_W * 0.5 + xOffset, STAGE_H * 0.5, 92 * pop, t * 1.1, COBALT, GOLD, INK);

  if (morph > 0.05) {
    ctx.save();
    ctx.globalAlpha = morph;
    ctx.fillStyle = INK;
    ctx.font = '800 128px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('moven', STAGE_W * 0.5 - 52, STAGE_H * 0.5 + 4);
    ctx.restore();
  }
}
