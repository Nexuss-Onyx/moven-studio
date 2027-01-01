/**
 * Moven Audio Engine — Frame-Indexed RMS & Frequency-Band Envelope Extractor
 *
 * Pre-computes normalized `[0..1]` energy envelopes directly from the rendered
 * stereo PCM buffer so waveforms, blooms, and scale pulses stay tightly locked
 * to the real synthesized soundtrack with zero runtime FFT overhead.
 */

import type { AudioEnvelopeTable } from '../mv/v2/schema';

export function extractAudioEnvelopes(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  envelopeRateHz = 60,
  bpm = 108,
  t0 = 0
): AudioEnvelopeTable {
  const durationSec = left.length / Math.max(1, sampleRate);
  const frameCount = Math.max(1, Math.ceil(durationSec * envelopeRateHz));
  const hop = Math.max(1, Math.floor(sampleRate / envelopeRateHz));

  const rmsRaw = new Float32Array(frameCount);
  const lowRaw = new Float32Array(frameCount);
  const midRaw = new Float32Array(frameCount);
  const highRaw = new Float32Array(frameCount);

  // One-pole crossover filters for lightweight deterministic bass/mid/treble split
  let lpLow = 0;
  let lpMid = 0;
  const aLow = 0.032; // ~240 Hz at 48 kHz
  const aMid = 0.24; // ~2.4 kHz at 48 kHz

  let peakRms = 1e-4;
  let peakLow = 1e-4;
  let peakMid = 1e-4;
  let peakHigh = 1e-4;

  for (let f = 0; f < frameCount; f++) {
    const start = f * hop;
    const end = Math.min(left.length, start + hop);
    let eRms = 0;
    let eLow = 0;
    let eMid = 0;
    let eHigh = 0;
    const count = Math.max(1, end - start);

    for (let i = start; i < end; i++) {
      const m = (left[i] + right[i]) * 0.5;
      lpLow += aLow * (m - lpLow);
      lpMid += aMid * (m - lpMid);
      const midBand = lpMid - lpLow;
      const highBand = m - lpMid;

      eRms += m * m;
      eLow += lpLow * lpLow;
      eMid += midBand * midBand;
      eHigh += highBand * highBand;
    }

    rmsRaw[f] = Math.sqrt(eRms / count);
    lowRaw[f] = Math.sqrt(eLow / count);
    midRaw[f] = Math.sqrt(eMid / count);
    highRaw[f] = Math.sqrt(eHigh / count);

    if (rmsRaw[f] > peakRms) peakRms = rmsRaw[f];
    if (lowRaw[f] > peakLow) peakLow = lowRaw[f];
    if (midRaw[f] > peakMid) peakMid = midRaw[f];
    if (highRaw[f] > peakHigh) peakHigh = highRaw[f];
  }

  const rms: number[] = [];
  const low: number[] = [];
  const mid: number[] = [];
  const high: number[] = [];
  for (let f = 0; f < frameCount; f++) {
    rms.push(Math.round((rmsRaw[f] / peakRms) * 1000) / 1000);
    low.push(Math.round((lowRaw[f] / peakLow) * 1000) / 1000);
    mid.push(Math.round((midRaw[f] / peakMid) * 1000) / 1000);
    high.push(Math.round((highRaw[f] / peakHigh) * 1000) / 1000);
  }

  const beatDur = 60 / Math.max(40, bpm);
  const beatTimes: number[] = [];
  for (let bt = t0; bt < durationSec; bt += beatDur) {
    if (bt >= 0) beatTimes.push(Math.round(bt * 1000) / 1000);
  }

  return {
    sampleRateHz: envelopeRateHz,
    durationSec,
    rms,
    low,
    mid,
    high,
    beatTimes,
    peakRms: Math.round(peakRms * 10000) / 10000,
  };
}

export function sampleAudioEnvelope(
  table: AudioEnvelopeTable,
  timeSec: number
): { rms: number; low: number; mid: number; high: number } {
  if (!table.rms.length) return { rms: 0, low: 0, mid: 0, high: 0 };
  const idx = Math.max(0, Math.min(table.rms.length - 1, Math.floor(Math.max(0, timeSec) * table.sampleRateHz)));
  return {
    rms: table.rms[idx] ?? 0,
    low: table.low[idx] ?? 0,
    mid: table.mid[idx] ?? 0,
    high: table.high[idx] ?? 0,
  };
}
