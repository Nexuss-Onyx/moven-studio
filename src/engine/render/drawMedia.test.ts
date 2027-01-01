import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMediaFraming,
  computeMediaGridBoxes,
  computeMockupAperture,
  evaluateVideoSourceTimeSec,
  resolveTrackedFocalTarget,
} from './drawMedia';
import type { EvaluatedActorState } from '../mv/v2/schema';

test('computeMediaFraming keeps Ken Burns focal crop safely inside source image bounds', () => {
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const r = computeMediaFraming(1920, 1080, 1280, 720, {
      fit: 'cover',
      crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
      kenBurns: { fromZoom: 1.0, toZoom: 1.35, fromX: 0.0, fromY: 0.0, toX: 1.0, toY: 1.0 },
    }, p);
    assert.ok(r.sx >= 192 - 0.01 && r.sy >= 108 - 0.01, `sx/sy stayed inside crop at p=${p}`);
    assert.ok(r.sx + r.sw <= 1920 * 0.9 + 0.01, `right edge stayed inside crop at p=${p}`);
    assert.ok(r.sy + r.sh <= 1080 * 0.9 + 0.01, `bottom edge stayed inside crop at p=${p}`);
    assert.ok(!Number.isNaN(r.sx) && !Number.isNaN(r.sw));
  }
});

test('evaluateVideoSourceTimeSec matches exact trim, playbackRate, loop, and freezeAtSec', () => {
  assert.equal(evaluateVideoSourceTimeSec(2, 10, { trimInSec: 1, trimOutSec: 6, playbackRate: 1.5 }), 4);
  assert.equal(evaluateVideoSourceTimeSec(6, 10, { trimInSec: 1, trimOutSec: 5, playbackRate: 1, loop: true }), 3);
  assert.equal(evaluateVideoSourceTimeSec(9, 10, { trimInSec: 1, trimOutSec: 5, playbackRate: 1, loop: false }), 5);
  assert.equal(evaluateVideoSourceTimeSec(3.5, 10, { trimInSec: 1, trimOutSec: 8, freezeAtSec: 2.75 }), 2.75);
});

test('computeMediaGridBoxes produces non-overlapping bounds for 2-up, 3-up, and bento-4', () => {
  for (const layout of ['2-up', '3-up', 'bento-4'] as const) {
    const boxes = computeMediaGridBoxes(layout, 1600, 900, 20);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
        const overlapY = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
        assert.ok(!(overlapX > 0.5 && overlapY > 0.5), `${layout} cells ${i} and ${j} must not overlap`);
      }
    }
  }
  const pip = computeMediaGridBoxes('pip', 1600, 900, 20);
  assert.equal(pip.length, 2);
  assert.ok(pip[1].w < pip[0].w);
});

test('computeMockupAperture fits cleanly inside all 4 device kinds', () => {
  for (const kind of ['phone', 'laptop', 'browser', 'tablet'] as const) {
    const ap = computeMockupAperture(kind, 600, 800);
    assert.ok(ap.aw > 0 && ap.aw < 600);
    assert.ok(ap.ah > 0 && ap.ah < 800);
  }
});

test('resolveTrackedFocalTarget follows media actor Ken Burns and zoom', () => {
  const mediaState = {
    actor: {
      id: 'hero-photo',
      kind: 'media',
      enterSec: 0,
      exitSec: 10,
      zDepth: 0,
      x: 960,
      y: 540,
      w: 1000,
      h: 600,
      payload: {
        kind: 'media',
        assetSlot: 'img',
        mediaKind: 'image',
        edit: { kenBurns: { fromZoom: 1, toZoom: 1.2, fromX: 0.2, fromY: 0.5, toX: 0.8, toY: 0.5 } },
      },
    },
    active: true,
    localTime: 5,
    worldX: 960,
    worldY: 540,
    worldZ: 0,
    w: 1000,
    h: 600,
    scaleX: 1,
    scaleY: 1,
    rotationDeg: 0,
    opacity: 1,
    blurPx: 0,
    trimStart: 0,
    trimEnd: 1,
    trimOffset: 0,
    morphProgress: 0,
    progress: 0.5,
    value: 0,
    glow: 0,
    expressionWeight: 0,
    velocityX: 0,
    velocityY: 0,
    screenX: 960,
    screenY: 540,
    screenScale: 1,
    depthBlurPx: 0,
  } as EvaluatedActorState;

  const p0 = resolveTrackedFocalTarget(
    { kind: 'callout', title: 'Focus', targetX: 0, targetY: 0, anchorX: 0, anchorY: 0, color: '#fff', textColor: '#fff', fontFamily: 'Inter', trackMediaActorId: 'hero-photo' },
    [mediaState],
    0,
  )!;
  const p1 = resolveTrackedFocalTarget(
    { kind: 'callout', title: 'Focus', targetX: 0, targetY: 0, anchorX: 0, anchorY: 0, color: '#fff', textColor: '#fff', fontFamily: 'Inter', trackMediaActorId: 'hero-photo' },
    [mediaState],
    10,
  )!;
  assert.ok(p1.targetScreenX > p0.targetScreenX + 500, 'tracked focal point should pan smoothly across clip');
});
