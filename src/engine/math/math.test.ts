import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Easing,
  IntervalIndex,
  SpatialHashGrid,
  SpringPresets,
  buildBezierArcLengthLUT,
  buildNaturalCubicSpline,
  evalCubicBezier,
  evalCubicSpline,
  evalSpring,
  lutArcFractionToT,
  mixHexOkLch,
  squashStretchFromVelocity,
  withAlpha,
} from './index';

test('Gauss-Legendre arc-length LUT yields uniform segment spacing', () => {
  const curve = {
    p0: { x: 0, y: 0 },
    p1: { x: 20, y: 180 },
    p2: { x: 180, y: 180 },
    p3: { x: 200, y: 0 },
  };
  const lut = buildBezierArcLengthLUT(curve, 64);
  assert.ok(lut.totalLength > 260 && lut.totalLength < 400);

  // Midpoint u=0.5 should be symmetric at x ≈ 100
  const tMid = lutArcFractionToT(lut, 0.5);
  const pMid = evalCubicBezier(curve, tMid);
  assert.ok(Math.abs(pMid.x - 100) < 0.5, `Expected midpoint x~100, got ${pMid.x}`);

  // Equal arc steps produce roughly equal chord lengths
  const pts = [0, 0.25, 0.5, 0.75, 1].map((u) => evalCubicBezier(curve, lutArcFractionToT(lut, u)));
  const dists = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  const spread = Math.max(...dists) - Math.min(...dists);
  assert.ok(spread < 8, `Expected uniform chords, got spread ${spread}`);
});

test('Analytical damped harmonic oscillator handles underdamped, critical, and overdamped regimes in O(1)', () => {
  // Underdamped overshoots slightly and settles at target
  const underMid = evalSpring(0.18, 0, 100, SpringPresets.bouncy);
  const underLate = evalSpring(3.0, 0, 100, SpringPresets.bouncy);
  assert.ok(underMid.position > 0);
  assert.ok(Math.abs(underLate.position - 100) < 0.05);

  // Critically damped never overshoots target
  for (const t of [0.05, 0.1, 0.2, 0.4, 0.8, 1.5]) {
    const s = evalSpring(t, 0, 1, SpringPresets.critical);
    assert.ok(s.position >= 0 && s.position <= 1.0005, `Critical overshoot at t=${t}: ${s.position}`);
  }

  // Overdamped stays monotonic and converges
  const over = evalSpring(5.0, 0, 50, { stiffness: 100, damping: 45, mass: 1 });
  assert.ok(Math.abs(over.position - 50) < 0.5);
});

test('Area-preserving squash-and-stretch preserves determinant sx * sy == 1', () => {
  const { sx, sy } = squashStretchFromVelocity(400, 300);
  assert.ok(Math.abs(sx * sy - 1) < 1e-9);
  assert.ok(sy > 1 && sx < 1);
});

test('C² Natural Cubic Spline passes through every knot exactly', () => {
  const xs = [0, 1, 2.5, 4, 6];
  const ys = [0, 2, -1, 3, 1];
  const sp = buildNaturalCubicSpline(xs, ys);
  for (let i = 0; i < xs.length; i++) {
    const val = evalCubicSpline(sp, xs[i]);
    assert.ok(Math.abs(val - ys[i]) < 1e-9, `Knot mismatch at ${xs[i]}: ${val} vs ${ys[i]}`);
  }
});

test('SpatialHashGrid matches brute-force radius search', () => {
  const points = Array.from({ length: 120 }, (_, i) => ({
    id: i,
    x: (i * 37) % 500,
    y: (i * 73) % 500,
    radius: 4,
  }));
  const grid = new SpatialHashGrid(50);
  grid.build(points);
  const cx = 210;
  const cy = 240;
  const r = 65;
  const got = grid.queryRadius(cx, cy, r).map((p) => p.id).sort((a, b) => a - b);
  const expected = points
    .filter((p) => Math.hypot(p.x - cx, p.y - cy) <= r)
    .map((p) => p.id)
    .sort((a, b) => a - b);
  assert.deepEqual(got, expected);
});

test('IntervalIndex returns strictly active intervals', () => {
  const idx = new IntervalIndex([
    { id: 'a', start: 0, end: 5 },
    { id: 'b', start: 3, end: 8 },
    { id: 'c', start: 10, end: 15 },
    { id: 'd', start: 12, end: 20 },
  ]);
  assert.deepEqual(
    idx.query(4).map((x) => x.id),
    ['a', 'b']
  );
  assert.deepEqual(idx.query(9), []);
  assert.deepEqual(
    idx.query(14).map((x) => x.id),
    ['c', 'd']
  );
});

test('OkLCH interpolation & easing endpoints stay exact', () => {
  assert.equal(mixHexOkLch('#48DF65', '#F59E0B', 0), '#48DF65');
  assert.equal(mixHexOkLch('#48DF65', '#F59E0B', 1), '#F59E0B');
  const mid = mixHexOkLch('#48DF65', '#F59E0B', 0.5);
  assert.ok(mid.startsWith('rgb('));
  const midAlpha = withAlpha(mid, 0.25);
  assert.ok(!midAlpha.includes('NaN'), `withAlpha produced invalid color: ${midAlpha}`);
  assert.ok(midAlpha.startsWith('rgba('));
  assert.equal(Easing.sleekOut(0), 0);
  assert.equal(Easing.sleekOut(1), 1);
});
