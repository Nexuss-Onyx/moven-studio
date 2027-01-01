import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_MVS_FIXTURES } from '../mvs';
import { buildMvFromMvs, compileMvToRenderPlan, evaluateRenderPlanFrame } from './index';

test('compileMvToRenderPlan compiles valid .mv and surfaces unresolved asset-slot warnings', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary);
  const res = compileMvToRenderPlan(mv);
  assert.equal(res.ok, true);
  assert.ok(res.plan);
  assert.equal(res.plan.engineId, 'moven-render-plan-v1');
  assert.ok(res.plan.scenes.length === 4);
  assert.ok(res.plan.captions.length >= 4);
  assert.ok(res.diagnostics.some((d) => d.code === 'MV_ASSET_FALLBACK'));

  // Same input produces identical sourceHash
  const res2 = compileMvToRenderPlan(mv);
  assert.equal(res.plan.sourceHash, res2.plan?.sourceHash);
});

test('evaluateRenderPlanFrame is deterministic and safely clamps out-of-range timestamps', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.lesson);
  const { plan } = compileMvToRenderPlan(mv);
  assert.ok(plan);

  const fStart = evaluateRenderPlanFrame(plan, -10);
  const fZero = evaluateRenderPlanFrame(plan, 0);
  assert.equal(fStart.clampedTimeSec, 0);
  assert.deepEqual(fStart.activeScene, fZero.activeScene);

  const fEnd = evaluateRenderPlanFrame(plan, plan.duration);
  const fPast = evaluateRenderPlanFrame(plan, plan.duration + 999);
  assert.equal(fPast.clampedTimeSec, plan.duration);
  assert.deepEqual(fEnd.activeScene, fPast.activeScene);

  const mid1 = evaluateRenderPlanFrame(plan, plan.duration * 0.45);
  const mid2 = evaluateRenderPlanFrame(plan, plan.duration * 0.45);
  assert.deepEqual(mid1, mid2);
  assert.ok(mid1.activeScene);
  assert.ok(mid1.activeScene.layers.length >= 5);
});

test('transition state activates cleanly at scene boundary', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary);
  const { plan } = compileMvToRenderPlan(mv);
  assert.ok(plan);
  const secondSceneStart = plan.scenes[1].start;
  const during = evaluateRenderPlanFrame(plan, secondSceneStart + 0.15);
  assert.equal(during.transition.active, true);
  assert.ok(during.outgoingScene !== null);
  assert.equal(during.activeScene?.sceneId, plan.scenes[1].id);
});
