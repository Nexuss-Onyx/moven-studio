/**
 * Moven Audio Engine — Offline Deterministic 48 kHz Stereo PCM WAV Renderer
 *
 * Takes an `MvV2AudioSpec` (or `CompiledScore` + foley hits) and renders a
 * normalized, softly limited 16-bit stereo RIFF/WAV byte buffer plus its
 * frame-indexed `AudioEnvelopeTable`. Pure TypeScript — runs identically in
 * Node.js, headless Chromium, and browser preview.
 */

import type { AudioEnvelopeTable, MvV2AudioSpec } from '../mv/v2/schema';
import { extractAudioEnvelopes } from './envelope';
import { renderDrumEvent, renderFoleyEvent, renderNoteEvent } from './foleySynth';
import type { ScorePatch } from './score';

export interface RenderedAudioArtifact {
  wavBytes: Uint8Array;
  sampleRate: number;
  channels: 2;
  durationSec: number;
  peakLinear: number;
  envelopes: AudioEnvelopeTable;
  eventCount: number;
}

export function encodeStereoWav16(left: Float32Array, right: Float32Array, sampleRate: number): Uint8Array {
  const numFrames = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? Math.round(l * 32768) : Math.round(l * 32767), true);
    view.setInt16(offset + 2, r < 0 ? Math.round(r * 32768) : Math.round(r * 32767), true);
    offset += 4;
  }

  return new Uint8Array(buffer);
}

/**
 * Render an `MvV2AudioSpec` into a stereo 16-bit WAV + frame-indexed envelopes.
 */
export function renderMv2Audio(
  audio: MvV2AudioSpec,
  durationSec: number,
  opts?: { sampleRate?: number; envelopeRateHz?: number }
): RenderedAudioArtifact {
  const sampleRate = opts?.sampleRate ?? 48000;
  const totalSamples = Math.max(sampleRate, Math.ceil(durationSec * sampleRate));
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const masterLinear = Math.pow(10, (audio.masterGainDb ?? -6) / 20);
  let eventCount = 0;

  if (audio.score) {
    const progMap = new Map<string, { patch: ScorePatch; pan: number; gain: number }>();
    for (const p of audio.score.programs) {
      progMap.set(p.track, {
        patch: p.patch,
        pan: p.pan ?? 0,
        gain: Math.pow(10, (p.gainDb ?? 0) / 20),
      });
    }

    audio.score.events.forEach((ev, idx) => {
      eventCount++;
      if (ev.kind === 'note') {
        const cfg = progMap.get(ev.track) ?? { patch: 'ep' as ScorePatch, pan: 0, gain: 1 };
        renderNoteEvent(left, right, sampleRate, ev.t, ev.dur, ev.midi, ev.vel, cfg.patch, cfg.pan, cfg.gain * 0.55);
      } else if (ev.kind === 'drum') {
        renderDrumEvent(left, right, sampleRate, ev.t, ev.drum, ev.vel, audio.seed + idx * 17, 0.72);
      } else {
        renderFoleyEvent(
          left,
          right,
          sampleRate,
          ev.t,
          ev.fx,
          ev.dur,
          ev.vel,
          ev.pitch,
          ev.pan,
          audio.seed + idx * 31,
          0.62
        );
      }
    });
  }

  audio.foleyHits.forEach((hit, idx) => {
    eventCount++;
    renderFoleyEvent(
      left,
      right,
      sampleRate,
      hit.atSec,
      hit.fx,
      hit.dur ?? 0.24,
      hit.vel ?? 82,
      hit.pitch ?? 1,
      hit.pan ?? 0,
      audio.seed + 9000 + idx * 41,
      0.66
    );
  });

  // Apply master gain, smooth soft-clipper, and musical tail fade-out
  const fadeSamples = Math.min(totalSamples, Math.floor((audio.fadeOutSec ?? 1.2) * sampleRate));
  let peakLinear = 0;

  for (let i = 0; i < totalSamples; i++) {
    const rem = totalSamples - i;
    const fade = rem < fadeSamples ? Math.pow(rem / Math.max(1, fadeSamples), 1.4) : 1;
    const l = Math.tanh(left[i] * masterLinear * 1.15) * 0.92 * fade;
    const r = Math.tanh(right[i] * masterLinear * 1.15) * 0.92 * fade;
    left[i] = l;
    right[i] = r;
    const pk = Math.max(Math.abs(l), Math.abs(r));
    if (pk > peakLinear) peakLinear = pk;
  }

  const envelopes = extractAudioEnvelopes(
    left,
    right,
    sampleRate,
    opts?.envelopeRateHz ?? 60,
    audio.bpm,
    audio.t0
  );
  const wavBytes = encodeStereoWav16(left, right, sampleRate);

  return {
    wavBytes,
    sampleRate,
    channels: 2,
    durationSec,
    peakLinear: Math.round(peakLinear * 10000) / 10000,
    envelopes,
    eventCount,
  };
}
