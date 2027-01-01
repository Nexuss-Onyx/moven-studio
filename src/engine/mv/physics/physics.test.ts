import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bakeParticleEmitter,
  evaluateRibbonGeometry,
  generateBotanicalScaffold,
  sampleBakedEmitter,
  sliceBranchByGrowth,
} from './index';

test('baked particle emitter produces bit-identical states for cold seek vs sequential seek', () => {
  const baked = bakeParticleEmitter(
    {
      id: 'burst-1',
      preset: 'burst',
      originX: 960,
      originY: 540,
      startSec: 1.0,
      endSec: 1.4,
      count: 24,
      seed: 42,
      colors: ['#FF6B4A', '#63D2FF'],
      deflectors: [
        { id: 'swat', atSec: 1.15, durationSec: 0.35, x: 960, y: 480, radiusPx: 180, impulseSpeed: 900 },
      ],
    },
    30
  );

  // Sequential pass
  for (let t = 0.8; t < 2.1; t += 0.1) sampleBakedEmitter(baked, t);
  const seq = sampleBakedEmitter(baked, 1.55);

  // Cold seek
  const cold = sampleBakedEmitter(baked, 1.55);
  assert.ok(cold.length > 0);
  assert.deepEqual(cold, seq);
});

test('botanical scaffold grows smoothly from zero to full branching blossoms', () => {
  const sc = generateBotanicalScaffold(960, 900, 600, 500, 101, 5);
  assert.equal(sc.branches.length, 5);
  assert.ok(sc.blossoms.length >= 10);
  assert.equal(sliceBranchByGrowth(sc.branches[0], 0).length, 0);
  assert.ok(sliceBranchByGrowth(sc.branches[0], 0.85).length >= 10);
});

test('ribbon geometry generates continuous bridge points and traveling energy beads', () => {
  const r = evaluateRibbonGeometry(400, 500, 1500, 520, 1.25, { beadCount: 4 });
  assert.equal(r.points.length, 37);
  assert.equal(r.beads.length, 4);
  assert.equal(Math.round(r.points[0].x), 400);
  assert.equal(Math.round(r.points[r.points.length - 1].x), 1500);
});
