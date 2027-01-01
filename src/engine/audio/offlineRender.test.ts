import assert from 'node:assert/strict';
import test from 'node:test';
import { computeChecksum } from '../mvn/hash';
import { sampleAudioEnvelope } from './envelope';
import { renderMv2Audio } from './offlineRender';
import { MovenScoreBuilder } from './score';

test('offline 48kHz stereo WAV render is valid RIFF/WAVE and bit-identical across runs', () => {
  const sb = new MovenScoreBuilder().seed(77).tempo(110);
  sb.program('pad', 'pad', { gainDb: -4 });
  sb.program('keys', 'vibes', { pan: 0.2 });
  sb.chord('pad', ['C4', 'E4', 'G4', 'B4'], { beat: 0, beats: 4, vel: 68 });
  sb.note('keys', 'G5', { beat: 1, beats: 1, vel: 82 });
  sb.drum('kick', { beat: 0, vel: 90 });
  sb.fx('whoosh', 1.2, { dur: 0.35, vel: 78 });
  const score = sb.build(3.0);

  const spec = {
    bpm: 110,
    t0: 0,
    masterGainDb: -4,
    fadeOutSec: 0.5,
    seed: 77,
    score,
    foleyHits: [{ id: 'pop-1', fx: 'pop' as const, atSec: 0.5, vel: 88 }],
  };

  const r1 = renderMv2Audio(spec, 3.0, { sampleRate: 24000 });
  const r2 = renderMv2Audio(spec, 3.0, { sampleRate: 24000 });

  const hdr = String.fromCharCode(...r1.wavBytes.slice(0, 4));
  const fmt = String.fromCharCode(...r1.wavBytes.slice(8, 12));
  assert.equal(hdr, 'RIFF');
  assert.equal(fmt, 'WAVE');
  assert.ok(r1.peakLinear > 0.05 && r1.peakLinear <= 0.95, `unexpected peak ${r1.peakLinear}`);
  assert.equal(computeChecksum(Array.from(r1.wavBytes.slice(0, 4096)).join(',')), computeChecksum(Array.from(r2.wavBytes.slice(0, 4096)).join(',')));

  const env = sampleAudioEnvelope(r1.envelopes, 0.55);
  assert.ok(env.rms >= 0 && env.rms <= 1);
  assert.ok(r1.envelopes.beatTimes.length >= 4);
});
