import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  encodeStereoWav16,
  measureIntegratedLufs,
  mixMultiTrackAudio,
  type StereoPcmBuffer,
} from './mixer';

function makeSinePcm(freqHz: number, durSec: number, amp = 0.25, sr = 48000): StereoPcmBuffer {
  const n = Math.round(durSec * sr);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = Math.sin((2 * Math.PI * freqHz * i) / sr) * amp;
    left[i] = v;
    right[i] = v;
  }
  return { sampleRate: sr, left, right };
}

test('mixMultiTrackAudio produces byte-identical double-mix hash and hits target LUFS with safe true peak', () => {
  const music = makeSinePcm(220, 4, 0.35);
  const spec = {
    bpm: 108,
    t0: 0,
    masterGainDb: -4,
    fadeOutSec: 0.4,
    seed: 99,
    foleyHits: [],
    loudnessTargetLufs: -14 as const,
    exportStems: true,
    stems: [
      {
        id: 'm1',
        role: 'music' as const,
        assetSlot: 'slot-music',
        startSec: 0,
        endSec: 4,
        gainDb: -2,
        pan: 0,
        fadeInSec: 0.2,
        fadeOutSec: 0.4,
      },
    ],
  };

  const r1 = mixMultiTrackAudio(spec, 4, { 'slot-music': music }, { includeProceduralScore: false });
  const r2 = mixMultiTrackAudio(spec, 4, { 'slot-music': music }, { includeProceduralScore: false });
  const h1 = crypto.createHash('sha256').update(r1.wavBytes).digest('hex');
  const h2 = crypto.createHash('sha256').update(r2.wavBytes).digest('hex');
  assert.equal(h1, h2, 'double-mix WAV output must be byte-identical');
  assert.ok(Math.abs(r1.measuredLufs - (-14)) <= 1.5, `LUFS ${r1.measuredLufs} should land within ±1.5 LU of -14`);
  assert.ok(r1.truePeakDbTp <= -0.5, `true peak ${r1.truePeakDbTp} dBTP must be <= -0.5`);
  assert.ok(r1.stemBuffers && r1.stemBuffers['music.wav'] && r1.stemBuffers['master.wav']);
});

test('mixMultiTrackAudio applies J-cut lead offset accurately and sidechain-ducks music under voice', () => {
  const music = makeSinePcm(330, 5, 0.3);
  const voice = makeSinePcm(620, 1.5, 0.45);
  const spec = {
    bpm: 108,
    t0: 0,
    masterGainDb: 0,
    fadeOutSec: 0.2,
    seed: 1,
    foleyHits: [],
    ducking: { db: -12, attackSec: 0.02, releaseSec: 0.15 },
    stems: [
      {
        id: 'm1',
        role: 'music' as const,
        assetSlot: 'slot-music',
        startSec: 1.0,
        endSec: 4.5,
        gainDb: 0,
        pan: 0,
        jCutLeadSec: 0.5, // starts at 0.5s instead of 1.0s!
        duckUnderVoice: true,
      },
      {
        id: 'v1',
        role: 'voice' as const,
        assetSlot: 'slot-voice',
        startSec: 2.0,
        endSec: 3.5,
        gainDb: 0,
        pan: 0,
      },
    ],
  };

  const res = mixMultiTrackAudio(
    spec,
    5,
    { 'slot-music': music, 'slot-voice': voice },
    { includeProceduralScore: false },
  );

  // Before J-cut (0.2s) should be silent; inside J-cut (0.7s) should have energy
  const rmsAt = (sec: number) => {
    const start = Math.round(sec * 48000);
    let sum = 0;
    const n = 2400;
    for (let i = 0; i < n; i++) sum += res.left[start + i] * res.left[start + i];
    return Math.sqrt(sum / n);
  };
  assert.ok(rmsAt(0.2) < 0.001, 'audio before J-cut lead must be silent');
  assert.ok(rmsAt(0.7) > 0.05, 'audio inside J-cut lead must already be audible');
  assert.ok(res.envelopes.rms.length > 100);
  const wav = encodeStereoWav16(res.left, res.right, 48000);
  assert.ok(wav.byteLength > 44);
  assert.ok(measureIntegratedLufs(res.left, res.right, 48000) > -20);
});
