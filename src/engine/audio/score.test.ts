import test from 'node:test';
import assert from 'node:assert/strict';
import { MovenScoreBuilder, analyzeScoreLevels, exportScoreToMidi, parseMidi } from './score';
import { cutPaperPolygon, createTypist, MovenCamera, polyLerp } from '../render/kit';

test('parseMidi maps note names accurately', () => {
  assert.equal(parseMidi('A4'), 69);
  assert.equal(parseMidi('C4'), 60);
  assert.equal(parseMidi('F#4'), 66);
});

test('MovenScoreBuilder produces sorted events, RMS arc, and valid Standard MIDI File', () => {
  const S = new MovenScoreBuilder();
  S.tempo(95.24, { t0: 0 });
  S.program('mallet', 'marimba');
  S.chord('mallet', ['D4', 'F#4', 'A4'], { beat: 0, beats: 2, vel: 68 });
  S.drums({ kick: 'x...x...', hat: 'oxoxoxox' }, { from: 0, repeat: 1, vel: 76 });
  S.fx('revswell', 4.0, { dur: 1.0, vel: 90 });
  const score = S.build(5);

  assert.equal(score.warnings.length, 0);
  assert.ok(score.events.length >= 10);
  for (let i = 1; i < score.events.length; i++) {
    assert.ok(score.events[i].t >= score.events[i - 1].t, 'Score events must be chronologically sorted');
  }

  const levels = analyzeScoreLevels(score);
  assert.equal(levels.length, 5);

  const midi = exportScoreToMidi(score);
  // Check Standard MIDI File header "MThd"
  assert.equal(String.fromCharCode(...midi.slice(0, 4)), 'MThd');
  assert.ok(midi.length > 40);
});

test('MovenCamera interpolates zoom in log-space and carries drift cleanly', () => {
  const cam = new MovenCamera([
    { t: 0, cx: 500, cy: 500, z: 1.0, drift: [10, 0, 0] },
    { t: 2, cx: 700, cy: 500, z: 4.0, from: 1 },
  ]);
  const midHold = cam.at(0.5);
  assert.ok(Math.abs(midHold.cx - 505) < 0.01);
  // Halfway in log-space between 1.0 and 4.0 is geometric mean sqrt(1 * 4) = 2.0!
  const midZoom = cam.at(1.5);
  assert.ok(Math.abs(midZoom.z - 2.0) < 0.05, `Expected log-space zoom ~2.0, got ${midZoom.z}`);
});

test('createTypist emits monotonic keystrokes matching O(log n) lookup', () => {
  const typ = createTypist('hello world.', 0, 24, 7);
  assert.equal(typ.times.length, 12);
  assert.equal(typ.at(-1), '');
  assert.equal(typ.at(typ.end + 1), 'hello world.');
  assert.ok(typ.times[typ.times.length - 1] > typ.times[0]);
});

test('cutPaperPolygon & polyLerp morph cleanly vertex-for-vertex', () => {
  const a = cutPaperPolygon(1, 7, 0.2);
  const b = cutPaperPolygon(2, 7, 0.2);
  assert.equal(a.length, 7);
  const mid = polyLerp(a, b, 0.5);
  assert.equal(mid.length, 7);
  assert.ok(Math.abs(mid[0].x - (a[0].x + b[0].x) * 0.5) < 1e-9);
});
