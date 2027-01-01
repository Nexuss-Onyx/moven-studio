import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cuesFromWordTimings,
  findActiveCaptionCue,
  formatCuesToSrt,
  formatCuesToVtt,
  parseSrtOrVtt,
} from './captions';

test('SRT and VTT round-trip timing accuracy', () => {
  const sample = cuesFromWordTimings([
    { word: 'Built', startSec: 0.2, endSec: 0.5 },
    { word: 'for', startSec: 0.5, endSec: 0.7 },
    { word: 'continuous', startSec: 0.7, endSec: 1.3 },
    { word: 'motion.', startSec: 1.3, endSec: 1.9 },
  ], 4);
  const srt = formatCuesToSrt(sample);
  const vtt = formatCuesToVtt(sample);
  assert.ok(srt.includes('00:00:00,200 --> 00:00:01,900'));
  assert.ok(vtt.startsWith('WEBVTT'));

  const parsedSrt = parseSrtOrVtt(srt);
  const parsedVtt = parseSrtOrVtt(vtt);
  assert.equal(parsedSrt.length, 1);
  assert.equal(parsedVtt.length, 1);
  assert.equal(parsedSrt[0].text, 'Built for continuous motion.');
  assert.equal(parsedVtt[0].startSec, 0.2);
  assert.equal(parsedVtt[0].endSec, 1.9);

  const active = findActiveCaptionCue(parsedVtt, 1.0);
  assert.ok(active);
  assert.equal(active.cue.text, 'Built for continuous motion.');
  assert.ok(active.activeWordIndex >= 1 && active.activeWordIndex <= 3);
});
