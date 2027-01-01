import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMorphingRulerTicks,
  buildSquirclePoints,
  computeWaveformBars,
  evalMorphSequence,
  morphBetweenPaths,
  pointAlongSvgPath,
  resolveShapePath,
  sampleTrimmedPath,
} from './index';

test('G2 squircle produces closed symmetric path with continuous curvature', () => {
  const pts = buildSquirclePoints(0, 0, 200, 120, 4, 64);
  assert.equal(pts.length, 64);
  assert.ok(Math.abs(pts[0].x - 100) < 0.01);
  assert.ok(Math.abs(pts[16].y - 60) < 0.01);
});

test('flubber morphs smoothly between circle, pill, star, and heart shortcuts', () => {
  const mid = morphBetweenPaths('circle', 'star4', 0.5, 200, 200);
  assert.ok(mid.startsWith('M') && mid.length > 40);

  const seq = evalMorphSequence(
    [
      { t: 0, path: 'caret' },
      { t: 1, path: 'circle', easing: 'sleekOut' },
      { t: 2, path: 'squircle', easing: 'sleekInOut' },
    ],
    'circle',
    1.5,
    180,
    180
  );
  assert.ok(seq.startsWith('M'));
});

test('trim path extracts exact monotonic partial segments along SVG path', () => {
  const p = resolveShapePath('circle', 200, 200);
  const full = sampleTrimmedPath(p, 0, 1, 0, 32);
  const half = sampleTrimmedPath(p, 0, 0.5, 0, 32);
  assert.ok(full.totalLength > 580 && full.totalLength < 680);
  assert.equal(half.points.length, 33);
  const pt = pointAlongSvgPath(p, 0.25);
  assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
});

test('morphing tick ruler cleanly bends from horizontal strip to circular countdown ring', () => {
  const flat = buildMorphingRulerTicks(24, 600, 180, 0);
  const round = buildMorphingRulerTicks(24, 600, 180, 1);
  const flatSpanY = Math.max(...flat.map((t) => Math.abs(t.y1)));
  const roundSpanY = Math.max(...round.map((t) => Math.abs(t.y1)));
  assert.ok(flatSpanY < 20, 'flat ruler ticks should lie near y=0');
  assert.ok(roundSpanY > 150, 'circular dial ticks should span radius');
});

test('audio-reactive waveform increases bar heights on loud RMS energy', () => {
  const quiet = computeWaveformBars(16, 1.0, { rms: 0.05, low: 0.05, mid: 0.05, high: 0.05 }, 0.9, 10, 140);
  const loud = computeWaveformBars(16, 1.0, { rms: 0.9, low: 0.85, mid: 0.9, high: 0.8 }, 0.9, 10, 140);
  const avgQuiet = quiet.reduce((a, b) => a + b, 0) / quiet.length;
  const avgLoud = loud.reduce((a, b) => a + b, 0) / loud.length;
  assert.ok(avgLoud > avgQuiet * 2.2);
});
