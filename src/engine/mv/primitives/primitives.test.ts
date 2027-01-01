import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCamera,
  evaluateEasing,
  evaluateKeyframes,
  evaluateSpringProgress,
  evaluateSpringValue,
  evaluateTransform,
  evaluateTransition,
  MV_EASING_PRESETS,
  MV_TRANSITION_KINDS,
  computeSafeArea,
  computeFitRect,
} from './index';

test('all easing presets are deterministic and anchored at 0 and 1', () => {
  for (const preset of MV_EASING_PRESETS) {
    assert.equal(evaluateEasing(preset, -1), 0, `${preset} clamp < 0`);
    assert.equal(evaluateEasing(preset, 0), 0, `${preset} at 0`);
    assert.equal(evaluateEasing(preset, 1), 1, `${preset} at 1`);
    assert.equal(evaluateEasing(preset, 2.5), 1, `${preset} clamp > 1`);
    assert.equal(evaluateEasing(preset, 0.37), evaluateEasing(preset, 0.37), `${preset} repeatable`);
  }
  const bez = { type: 'bezier' as const, x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 };
  assert.equal(evaluateEasing(bez, 0.5), evaluateEasing(bez, 0.5));
  assert.ok(evaluateEasing(bez, 0.5) > 0.7 && evaluateEasing(bez, 0.5) < 0.9);
});

test('analytical spring solver is pure, deterministic, and settles near target', () => {
  const a = evaluateSpringValue(0.42, 10, 100, 'sleek');
  const b = evaluateSpringValue(0.42, 10, 100, 'sleek');
  assert.deepEqual(a, b);
  assert.equal(evaluateSpringValue(-0.5, 10, 100, 'snappy').value, 10);
  const settled = evaluateSpringProgress(3.0, 'critical');
  assert.ok(Math.abs(settled - 1) < 1e-3, `critical spring should settle cleanly, got ${settled}`);
});

test('keyframe interpolation handles clamping, stagger, delay, hold, and spring modes', () => {
  const track = [
    { t: 0, v: 0, easing: 'linear' as const },
    { t: 2, v: 100 },
  ];
  assert.equal(evaluateKeyframes(track, -5), 0);
  assert.equal(evaluateKeyframes(track, 0), 0);
  assert.equal(evaluateKeyframes(track, 1), 50);
  assert.equal(evaluateKeyframes(track, 2), 100);
  assert.equal(evaluateKeyframes(track, 99), 100);

  // Stagger + delay
  assert.equal(evaluateKeyframes(track, 1.5, 0, { delaySec: 0.5, staggerSec: 0.5, staggerIndex: 1 }), 25);

  // Hold mode
  const holdTrack = [
    { t: 0, v: 1, mode: 'hold' as const },
    { t: 1, v: 5 },
  ];
  assert.equal(evaluateKeyframes(holdTrack, 0.99), 1);
  assert.equal(evaluateKeyframes(holdTrack, 1.0), 5);
});

test('transform, safe-area, and fit helpers are pure and repeatable', () => {
  const state = evaluateTransform(
    { x: 0.5, y: 0.5, w: 0.5, h: 0.25, unit: 'norm', anchor: 'center' },
    1920,
    1080,
    { x: 20, y: -10, scale: 1.5, opacity: 2.0 }
  );
  assert.equal(state.originX, 980);
  assert.equal(state.originY, 530);
  assert.equal(state.width, 960);
  assert.equal(state.height, 270);
  assert.equal(state.opacity, 1); // clamped
  assert.equal(state.scaleX, 1.5);

  const safe16 = computeSafeArea(1920, 1080, '16:9');
  assert.ok(safe16.width > 1600 && safe16.height > 900);
  const cover = computeFitRect(1000, 1000, 0, 0, 1920, 1080, 'cover');
  assert.equal(cover.w, 1920);
  assert.equal(cover.h, 1920);
});

test('camera evaluation clamps zoom/focus and repeats identically', () => {
  const cam = {
    x: [{ t: 0, v: -40 }, { t: 4, v: 40 }],
    zoom: [{ t: 0, v: 0.05 }, { t: 4, v: 8 }],
    focusX: [{ t: 0, v: -2 }, { t: 4, v: 3 }],
  };
  const s0 = evaluateCamera(cam, 0);
  const s1 = evaluateCamera(cam, 4);
  assert.equal(s0.zoom, 0.25);
  assert.equal(s1.zoom, 4.0);
  assert.equal(s0.focusX, 0);
  assert.equal(s1.focusX, 1);
  assert.deepEqual(evaluateCamera(cam, 2), evaluateCamera(cam, 2));
});

test('all transitions return bounded, stable progress and alpha values', () => {
  for (const kind of MV_TRANSITION_KINDS) {
    for (const elapsed of [-1, 0, 0.15, 0.3, 0.55, 5]) {
      const tr = evaluateTransition({ kind, durationSec: 0.55 }, elapsed);
      assert.ok(tr.progress >= 0 && tr.progress <= 1.05, `${kind} progress bounded`);
      assert.ok(tr.incomingAlpha >= 0 && tr.incomingAlpha <= 1, `${kind} incomingAlpha bounded`);
      assert.ok(tr.outgoingAlpha >= 0 && tr.outgoingAlpha <= 1, `${kind} outgoingAlpha bounded`);
      assert.ok(tr.clipAmount >= 0 && tr.clipAmount <= 1, `${kind} clipAmount bounded`);
      assert.deepEqual(tr, evaluateTransition({ kind, durationSec: 0.55 }, elapsed));
    }
  }
});
