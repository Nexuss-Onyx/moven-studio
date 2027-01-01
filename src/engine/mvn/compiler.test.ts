import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_MVS_FIXTURES } from '../mvs';
import { buildMvFromMvs } from '../mv';
import { buildOptimisticSeedProject } from '../studio/sync';
import { compileMvToMvn, compileMvn, deserializeMvn, serializeMvn } from './compiler';

test('compileMvn produces a deterministic, auditable bundle', () => {
  const seed = buildOptimisticSeedProject();
  const r1 = compileMvn(seed.mvnProgram);
  const r2 = compileMvn(seed.mvnProgram);
  assert.equal(r1.ok, true);
  assert.ok(r1.bundle);
  assert.equal(r1.bundle.checksum, r2.bundle?.checksum);
  assert.equal(r1.bundle.audit.passed, true);
  assert.ok(r1.bundle.renderPlan);
  assert.equal(r1.bundle.renderPlan.engineId, 'moven-render-plan-v1');
  assert.ok(r1.bundle.audit.score >= 80);
});

test('compileMvToMvn produces identical checksum for same .mv input and preserves Stage 1 fields on round-trip', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary, { aspect: '16:9', fps: 30, resolution: '720p' });
  const c1 = compileMvToMvn(mv, {
    scriptRef: { id: GOLDEN_MVS_FIXTURES.documentary.id, version: '1.0.0', title: GOLDEN_MVS_FIXTURES.documentary.title },
  });
  const c2 = compileMvToMvn(mv, {
    scriptRef: { id: GOLDEN_MVS_FIXTURES.documentary.id, version: '1.0.0', title: GOLDEN_MVS_FIXTURES.documentary.title },
  });
  assert.equal(c1.ok, true);
  assert.ok(c1.bundle);
  assert.equal(c1.bundle.checksum, c2.bundle?.checksum);
  assert.ok(c1.bundle.renderPlan);
  assert.ok(c1.bundle.assetManifest && c1.bundle.assetManifest.length > 0);
  assert.ok(c1.bundle.captionTrack && c1.bundle.captionTrack.length >= 4);
  assert.ok(c1.bundle.exportProfile);
  assert.equal(c1.bundle.metrics.layerCount > 10, true);
  assert.equal(c1.bundle.audit.passed, true);

  // Full serialize -> deserialize round-trip preserves checksum and Stage 1 fields
  const text = serializeMvn(c1.bundle);
  const loaded = deserializeMvn(text);
  assert.equal(loaded.ok, true);
  assert.ok(loaded.bundle);
  assert.equal(loaded.bundle.checksum, c1.bundle.checksum);
  assert.equal(loaded.bundle.renderPlan?.scenes.length, mv.timeline.scenes.length);
  assert.equal(loaded.bundle.assetManifest?.length, c1.bundle.assetManifest?.length);
  assert.equal(loaded.bundle.captionTrack?.length, c1.bundle.captionTrack?.length);
  assert.equal(loaded.bundle.scriptRef?.id, GOLDEN_MVS_FIXTURES.documentary.id);
});

test('deserializeMvn migrates legacy MVN1 bundle cleanly', () => {
  const seed = buildOptimisticSeedProject();
  const res = compileMvn(seed.mvnProgram);
  assert.ok(res.bundle);
  const legacyObj = {
    magic: 'MVN1',
    version: '1.0.0',
    checksum: '0000000000000000',
    program: seed.mvnProgram,
  };
  const migrated = deserializeMvn(`// MVN1 | LEGACY\n${JSON.stringify(legacyObj)}`);
  assert.equal(migrated.ok, true);
  assert.ok(migrated.bundle);
  assert.equal(migrated.bundle.magic, 'MVN2');
  assert.ok(migrated.bundle.renderPlan);
  assert.ok(migrated.diagnostics.some((d) => d.code === 'MVN_MIGRATE_V1'));
});

test('deserializeMvn rejects invalid magic header', () => {
  const bad = deserializeMvn('// BAD\n{"magic":"BAD"}');
  assert.equal(bad.ok, false);
  assert.equal(bad.diagnostics[0]?.code, 'MVN_E011');
});

test('compileMvn fails on invalid act intervals', () => {
  const seed = buildOptimisticSeedProject();
  const broken = structuredClone(seed.mvnProgram);
  broken.acts[0].end = broken.acts[0].start;
  const res = compileMvn(broken);
  assert.equal(res.ok, false);
  assert.ok(res.diagnostics.some((d) => d.code === 'MVN_E004'));
});

test('compileMvn accepts content-driven durations (no runtime cap)', () => {
  const seed = buildOptimisticSeedProject();
  const longProgram = structuredClone(seed.mvnProgram);
  longProgram.duration = 420;
  longProgram.acts[longProgram.acts.length - 1].end = 420;
  const res = compileMvn(longProgram);
  assert.equal(res.ok, true);
  assert.equal(res.bundle?.program.duration, 420);
});
