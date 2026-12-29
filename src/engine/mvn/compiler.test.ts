import test from 'node:test';
import assert from 'node:assert/strict';
import { AGI_STORY_PROGRAM, MOVEN_LOGO_IDENT_PROGRAM, MOVEN_PRODUCT_REEL_PROGRAM } from '../presets';
import { compileMvn, createActIndex, deserializeMvn, serializeMvn } from './compiler';
import { MVN_MAGIC, RESOLUTION_PRESETS } from './schema';
import { VIDEO_TAXONOMY } from './taxonomy';

test('Compiles voiceless AGI First Light .mvn program with zero errors and 100/100 audit', () => {
  const res = compileMvn(AGI_STORY_PROGRAM);
  assert.equal(res.ok, true);
  assert.ok(res.bundle);
  assert.equal(res.bundle.magic, MVN_MAGIC);
  assert.equal(res.bundle.metrics.actCount, 6);
  assert.equal(res.bundle.program.voiceCues.length, 0, 'Flagship AGI film must be voiceless');
  assert.ok(res.bundle.metrics.splineTableCount >= 4);
  assert.ok(res.bundle.metrics.bytecodeOpCount >= 20);
  assert.equal(res.bundle.checksum.length, 16);
  assert.ok(res.bundle.audit.passed, 'AGI film must pass all automated QA audit checks');
  assert.equal(res.bundle.audit.score, 100, `Expected perfect 100/100 audit score, got ${res.bundle.audit.score}`);
});

test('Single-file .mvn serialize/deserialize roundtrip preserves integrity', () => {
  const res = compileMvn(AGI_STORY_PROGRAM);
  assert.ok(res.bundle);
  const raw = serializeMvn(res.bundle);
  assert.ok(raw.startsWith('// MVN2 | MOVEN MOTION BUNDLE'));

  const parsed = deserializeMvn(raw);
  assert.equal(parsed.ok, true);
  assert.ok(parsed.bundle);
  assert.equal(parsed.bundle.checksum, res.bundle.checksum);
  assert.equal(parsed.bundle.program.id, 'agi-first-light');
});

test('Rejects malformed .mvn payloads cleanly', () => {
  const badMagic = deserializeMvn(JSON.stringify({ magic: 'NOPE', program: AGI_STORY_PROGRAM }));
  assert.equal(badMagic.ok, false);
  const badJson = deserializeMvn('{ broken');
  assert.equal(badJson.ok, false);
});

test('All preset programs compile and obey <= 60s short-form target', () => {
  for (const prog of [AGI_STORY_PROGRAM, MOVEN_PRODUCT_REEL_PROGRAM, MOVEN_LOGO_IDENT_PROGRAM]) {
    const res = compileMvn(prog);
    assert.equal(res.ok, true);
    assert.ok(prog.duration <= 60);
    assert.ok(VIDEO_TAXONOMY[prog.type]);
  }
});

test('Act sweep-line index locates exact movement at arbitrary timestamps', () => {
  const res = compileMvn(AGI_STORY_PROGRAM);
  assert.ok(res.bundle);
  const idx = createActIndex(res.bundle);
  assert.equal(idx.query(1.0)[0]?.id, 'act-1-singularity');
  assert.equal(idx.query(8.5)[0]?.id, 'act-2-inference');
  assert.equal(idx.query(14.5)[0]?.id, 'act-3-synthesis');
  assert.equal(idx.query(20.5)[0]?.id, 'act-4-ignition');
  assert.equal(idx.query(26.5)[0]?.id, 'act-5-stillness');
  assert.equal(idx.query(33.5)[0]?.id, 'act-6-resolve');
});

test('Export resolution ladder includes 360p through 4320p 8K', () => {
  const ids = RESOLUTION_PRESETS.map((r) => r.id);
  assert.deepEqual(ids, ['360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p']);
});
