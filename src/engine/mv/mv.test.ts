import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_MVS_FIXTURES } from '../mvs';
import { buildMvFromMvs, parseMv, serializeMv, validateMv } from './index';

test('buildMvFromMvs deterministically compiles all 4 golden .mvs fixtures into valid .mv programs', () => {
  for (const [name, mvs] of Object.entries(GOLDEN_MVS_FIXTURES)) {
    const mv1 = buildMvFromMvs(mvs, { aspect: '16:9', fps: 30, resolution: '720p' });
    const mv2 = buildMvFromMvs(mvs, { aspect: '16:9', fps: 30, resolution: '720p' });
    assert.equal(serializeMv(mv1), serializeMv(mv2), `${name} builder must be byte-deterministic`);

    const validation = validateMv(mv1);
    assert.equal(validation.ok, true, `${name} .mv should validate: ${JSON.stringify(validation.diagnostics)}`);
    assert.equal(mv1.timeline.durationMode, 'content');
    assert.ok(mv1.timeline.scenes.length === mvs.scenes.length);
  }
});

test('validateMv rejects invalid timing, missing refs, non-deterministic keys, weak opening & ending hold', () => {
  const base = buildMvFromMvs(GOLDEN_MVS_FIXTURES.product);
  const broken = structuredClone(base) as unknown as Record<string, unknown>;
  broken.eval = 'unsafe';

  const scenes = ((broken.timeline as Record<string, unknown>).scenes as Array<Record<string, unknown>>);
  scenes[0].start = 0.5;
  scenes[0].preRollSec = 0;
  scenes[scenes.length - 1].end = (scenes[scenes.length - 1].start as number) + 1.0; // too short ending hold
  (scenes[0].layers as Array<Record<string, unknown>>)[0].assetSlot = 'missing-slot';
  (scenes[0].transitionIn as Record<string, unknown>).kind = 'nonexistent_transition';

  const result = validateMv(broken);
  assert.equal(result.ok, false);
  const codes = new Set(result.diagnostics.filter((d) => d.level === 'error').map((d) => d.code));
  assert.ok(codes.has('MV_E090')); // forbidden key
  assert.ok(codes.has('MV_E070')); // opening scene must start at t=0
  assert.ok(codes.has('MV_E071')); // frame-0 preRollSec
  assert.ok(codes.has('MV_E072')); // ending hold
  assert.ok(codes.has('MV_E047')); // missing asset slot ref
  assert.ok(codes.has('MV_E060')); // invalid transition
});

test('serializeMv / parseMv round-trips canonically', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary);
  const raw = serializeMv(mv);
  const parsed = parseMv(raw);
  assert.equal(parsed.ok, true);
  assert.ok(parsed.program);
  assert.equal(serializeMv(parsed.program), raw);
});
