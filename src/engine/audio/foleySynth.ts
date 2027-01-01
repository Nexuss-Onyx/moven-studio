/**
 * Moven Audio Engine — Pure Deterministic DSP Instrument, Drum & Foley Synth
 *
 * Synthesizes every `ScorePatch` (marimba, vibes, glock, ep, keys, pluck, bass, pad),
 * `DrumName` (kick, snare, clap, sidestick, hat, openhat, shaker, woodblock), and
 * `FoleyName` (tick, click, doubleclick, pop, ding, chime, sparkle, whoosh, revswell,
 * roll, boing, thud) directly into stereo float buffers with zero external assets.
 */

import { mulberry32 } from '../mv/primitives/boil';
import { midiToFreq, type DrumName, type FoleyName, type ScorePatch } from './score';

function clampSample(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}

function addStereo(
  left: Float32Array,
  right: Float32Array,
  idx: number,
  sample: number,
  pan: number
): void {
  if (idx < 0 || idx >= left.length) return;
  const p = Math.max(-1, Math.min(1, pan));
  const gl = Math.cos(((p + 1) * Math.PI) / 4);
  const gr = Math.sin(((p + 1) * Math.PI) / 4);
  left[idx] += sample * gl;
  right[idx] += sample * gr;
}

export function renderNoteEvent(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  tSec: number,
  durSec: number,
  midi: number,
  vel: number,
  patch: ScorePatch,
  pan: number,
  gainLinear: number
): void {
  const start = Math.floor(tSec * sr);
  const freq = midiToFreq(midi);
  const amp = (vel / 127) * gainLinear;
  const tailSec = patch === 'pad' ? durSec + 0.9 : patch === 'vibes' || patch === 'glock' ? durSec + 0.7 : durSec + 0.25;
  const total = Math.max(1, Math.floor(tailSec * sr));

  for (let i = 0; i < total; i++) {
    const idx = start + i;
    if (idx >= left.length) break;
    const t = i / sr;
    const u = t / Math.max(0.01, tailSec);
    let sig = 0;

    if (patch === 'pad') {
      const atk = Math.min(1, t / 0.28);
      const rel = Math.max(0, 1 - Math.max(0, t - durSec) / 0.9);
      const env = atk * rel * 0.52;
      sig =
        (Math.sin(2 * Math.PI * freq * t) * 0.55 +
          Math.sin(2 * Math.PI * freq * 1.003 * t + 0.4) * 0.35 +
          Math.sin(2 * Math.PI * freq * 2 * t) * 0.14) *
        env;
    } else if (patch === 'bass') {
      const atk = Math.min(1, t / 0.012);
      const env = atk * Math.exp(-t * 3.8) * (t < durSec ? 1 : Math.exp(-(t - durSec) * 14));
      sig = (Math.sin(2 * Math.PI * freq * t) * 0.78 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.22) * env;
    } else if (patch === 'marimba') {
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 6.5);
      sig = (Math.sin(2 * Math.PI * freq * t) * 0.8 + Math.sin(2 * Math.PI * freq * 3.98 * t) * 0.24 * Math.exp(-t * 18)) * env;
    } else if (patch === 'vibes' || patch === 'glock') {
      const decay = patch === 'glock' ? 3.2 : 2.1;
      const trem = patch === 'vibes' ? 0.85 + 0.15 * Math.sin(2 * Math.PI * 5.4 * t) : 1;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * decay) * trem;
      sig =
        (Math.sin(2 * Math.PI * freq * t) * 0.72 +
          Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.18 +
          Math.sin(2 * Math.PI * freq * 4.0 * t) * 0.12 * Math.exp(-t * 10)) *
        env;
    } else if (patch === 'pluck') {
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 5.8);
      const bright = Math.exp(-t * 14);
      sig =
        (Math.sin(2 * Math.PI * freq * t) * 0.7 +
          Math.sin(2 * Math.PI * freq * 2 * t) * 0.28 * bright +
          Math.sin(2 * Math.PI * freq * 3 * t) * 0.12 * bright) *
        env;
    } else {
      // ep / keys
      const atk = Math.min(1, t / 0.01);
      const rel = t < durSec ? 1 : Math.exp(-(t - durSec) * 6.5);
      const env = atk * Math.exp(-t * 1.9) * rel;
      const fm = Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 9) * 0.45;
      sig = (Math.sin(2 * Math.PI * freq * t + fm) * 0.75 + Math.sin(2 * Math.PI * freq * 3 * t) * 0.1 * Math.exp(-t * 12)) * env;
    }

    // Soft end taper to prevent clicks
    const microFade = u > 0.96 ? (1 - u) / 0.04 : 1;
    addStereo(left, right, idx, clampSample(sig * amp * microFade), pan);
  }
}

export function renderDrumEvent(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  tSec: number,
  drum: DrumName,
  vel: number,
  seed: number,
  gainLinear: number
): void {
  const start = Math.floor(tSec * sr);
  const rng = mulberry32(seed);
  const amp = (vel / 127) * gainLinear;
  const durSec = drum === 'openhat' ? 0.34 : drum === 'kick' ? 0.28 : 0.16;
  const total = Math.floor(durSec * sr);

  let phase = 0;
  for (let i = 0; i < total; i++) {
    const idx = start + i;
    if (idx >= left.length) break;
    const t = i / sr;
    const noise = rng() * 2 - 1;
    let sig = 0;

    if (drum === 'kick') {
      const freq = 46 + 130 * Math.exp(-t * 28);
      phase += (2 * Math.PI * freq) / sr;
      sig = Math.sin(phase) * Math.exp(-t * 11.5) * 0.95;
    } else if (drum === 'snare' || drum === 'clap') {
      const body = drum === 'snare' ? Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 22) * 0.45 : 0;
      const snap = noise * Math.exp(-t * (drum === 'clap' ? 24 : 18)) * 0.65;
      sig = body + snap;
    } else if (drum === 'sidestick' || drum === 'woodblock') {
      const f = drum === 'woodblock' ? 880 : 620;
      sig = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 48) * 0.6 + noise * Math.exp(-t * 90) * 0.2;
    } else {
      // hat / openhat / shaker
      const decay = drum === 'openhat' ? 9.5 : drum === 'shaker' ? 22 : 38;
      sig = noise * Math.exp(-t * decay) * (drum === 'shaker' ? 0.24 : 0.3);
    }

    addStereo(left, right, idx, sig * amp, drum === 'hat' ? 0.22 : drum === 'shaker' ? -0.22 : 0);
  }
}

export function renderFoleyEvent(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  tSec: number,
  fx: FoleyName,
  durSec: number,
  vel: number,
  pitch: number,
  pan: number,
  seed: number,
  gainLinear: number
): void {
  const start = Math.floor(tSec * sr);
  const rng = mulberry32(seed);
  const amp = (vel / 127) * gainLinear;
  const dur = Math.max(0.04, durSec);
  const total = Math.floor(dur * sr);
  let lp = 0;

  for (let i = 0; i < total; i++) {
    const idx = start + i;
    if (idx >= left.length) break;
    const t = i / sr;
    const u = t / dur;
    const noise = rng() * 2 - 1;
    let sig = 0;

    switch (fx) {
      case 'tick':
        sig = (Math.sin(2 * Math.PI * 1950 * pitch * t) * 0.55 + noise * 0.45) * Math.exp(-t * 140) * 0.52;
        break;
      case 'click':
      case 'doubleclick': {
        const hit1 = Math.exp(-t * 110) * Math.sin(2 * Math.PI * 1400 * pitch * t);
        const hit2 =
          fx === 'doubleclick' && t > 0.065
            ? Math.exp(-(t - 0.065) * 110) * Math.sin(2 * Math.PI * 1680 * pitch * (t - 0.065))
            : 0;
        sig = (hit1 + hit2 * 0.9) * 0.65;
        break;
      }
      case 'pop': {
        const f = (240 + 480 * Math.exp(-t * 28)) * pitch;
        sig = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 26) * 0.85;
        break;
      }
      case 'boing': {
        const f = (220 + 260 * Math.sin(t * 24) * Math.exp(-t * 7)) * pitch;
        sig = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6.5) * 0.72;
        break;
      }
      case 'thud': {
        const f = (120 * Math.exp(-t * 18) + 42) * pitch;
        sig = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 11) * 0.95;
        break;
      }
      case 'ding':
      case 'chime': {
        const f = (fx === 'chime' ? 880 : 1174) * pitch;
        sig =
          (Math.sin(2 * Math.PI * f * t) * 0.6 +
            Math.sin(2 * Math.PI * f * 1.5 * t) * 0.28 +
            Math.sin(2 * Math.PI * f * 2.01 * t) * 0.16) *
          Math.exp(-t * (fx === 'chime' ? 3.2 : 5.5));
        break;
      }
      case 'sparkle': {
        const f1 = 1568 * pitch;
        const f2 = 2093 * pitch;
        const f3 = 2637 * pitch;
        sig =
          (Math.sin(2 * Math.PI * f1 * t) * Math.exp(-t * 6) +
            Math.sin(2 * Math.PI * f2 * t) * Math.exp(-Math.max(0, t - 0.04) * 7) * 0.7 +
            Math.sin(2 * Math.PI * f3 * t) * Math.exp(-Math.max(0, t - 0.08) * 8) * 0.5) *
          0.38;
        break;
      }
      case 'whoosh':
      case 'revswell': {
        const env = fx === 'revswell' ? Math.pow(u, 2.2) * (1 - Math.max(0, u - 0.9) / 0.1) : Math.sin(u * Math.PI);
        const cutoff = fx === 'revswell' ? 0.02 + u * 0.18 : 0.04 + Math.sin(u * Math.PI) * 0.22;
        lp += cutoff * (noise - lp);
        sig = lp * env * 1.45;
        break;
      }
      case 'roll': {
        const pulse = Math.pow(Math.abs(Math.sin(2 * Math.PI * 16 * t)), 6);
        sig = (Math.sin(2 * Math.PI * 420 * pitch * t) * 0.5 + noise * 0.3) * pulse * Math.sin(u * Math.PI) * 0.45;
        break;
      }
    }

    addStereo(left, right, idx, clampSample(sig * amp), pan);
  }
}
