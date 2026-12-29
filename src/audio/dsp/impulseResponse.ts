import type { AcousticSpaceId } from '../../engine/voice/types.ts';

interface SpaceSpec {
  durationSec: number;
  decay: number;
  preDelayMs: number;
  dampingHz: number;
  earlyReflectionLevel: number;
}

const SPACE_SPECS: Record<AcousticSpaceId, SpaceSpec> = {
  dry_booth: {
    durationSec: 0.28,
    decay: 5.5,
    preDelayMs: 4,
    dampingHz: 5200,
    earlyReflectionLevel: 0.16,
  },
  intimate_studio: {
    durationSec: 0.62,
    decay: 3.8,
    preDelayMs: 11,
    dampingHz: 4600,
    earlyReflectionLevel: 0.26,
  },
  warm_hall: {
    durationSec: 1.45,
    decay: 2.9,
    preDelayMs: 22,
    dampingHz: 3900,
    earlyReflectionLevel: 0.34,
  },
  documentary_stage: {
    durationSec: 1.15,
    decay: 3.2,
    preDelayMs: 16,
    dampingHz: 3600,
    earlyReflectionLevel: 0.3,
  },
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Generates a natural stereo convolution impulse response procedurally using
 * damped velvet noise + early room reflections (zero external audio files).
 */
export function createAcousticImpulseBuffer(
  context: BaseAudioContext,
  space: AcousticSpaceId,
): AudioBuffer {
  const spec = SPACE_SPECS[space];
  const sampleRate = context.sampleRate;
  const length = Math.max(256, Math.floor(spec.durationSec * sampleRate));
  const preDelaySamples = Math.floor((spec.preDelayMs / 1000) * sampleRate);
  const buffer = context.createBuffer(2, length, sampleRate);

  // Simple one-pole low-pass coefficient to darken late tail organically
  const rc = 1 / (2 * Math.PI * spec.dampingHz);
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);

  for (let ch = 0; ch < 2; ch++) {
    const channel = buffer.getChannelData(ch);
    const rand = seededRandom(space.length * 1009 + ch * 7919 + 42);
    let lp = 0;

    // Early specular taps simulating vocal booth / studio walls
    const earlyTapsMs = [5.5, 9.2, 13.7, 19.4, 27.1, 34.8];
    for (let t = 0; t < earlyTapsMs.length; t++) {
      const idx = preDelaySamples + Math.floor(((earlyTapsMs[t] + ch * 1.4) / 1000) * sampleRate);
      if (idx < length) {
        channel[idx] += (t % 2 === 0 ? 1 : -1) * spec.earlyReflectionLevel * Math.pow(0.76, t);
      }
    }

    // Smoothly decaying diffuse tail
    for (let i = preDelaySamples; i < length; i++) {
      const norm = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
      const env = Math.pow(1 - norm, spec.decay) * (1 - Math.exp(-norm * 38));
      const white = rand() * 2 - 1;
      lp = lp + alpha * (white - lp);
      channel[i] += lp * env * 0.42;
    }
  }

  return buffer;
}
