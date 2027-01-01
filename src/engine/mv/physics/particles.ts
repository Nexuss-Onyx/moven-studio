/**
 * MV2 Physics — Deterministic Pre-Baked Particle Emitters (`1/120 s` fixed dt)
 *
 * Pre-simulates every particle from birth to death with seeded PRNG and
 * stores 30 Hz samples so random cold seeks and sequential playback produce
 * bit-identical particle states in O(1) lookup time.
 */

import { clamp01 } from '../../math/curves';
import { mulberry32 } from '../primitives/boil';
import type { BakedEmitter, BakedParticle, MvV2ParticleEmitter } from '../v2/schema';
import { applyDeflectors } from './deflect';

const DEFAULT_ICONS: Array<BakedParticle['icon']> = ['dot', 'spark', 'heart', 'pause', 'flower', 'star'];

export function bakeParticleEmitter(
  emitter: MvV2ParticleEmitter,
  sampleRateHz = 30
): BakedEmitter {
  const rng = mulberry32(emitter.seed || 42);
  const fixedDt = 1 / 120;
  const subStepsPerSample = Math.max(1, Math.round(120 / sampleRateHz));
  const duration = Math.max(0.1, emitter.endSec - emitter.startSec);
  const iconPool = emitter.icons && emitter.icons.length > 0 ? emitter.icons : DEFAULT_ICONS;
  const colors = emitter.colors.length > 0 ? emitter.colors : ['#FFFFFF'];

  const particles: BakedParticle[] = [];

  for (let i = 0; i < emitter.count; i++) {
    const birthFrac = emitter.preset === 'burst' || emitter.preset === 'sparks' ? rng() * 0.14 : rng();
    const bornAt = emitter.startSec + birthFrac * duration;
    const lifeSec =
      emitter.lifeSec ??
      (emitter.preset === 'pollen'
        ? 4.5 + rng() * 2.5
        : emitter.preset === 'bubbles'
          ? 2.2 + rng() * 1.6
          : emitter.preset === 'blossom'
            ? 3.0 + rng() * 1.4
            : 1.4 + rng() * 0.9);

    const spreadX = emitter.spreadX ?? (emitter.preset === 'pollen' ? 1400 : 120);
    const spreadY = emitter.spreadY ?? (emitter.preset === 'pollen' ? 800 : 80);

    let x = emitter.originX + (rng() - 0.5) * spreadX;
    let y = emitter.originY + (rng() - 0.5) * spreadY;
    if (emitter.vineOrigin) {
      const ang = -Math.PI * 0.5 + (rng() - 0.5) * Math.PI * 1.3;
      x = emitter.vineOrigin.x + Math.cos(ang) * emitter.vineOrigin.radiusX * (0.4 + rng() * 0.7);
      y = emitter.vineOrigin.y + Math.sin(ang) * emitter.vineOrigin.radiusY * (0.4 + rng() * 0.7);
    }

    const angle =
      emitter.preset === 'bubbles'
        ? -Math.PI * 0.5 + (rng() - 0.5) * 0.85
        : emitter.preset === 'pollen'
          ? rng() * Math.PI * 2
          : -Math.PI * 0.5 + (rng() - 0.5) * Math.PI * 1.7;

    const sMin = emitter.speedMin ?? (emitter.preset === 'pollen' ? 18 : emitter.preset === 'blossom' ? 24 : 180);
    const sMax = emitter.speedMax ?? (emitter.preset === 'pollen' ? 56 : emitter.preset === 'blossom' ? 90 : 480);
    const speed = sMin + rng() * (sMax - sMin);

    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;
    let rot = (rng() - 0.5) * 0.8;
    let vrot = (rng() - 0.5) * (emitter.preset === 'pollen' ? 0.5 : 4.2);

    const gravityY =
      emitter.gravityY ??
      (emitter.preset === 'bubbles'
        ? -85
        : emitter.preset === 'pollen'
          ? -10
          : emitter.preset === 'blossom'
            ? 24
            : 290);
    const drag = emitter.drag ?? (emitter.preset === 'pollen' ? 0.992 : 0.978);

    const sizeMin = emitter.sizeMin ?? (emitter.preset === 'pollen' ? 4 : emitter.preset === 'bubbles' ? 22 : 10);
    const sizeMax = emitter.sizeMax ?? (emitter.preset === 'pollen' ? 11 : emitter.preset === 'bubbles' ? 46 : 26);
    const size = sizeMin + rng() * (sizeMax - sizeMin);
    const color = colors[Math.floor(rng() * colors.length)];
    const icon = iconPool[Math.floor(rng() * iconPool.length)];

    const sampleCount = Math.max(2, Math.ceil(lifeSec * sampleRateHz) + 1);
    const samples: BakedParticle['samples'] = [];

    for (let s = 0; s < sampleCount; s++) {
      const localT = s / sampleRateHz;
      const worldT = bornAt + localT;
      const lifeU = clamp01(localT / lifeSec);
      const fadeIn = clamp01(lifeU * 5);
      const fadeOut = clamp01((1 - lifeU) * 3.2);
      const scale =
        emitter.preset === 'blossom'
          ? Math.min(1, lifeU * 3.5) * (0.9 + 0.1 * Math.sin(localT * 3 + i))
          : 0.72 + 0.28 * Math.sin(fadeIn * Math.PI * 0.5);
      const alpha = fadeIn * fadeOut;

      samples.push({ x, y, rot, scale, alpha });

      // Integrate forward `subStepsPerSample` fixed physics substeps
      for (let k = 0; k < subStepsPerSample; k++) {
        const subT = worldT + k * fixedDt;
        const def = applyDeflectors(x, y, vx, vy, vrot, subT, fixedDt, emitter.deflectors);
        vx = def.vx;
        vy = def.vy;
        vrot = def.vrot;

        if (emitter.preset === 'pollen' || emitter.preset === 'bubbles') {
          vx += Math.sin(subT * 2.1 + i) * 38 * fixedDt;
        }
        vy += gravityY * fixedDt;
        vx *= drag;
        vy *= drag;
        x += vx * fixedDt;
        y += vy * fixedDt;
        rot += vrot * fixedDt;
      }
    }

    particles.push({ id: i, bornAt, lifeSec, color, icon, size, samples });
  }

  return {
    id: emitter.id,
    preset: emitter.preset,
    sampleRateHz,
    startSec: emitter.startSec,
    endSec: emitter.endSec,
    particles,
  };
}

export interface EvaluatedParticle {
  id: number;
  x: number;
  y: number;
  rot: number;
  scale: number;
  alpha: number;
  color: string;
  size: number;
  icon: BakedParticle['icon'];
}

/**
 * O(1)-per-particle cold-seek sampler with linear interpolation between baked steps.
 */
export function sampleBakedEmitter(emitter: BakedEmitter, timeSec: number): EvaluatedParticle[] {
  const out: EvaluatedParticle[] = [];
  for (const p of emitter.particles) {
    const dt = timeSec - p.bornAt;
    if (dt < 0 || dt > p.lifeSec) continue;
    const f = dt * emitter.sampleRateHz;
    const i0 = Math.max(0, Math.min(p.samples.length - 1, Math.floor(f)));
    const i1 = Math.min(p.samples.length - 1, i0 + 1);
    const u = f - i0;
    const a = p.samples[i0];
    const b = p.samples[i1];
    out.push({
      id: p.id,
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      rot: a.rot + (b.rot - a.rot) * u,
      scale: a.scale + (b.scale - a.scale) * u,
      alpha: a.alpha + (b.alpha - a.alpha) * u,
      color: p.color,
      size: p.size,
      icon: p.icon,
    });
  }
  return out;
}
