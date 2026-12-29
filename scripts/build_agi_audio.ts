/**
 * Offline Pure-TS Stereo Synthesizer & Broadcast Mixer for "AGI — The Quiet Dawn"
 *
 * 1. Renders the exact compiled 100.0 BPM beat-grid score (60.000s @ 48kHz stereo)
 *    with warm pads, vibes, electric piano, marimba, pluck, glockenspiel, bass,
 *    soft drums, reversed swells, whooshes, clicks, chimes, and stereo hall tail.
 * 2. Places the 7 tightened Gemini 3.8 TTS (Charon) movements at exact beat offsets.
 * 3. Runs ffmpeg mastering: EQ warmth/presence/air, subtle documentary room tail,
 *    sidechain-ducked score under voice, and -16 LUFS broadcast loudness norm.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { midiToFreq, type DrumName, type FoleyName, type ScorePatch } from '../src/engine/audio/score.ts';
import { buildAgiQuietDawnScore, QD_TT, QD_VO_PLACEMENTS } from '../src/engine/presets/agiQuietDawn.ts';
import { decodeWavToFloat32 } from '../src/engine/voice/wav.ts';

const SR = 48000;
const DUR = QD_TT.end; // 60.000s exact
const TOTAL_SAMPLES = Math.round(SR * DUR);

function writeStereoWav(outPath: string, left: Float32Array, right: Float32Array, sr: number) {
  const n = left.length;
  const dataBytes = n * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(outPath, buf);
}

// Deterministic noise RNG
let rngState = 2026601;
function rand(): number {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return (rngState / 0xffffffff) * 2 - 1;
}

function addStereoSample(L: Float32Array, R: Float32Array, idx: number, sample: number, pan: number) {
  if (idx < 0 || idx >= TOTAL_SAMPLES) return;
  const p = Math.max(-1, Math.min(1, pan));
  const gl = Math.cos(((p + 1) * Math.PI) / 4);
  const gr = Math.sin(((p + 1) * Math.PI) / 4);
  L[idx] += sample * gl;
  R[idx] += sample * gr;
}

function synthNote(
  L: Float32Array,
  R: Float32Array,
  patch: ScorePatch,
  t0: number,
  dur: number,
  midi: number,
  vel: number,
  pan: number,
  gainDb: number
) {
  const freq = midiToFreq(midi);
  const amp = (vel / 127) * Math.pow(10, gainDb / 20);
  const start = Math.round(t0 * SR);
  const tail = patch === 'pad' ? 0.85 : patch === 'vibes' || patch === 'glock' ? 0.75 : 0.35;
  const len = Math.round((dur + tail) * SR);
  const twoPi = Math.PI * 2;

  if (patch === 'pad') {
    const dets = [-0.004, 0, 0.004];
    const lp = { y: 0 };
    const alpha = 0.085;
    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= TOTAL_SAMPLES) break;
      const dt = i / SR;
      const atk = Math.min(1, dt / Math.min(0.65, dur * 0.32));
      const rel = dt > dur ? Math.max(0, 1 - (dt - dur) / tail) : 1;
      const env = atk * atk * (3 - 2 * atk) * rel * rel;
      let s = 0;
      for (let d = 0; d < dets.length; d++) {
        const ph = twoPi * freq * (1 + dets[d]) * dt;
        s += Math.sin(ph) * 0.75 + Math.sin(ph * 2) * 0.16 + Math.sin(ph * 3) * 0.06;
      }
      lp.y += alpha * (s / 3 - lp.y);
      const out = lp.y * env * amp * 0.17;
      addStereoSample(L, R, idx, out, pan + Math.sin(dt * 0.5) * 0.25);
    }
    return;
  }

  if (patch === 'bass') {
    let y = 0;
    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= TOTAL_SAMPLES) break;
      const dt = i / SR;
      const atk = Math.min(1, dt / 0.018);
      const dec = dt > dur ? Math.exp(-(dt - dur) * 6) : Math.exp(-dt * 0.45);
      const s = Math.sin(twoPi * freq * dt) * 0.85 + Math.sin(twoPi * freq * 2 * dt) * 0.15;
      y += 0.12 * (s - y);
      addStereoSample(L, R, idx, y * atk * dec * amp * 0.26, 0);
    }
    return;
  }

  if (patch === 'ep' || patch === 'keys') {
    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= TOTAL_SAMPLES) break;
      const dt = i / SR;
      const atk = Math.min(1, dt / 0.012);
      const env = atk * Math.exp(-dt / Math.max(0.45, dur * 0.72));
      const chimeEnv = atk * Math.exp(-dt / 0.22);
      const s = Math.sin(twoPi * freq * dt) * 0.78 + Math.sin(twoPi * freq * 2 * dt) * 0.2 * chimeEnv;
      addStereoSample(L, R, idx, s * env * amp * 0.15, pan);
    }
    return;
  }

  if (patch === 'vibes' || patch === 'glock') {
    const ratio = patch === 'glock' ? 3.0 : 4.0;
    const decay = patch === 'glock' ? 0.55 : 0.95;
    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= TOTAL_SAMPLES) break;
      const dt = i / SR;
      const atk = Math.min(1, dt / 0.005);
      const env = atk * Math.exp(-dt / decay);
      const hEnv = atk * Math.exp(-dt / 0.22);
      const trem = patch === 'vibes' ? 0.88 + 0.12 * Math.sin(twoPi * 4.8 * dt) : 1;
      const s = Math.sin(twoPi * freq * dt) * trem + Math.sin(twoPi * freq * ratio * dt) * 0.18 * hEnv;
      addStereoSample(L, R, idx, s * env * amp * 0.12, pan);
    }
    return;
  }

  // marimba / pluck
  const dec = patch === 'pluck' ? 0.24 : 0.34;
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= TOTAL_SAMPLES) break;
    const dt = i / SR;
    const atk = Math.min(1, dt / 0.004);
    const env = atk * Math.exp(-dt / dec);
    const s = Math.sin(twoPi * freq * dt) + Math.sin(twoPi * freq * 4 * dt) * 0.08 * Math.exp(-dt / 0.05);
    addStereoSample(L, R, idx, s * env * amp * 0.16, pan);
  }
}

function synthDrum(L: Float32Array, R: Float32Array, drum: DrumName, t0: number, vel: number) {
  const amp = vel / 127;
  const start = Math.round(t0 * SR);
  if (drum === 'kick') {
    const len = Math.round(0.24 * SR);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const f = 44 + 98 * Math.exp(-dt * 28);
      ph += (Math.PI * 2 * f) / SR;
      const env = Math.min(1, dt / 0.003) * Math.exp(-dt * 14);
      addStereoSample(L, R, start + i, Math.sin(ph) * env * amp * 0.32, 0);
    }
  } else if (drum === 'sidestick' || drum === 'woodblock') {
    const len = Math.round(0.05 * SR);
    const f0 = drum === 'woodblock' ? 920 : 1480;
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const f = f0 * (0.65 + 0.35 * Math.exp(-dt * 70));
      ph += (Math.PI * 2 * f) / SR;
      const env = Math.exp(-dt * 65);
      addStereoSample(L, R, start + i, Math.sin(ph) * env * amp * 0.12, 0.14);
    }
  } else if (drum === 'hat' || drum === 'openhat' || drum === 'shaker') {
    const dur = drum === 'openhat' ? 0.18 : 0.045;
    const len = Math.round(dur * SR);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const n = rand();
      const hp = n - prev * 0.86;
      prev = n;
      const env = Math.exp(-dt / (drum === 'openhat' ? 0.065 : 0.015));
      addStereoSample(L, R, start + i, hp * env * amp * (drum === 'shaker' ? 0.042 : 0.052), -0.18);
    }
  } else {
    // clap / snare
    const len = Math.round(0.14 * SR);
    let bp = 0;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const n = rand();
      bp += 0.25 * (n - bp);
      const env = Math.exp(-dt * 26);
      addStereoSample(L, R, start + i, (n - bp * 0.5) * env * amp * 0.11, 0.08);
    }
  }
}

function synthFoley(L: Float32Array, R: Float32Array, fx: FoleyName, t0: number, dur: number, vel: number, pitch = 1) {
  const amp = vel / 127;
  const start = Math.round(t0 * SR);
  if (fx === 'revswell') {
    const d = Math.max(0.4, dur);
    const len = Math.round(d * SR);
    const swellStart = Math.round((t0 - d) * SR);
    let lp = 0;
    let lp2 = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const n = rand();
      const alpha = 0.015 + u * u * 0.26;
      lp += alpha * (n - lp);
      lp2 += alpha * 0.65 * (lp - lp2);
      const env = Math.pow(u, 2.4) * (1 - Math.max(0, (u - 0.96) / 0.04));
      addStereoSample(L, R, swellStart + i, lp2 * env * amp * 0.34, (u - 0.5) * 0.45);
    }
  } else if (fx === 'whoosh') {
    const d = Math.max(0.3, dur);
    const len = Math.round(d * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const alpha = 0.03 + Math.sin(u * Math.PI) * 0.28 * pitch;
      lp += Math.min(0.8, alpha) * (rand() - lp);
      const env = Math.sin(u * Math.PI);
      addStereoSample(L, R, start + i, lp * env * amp * 0.22, (u - 0.5) * 0.7);
    }
  } else if (fx === 'click') {
    const len = Math.round(0.06 * SR);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      ph += (Math.PI * 2 * (1100 * pitch) * Math.exp(-dt * 22)) / SR;
      addStereoSample(L, R, start + i, Math.sin(ph) * Math.exp(-dt * 55) * amp * 0.14, 0);
    }
  } else if (fx === 'chime' || fx === 'sparkle') {
    const notes = fx === 'sparkle' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      const sOff = start + Math.round(idx * 0.045 * SR);
      const len = Math.round(0.95 * SR);
      for (let i = 0; i < len; i++) {
        const dt = i / SR;
        const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 3.2);
        addStereoSample(L, R, sOff + i, Math.sin(Math.PI * 2 * f * pitch * dt) * env * amp * 0.07, (idx - 2) * 0.22);
      }
    });
  }
}

function applySoftReverb(L: Float32Array, R: Float32Array) {
  const delaysMs = [29, 43, 61, 89, 127, 179];
  const wet = 0.26;
  const outL = new Float32Array(TOTAL_SAMPLES);
  const outR = new Float32Array(TOTAL_SAMPLES);
  outL.set(L);
  outR.set(R);
  delaysMs.forEach((ms, idx) => {
    const d = Math.round((ms / 1000) * SR);
    const g = 0.24 * Math.pow(0.8, idx);
    for (let i = d; i < TOTAL_SAMPLES; i++) {
      if (idx % 2 === 0) {
        outL[i] += L[i - d] * g * wet + R[i - d] * g * wet * 0.35;
        outR[i] += R[i - d] * g * wet + L[i - d] * g * wet * 0.25;
      } else {
        outL[i] += R[i - d] * g * wet;
        outR[i] += L[i - d] * g * wet;
      }
    }
  });
  L.set(outL);
  R.set(outR);
}

function resampleLinear(input: Float32Array, srcSr: number, dstSr: number): Float32Array {
  if (srcSr === dstSr) return input;
  const ratio = srcSr / dstSr;
  const outLen = Math.round(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(input.length - 1, i0 + 1);
    const frac = pos - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

async function main() {
  fs.mkdirSync('public/assets/films', { recursive: true });
  const score = buildAgiQuietDawnScore();
  const trackMap = new Map(score.programs.map((p) => [p.track, p]));

  const scoreL = new Float32Array(TOTAL_SAMPLES);
  const scoreR = new Float32Array(TOTAL_SAMPLES);

  console.log(`Rendering ${score.events.length} score events into 60.000s @ ${SR} Hz stereo...`);
  for (const ev of score.events) {
    if (ev.kind === 'note') {
      const def = trackMap.get(ev.track);
      synthNote(scoreL, scoreR, def?.patch ?? 'marimba', ev.t, ev.dur, ev.midi, ev.vel, def?.pan ?? 0, def?.gainDb ?? 0);
    } else if (ev.kind === 'drum') {
      synthDrum(scoreL, scoreR, ev.drum, ev.t, ev.vel);
    } else {
      synthFoley(scoreL, scoreR, ev.fx, ev.t, ev.dur, ev.vel, ev.pitch);
    }
  }

  applySoftReverb(scoreL, scoreR);

  // Fade out gracefully over last 2.2s
  const fadeSamples = Math.round(2.2 * SR);
  for (let i = 0; i < fadeSamples; i++) {
    const idx = TOTAL_SAMPLES - fadeSamples + i;
    const f = 1 - i / fadeSamples;
    scoreL[idx] *= f * f;
    scoreR[idx] *= f * f;
  }

  const scoreWav = '.cache/agi_score_raw.wav';
  writeStereoWav(scoreWav, scoreL, scoreR, SR);

  // Assemble exact 60.000s VO stem from tightened real Gemini 3.8 TTS (Charon) movements
  const voL = new Float32Array(TOTAL_SAMPLES);
  const voR = new Float32Array(TOTAL_SAMPLES);
  for (const p of QD_VO_PLACEMENTS) {
    const file = `.cache/agi_vo/${p.id}_tight.wav`;
    const bytes = new Uint8Array(fs.readFileSync(file));
    const decoded = decodeWavToFloat32(bytes, 24000);
    const rs = resampleLinear(decoded.samples, decoded.sampleRate, SR);
    const startIdx = Math.round(p.startSec * SR);
    // Tiny 18ms anti-click fade in/out
    const fadeN = Math.round(0.018 * SR);
    for (let i = 0; i < rs.length; i++) {
      const idx = startIdx + i;
      if (idx >= TOTAL_SAMPLES) break;
      const fin = i < fadeN ? i / fadeN : 1;
      const fout = i > rs.length - fadeN ? (rs.length - i) / fadeN : 1;
      const val = rs[i] * fin * fout;
      voL[idx] += val;
      voR[idx] += val;
    }
    console.log(`Placed ${p.id} @ ${p.startSec.toFixed(2)}s (${(rs.length / SR).toFixed(2)}s)`);
  }

  const voWav = '.cache/agi_vo_stem.wav';
  writeStereoWav(voWav, voL, voR, SR);

  // Broadcast DSP mastering + sidechain ducking + -16 LUFS loudnorm
  const finalMasterWav = 'public/assets/films/agi-quiet-dawn-master.wav';
  const filterComplex = [
    '[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,highpass=f=65,equalizer=f=140:t=q:w=1.0:g=2.0,equalizer=f=3200:t=q:w=1.2:g=1.8,treble=g=2.2:f=10000,acompressor=threshold=-20dB:ratio=2.8:attack=12:release=140:makeup=2dB,aecho=0.8:0.7:42:0.09,volume=1.18,asplit=2[vo_main][vo_sc]',
    '[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,equalizer=f=240:t=q:w=1.0:g=1.2,equalizer=f=3500:t=q:w=1.2:g=-1.8,volume=0.86[mus_in]',
    '[mus_in][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=45:release=420:makeup=1[mus_duck]',
    '[vo_main][mus_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9[out]',
  ].join(';');

  console.log('Mastering broadcast stereo mix with ffmpeg...');
  execSync(
    `ffmpeg -y -i ${voWav} -i ${scoreWav} -filter_complex "${filterComplex}" -map "[out]" -t 60.0 -ar 48000 -ac 2 ${finalMasterWav}`,
    { stdio: 'inherit' }
  );

  const dur = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${finalMasterWav}`).toString().trim();
  const size = fs.statSync(finalMasterWav).size;
  console.log(`SUCCESS! Master WAV: ${finalMasterWav} (${Number(dur).toFixed(3)}s, ${(size / 1e6).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
