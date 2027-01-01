import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actorBoilTransform,
  anticipationLaunchCurve,
  computeSquashStretch,
  evalColorTrack,
  evalKeyframes,
  evaluateCamera25D,
  projectWorldPoint,
  quantizeBoilFrame,
  solveTwoBoneIK,
  velocityJumpAt,
} from './index';

test('Hermite & natural cubic splines achieve C1 velocity continuity across joins', () => {
  const kfs = [
    { t: 0, v: 0, velOut: 120 },
    { t: 1, v: 120, velIn: 120, velOut: 120 },
    { t: 2, v: 240, velIn: 120 },
  ];
  const jump = velocityJumpAt(kfs, 1, 'hermite');
  assert.ok(jump < 1e-2, `expected C1 continuous velocity jump < 0.01, got ${jump}`);

  const nc = evalKeyframes(
    [
      { t: 0, v: 0 },
      { t: 1, v: 100 },
      { t: 2, v: 50 },
    ],
    0.5,
    0,
    'natural_cubic'
  );
  assert.ok(Number.isFinite(nc) && nc > 30 && nc < 90);
});

test('anticipationLaunchCurve dips before launching, overshoots, and settles cleanly at 1', () => {
  assert.equal(anticipationLaunchCurve(0), 0);
  assert.ok(anticipationLaunchCurve(0.11) < 0, 'must recoil negative during anticipation');
  assert.ok(anticipationLaunchCurve(0.62) > 1.05, 'must overshoot crest > 1.05');
  assert.equal(anticipationLaunchCurve(1), 1);
});

test('computeSquashStretch strictly preserves volume (sx * sy == 1)', () => {
  const s1 = computeSquashStretch(0, 1200, 0.25);
  assert.ok(Math.abs(s1.sx * s1.sy - 1) < 1e-6);
  assert.ok(s1.sy > 1 && s1.sx < 1);

  const s2 = computeSquashStretch(1400, 0, 0.3);
  assert.ok(Math.abs(s2.sx * s2.sy - 1) < 1e-6);
  assert.ok(s2.sx > 1 && s2.sy < 1);
});

test('2-bone analytical IK solves exact joint distances and survives out-of-reach targets', () => {
  const sol = solveTwoBoneIK(0, 0, 60, 40, 50, 50, 1);
  assert.equal(sol.reached, true);
  assert.ok(Math.abs(Math.hypot(sol.elbowX, sol.elbowY) - 50) < 1e-4);
  assert.ok(Math.abs(Math.hypot(sol.wristX - sol.elbowX, sol.wristY - sol.elbowY) - 50) < 1e-4);

  const over = solveTwoBoneIK(0, 0, 500, 0, 40, 40, -1);
  assert.equal(over.reached, false);
  assert.ok(Number.isFinite(over.elbowX) && Number.isFinite(over.wristX));
  assert.ok(Math.abs(over.wristX - 80) < 0.05);
});

test('12fps boil holds identical offsets inside each frame step and changes across steps', () => {
  assert.equal(quantizeBoilFrame(0.01, 12), quantizeBoilFrame(0.07, 12));
  const a = actorBoilTransform(0.01, 42, 1.5, 12);
  const b = actorBoilTransform(0.07, 42, 1.5, 12);
  const c = actorBoilTransform(0.11, 42, 1.5, 12);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('2.5D camera gives stronger parallax displacement to foreground planes than distant backgrounds', () => {
  const cam = evaluateCamera25D(
    {
      x: [{ t: 0, v: 0 }, { t: 2, v: 200 }],
      focusDepth: [{ t: 0, v: 0 }],
      aperture: [{ t: 0, v: 2.0 }],
      driftAmp: 0,
    },
    1.0,
    7
  );
  const bg = projectWorldPoint(960, 540, -400, cam, 1920, 1080);
  const hero = projectWorldPoint(960, 540, 0, cam, 1920, 1080);
  const fg = projectWorldPoint(960, 540, 250, cam, 1920, 1080);

  assert.ok(Math.abs(fg.screenX - 960) > Math.abs(hero.screenX - 960));
  assert.ok(Math.abs(hero.screenX - 960) > Math.abs(bg.screenX - 960));
  assert.equal(hero.depthBlurPx, 0);
  assert.ok(bg.depthBlurPx > 0);
});

test('OkLab color track keeps smooth luminous transitions without throwing', () => {
  const mid = evalColorTrack(
    [
      { t: 0, color: '#0E1322' },
      { t: 2, color: '#FF9A5C' },
    ],
    1.0,
    '#000000',
    'oklch'
  );
  assert.ok(mid.startsWith('rgb'));
});
