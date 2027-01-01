/**
 * MV2 Render Engine — Parametric Continuous World Environment Modules
 *
 * General-purpose visual building blocks (zero hardcoded demo brands!):
 *   - `sky_dome`          OkLab continuous dawn/dusk/night/day sky gradient + subtle sun/moon orb
 *   - `parallax_skyline`  Multi-tier architectural skyline with glowing lit windows
 *   - `room_frame`        Minimal architectural interior window frame & ceiling lamp fixture
 *   - `botanical_growth`  Procedural spline-grown vines with luminous unfolding blossoms
 *   - `ui_window`         Sleek frameless studio/product viewport shell
 *   - `focus_desk`        Minimal depth-plane desk silhouette with warm lamp bounce
 */

import { clamp01 } from '../math/curves';
import { generateBotanicalScaffold, sliceBranchByGrowth } from '../mv/physics/botanical';
import { mulberry32 } from '../mv/primitives/boil';
import { evalColorTrack, mixHexOkLab, withAlpha } from '../mv/primitives/colorOklab';
import { evalKeyframes } from '../mv/primitives/splines';
import { traceSquirclePath2D } from '../mv/vector/squircle';
import type { EnvironmentActorPayload, EvaluatedActorState, MvV2ColorSpace } from '../mv/v2/schema';

export function drawEnvironmentActor(
  ctx: CanvasRenderingContext2D,
  state: EvaluatedActorState,
  timeSec: number,
  colorSpace: MvV2ColorSpace
): void {
  const payload = state.actor.payload as EnvironmentActorPayload;
  const { w, h } = state;
  const hw = w * 0.5;
  const hh = h * 0.5;

  switch (payload.module) {
    case 'sky_dome': {
      const top = evalColorTrack(payload.skyTopTracks, timeSec, payload.primaryColor, colorSpace);
      const bot = evalColorTrack(
        payload.skyBottomTracks,
        timeSec,
        payload.secondaryColor ?? mixHexOkLab(top, '#FFFFFF', 0.14),
        colorSpace
      );
      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, top);
      grad.addColorStop(0.68, mixHexOkLab(top, bot, 0.58));
      grad.addColorStop(1, bot);
      ctx.fillStyle = grad;
      ctx.fillRect(-hw, -hh, w, h);

      // Subtle animated celestial orb arc when sunArcTrack is provided (kept upper-clean away from center titles)
      if (payload.sunArcTrack && payload.sunArcTrack.length > 0) {
        const sunU = evalKeyframes(payload.sunArcTrack, timeSec, 0.25, 'natural_cubic');
        const arcX = hw * 0.2 + sunU * hw * 0.42;
        const arcY = -hh * 0.34 - Math.sin(sunU * Math.PI) * hh * 0.14;
        const isNight = sunU > 0.32 && sunU < 0.72;
        const orbColor = isNight ? '#DCE7FF' : '#FFE4A3';
        const orbR = Math.min(w, h) * (isNight ? 0.028 : 0.042);
        const halo = ctx.createRadialGradient(arcX, arcY, orbR * 0.1, arcX, arcY, orbR * 3.8);
        halo.addColorStop(0, withAlpha(orbColor, isNight ? 0.38 : 0.5));
        halo.addColorStop(0.35, withAlpha(payload.accentColor ?? orbColor, isNight ? 0.1 : 0.2));
        halo.addColorStop(1, withAlpha(orbColor, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(arcX, arcY, orbR * 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = withAlpha(orbColor, isNight ? 0.85 : 0.92);
        ctx.beginPath();
        ctx.arc(arcX, arcY, orbR, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle atmospheric stars for darker skies
      const rng = mulberry32((payload.seed ?? 41) + 7);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 42; i++) {
        const sx = (rng() - 0.5) * w * 0.92;
        const sy = -hh * 0.92 + rng() * h * 0.52;
        const sr = 1 + rng() * 1.9;
        const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(timeSec * (1.2 + rng() * 1.8) + i));
        ctx.globalAlpha = state.opacity * tw * 0.48;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = state.opacity;
      break;
    }

    case 'parallax_skyline': {
      const rng = mulberry32(payload.seed ?? 88);
      const bCount = payload.buildingCount ?? 18;
      const litRatio = payload.litRatio ?? 0.36;
      const baseColor = payload.primaryColor;
      const winColor = payload.accentColor ?? '#FFE09E';

      const slotW = w / bCount;
      // Solid ground plinth so camera zoom-out/drift never shows a gap under buildings
      ctx.fillStyle = baseColor;
      ctx.fillRect(-hw - 120, hh - 8, w + 240, 260);
      for (let i = 0; i < bCount; i++) {
        const bw = slotW * (0.76 + rng() * 0.34);
        const bh = h * (0.34 + rng() * 0.58);
        const bx = -hw + i * slotW - (bw - slotW) * 0.3;
        const by = hh - bh;

        ctx.fillStyle = mixHexOkLab(baseColor, payload.secondaryColor ?? baseColor, (i % 3) * 0.12);
        ctx.fillRect(bx, by, bw, bh + 12);

        // Subtle roof rim catchlight
        ctx.fillStyle = withAlpha('#FFFFFF', 0.08);
        ctx.fillRect(bx, by, bw, 2.5);

        // Lit windows grid
        const cols = Math.max(2, Math.floor(bw / 22));
        const rows = Math.max(3, Math.floor(bh / 28));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const onSeed = rng();
            if (onSeed < litRatio) {
              const pulse = 0.72 + 0.28 * Math.sin(timeSec * 0.9 + i * 2 + r + c);
              ctx.fillStyle = withAlpha(winColor, 0.38 + pulse * 0.48);
              const wx = bx + 8 + c * ((bw - 16) / cols);
              const wy = by + 12 + r * ((bh - 24) / rows);
              ctx.fillRect(wx, wy, Math.max(5, bw / cols - 10), 10);
            }
          }
        }
      }
      break;
    }

    case 'room_frame': {
      const wallColor = payload.primaryColor;
      const trimColor = payload.secondaryColor ?? mixHexOkLab(wallColor, '#FFFFFF', 0.12);
      const lampOn = payload.lampOnTrack
        ? clamp01(evalKeyframes(payload.lampOnTrack, timeSec, 1, 'keyframed'))
        : 1;

      // Architectural recessed window cutout aesthetic: outer dark frame with translucent center
      ctx.fillStyle = wallColor;
      const frame = Math.min(w, h) * 0.12;
      ctx.fillRect(-hw, -hh, w, frame); // ceiling
      ctx.fillRect(-hw, hh - frame * 1.15, w, frame * 1.15); // floor/sill
      ctx.fillRect(-hw, -hh, frame * 1.35, h); // left wall
      ctx.fillRect(hw - frame * 1.35, -hh, frame * 1.35, h); // right wall

      // Window mullions
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(-hw + frame * 1.35, -hh + frame, w - frame * 2.7, h - frame * 2.15);
      ctx.beginPath();
      ctx.moveTo(0, -hh + frame);
      ctx.lineTo(0, hh - frame * 1.15);
      ctx.stroke();

      // Pendant ceiling lamp silhouette
      ctx.strokeStyle = mixHexOkLab(trimColor, '#FFFFFF', 0.25);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.34, -hh);
      ctx.lineTo(-hw * 0.34, -hh + frame * 1.85);
      ctx.stroke();

      traceSquirclePath2D(ctx, -hw * 0.34, -hh + frame * 2.02, 76, 36, 3, 28);
      ctx.fillStyle = mixHexOkLab(trimColor, '#FFFFFF', 0.15);
      ctx.fill();

      // Glowing bulb beneath shade
      if (lampOn > 0.05) {
        const bulb = ctx.createRadialGradient(-hw * 0.34, -hh + frame * 2.25, 2, -hw * 0.34, -hh + frame * 2.25, 42);
        bulb.addColorStop(0, withAlpha('#FFF3C4', 0.95 * lampOn));
        bulb.addColorStop(0.5, withAlpha(payload.accentColor ?? '#FFC168', 0.45 * lampOn));
        bulb.addColorStop(1, 'rgba(255,193,104,0)');
        ctx.fillStyle = bulb;
        ctx.beginPath();
        ctx.arc(-hw * 0.34, -hh + frame * 2.25, 42, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'botanical_growth': {
      const growth = payload.growthTrack
        ? clamp01(evalKeyframes(payload.growthTrack, timeSec, 0.85, 'keyframed'))
        : 0.85;
      const sc = generateBotanicalScaffold(0, hh * 0.46, w, h * 0.92, payload.seed ?? 707, 6);
      const stemColor = payload.primaryColor;
      const palette = [
        payload.accentColor ?? '#FF8FA3',
        payload.secondaryColor ?? '#FFD166',
        mixHexOkLab(payload.accentColor ?? '#63D2FF', '#FFFFFF', 0.25),
      ];

      // Draw growing vine branches with gentle breeze sway
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      sc.branches.forEach((br, bi) => {
        const pts = sliceBranchByGrowth(br, growth);
        if (pts.length < 2) return;
        const sway = Math.sin(timeSec * 1.1 + bi * 1.3) * 6;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const u = i / Math.max(1, pts.length - 1);
          ctx.lineTo(pts[i].x + sway * u, pts[i].y);
        }
        ctx.strokeStyle = stemColor;
        ctx.lineWidth = br.width;
        ctx.stroke();
      });

      // Draw glowing unfolding blossoms
      sc.blossoms.forEach((bl, i) => {
        const open = clamp01((growth - bl.openAt) / 0.22);
        if (open <= 0.02) return;
        const col = palette[bl.hueIndex % palette.length];
        const sway = Math.sin(timeSec * 1.2 + i) * 5;
        ctx.save();
        ctx.translate(bl.x + sway, bl.y);
        ctx.rotate(bl.rot + Math.sin(timeSec * 0.8 + i) * 0.08);
        ctx.scale(open, open);

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, bl.size * 2.1);
        glow.addColorStop(0, withAlpha(col, 0.48));
        glow.addColorStop(1, withAlpha(col, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, bl.size * 2.1, 0, Math.PI * 2);
        ctx.fill();

        for (let p = 0; p < bl.petalCount; p++) {
          const ang = (p / bl.petalCount) * Math.PI * 2;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(bl.size * 0.48, 0, bl.size * 0.46, bl.size * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#FFF9DB';
        ctx.beginPath();
        ctx.arc(0, 0, bl.size * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'ui_window': {
      const r = 28;
      const traceWindow = () => {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-hw, -hh, w, h, r);
        } else {
          ctx.moveTo(-hw + r, -hh);
          ctx.lineTo(hw - r, -hh);
          ctx.quadraticCurveTo(hw, -hh, hw, -hh + r);
          ctx.lineTo(hw, hh - r);
          ctx.quadraticCurveTo(hw, hh, hw - r, hh);
          ctx.lineTo(-hw + r, hh);
          ctx.quadraticCurveTo(-hw, hh, -hw, hh - r);
          ctx.lineTo(-hw, -hh + r);
          ctx.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
          ctx.closePath();
        }
      };

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 20;
      traceWindow();
      ctx.fillStyle = payload.primaryColor;
      ctx.fill();
      ctx.restore();

      traceWindow();
      ctx.strokeStyle = withAlpha(payload.secondaryColor ?? '#FFFFFF', 0.22);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle minimal header bar dots cleanly inside the rounded frame
      const topY = -hh + 30;
      const dotColors = ['#FF6B6B', '#FFD166', '#4ADE80'];
      dotColors.forEach((dc, i) => {
        ctx.fillStyle = withAlpha(dc, 0.9);
        ctx.beginPath();
        ctx.arc(-hw + 32 + i * 22, topY, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = withAlpha(payload.secondaryColor ?? '#FFFFFF', 0.14);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 2, -hh + 56);
      ctx.lineTo(hw - 2, -hh + 56);
      ctx.stroke();
      break;
    }

    case 'focus_desk': {
      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, mixHexOkLab(payload.primaryColor, payload.accentColor ?? '#FFFFFF', 0.12));
      grad.addColorStop(1, payload.primaryColor);
      ctx.fillStyle = grad;
      ctx.fillRect(-hw, -hh, w, h);
      ctx.fillStyle = withAlpha('#FFFFFF', 0.14);
      ctx.fillRect(-hw, -hh, w, 3);
      break;
    }
  }
}
