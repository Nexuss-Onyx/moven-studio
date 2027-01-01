import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { rankAssetCandidates, type AssetCandidate } from '../../src/engine/assets/ranking';
import { MotionFilm } from '../../src/engine/mv/dsl';
import { AssetLocker } from './locker';
import { resolveSlotsForProgram } from './slotResolver';

test('rankAssetCandidates scores deterministically, breaks ties by id, and enforces commercialSafeOnly', () => {
  const slot = {
    id: 'hero-bg',
    kind: 'image' as const,
    query: 'forest studio desk daylight',
    source: 'unresolved' as const,
    constraints: {
      aspect: '16:9' as const,
      minWidth: 1280,
      minHeight: 720,
      commercialSafeOnly: true,
      moodHex: '#1B4332',
    },
  };
  const candidates: AssetCandidate[] = [
    {
      id: 'cand-nc',
      title: 'Forest studio desk daylight',
      provider: 'other',
      source: 'live',
      license: 'CC-BY-NC-4.0',
      width: 1920,
      height: 1080,
    },
    {
      id: 'cand-lowres',
      title: 'Forest studio desk daylight',
      provider: 'other',
      source: 'live',
      license: 'CC0-1.0',
      width: 640,
      height: 360,
    },
    {
      id: 'cand-b',
      title: 'Forest studio desk daylight minimal',
      provider: 'openverse',
      source: 'local-index',
      license: 'CC0-1.0',
      width: 1920,
      height: 1080,
      dominantHex: '#1D4635',
    },
    {
      id: 'cand-a',
      title: 'Forest studio desk daylight minimal',
      provider: 'openverse',
      source: 'local-index',
      license: 'CC0-1.0',
      width: 1920,
      height: 1080,
      dominantHex: '#1D4635',
    },
  ];
  const ranked = rankAssetCandidates(slot, candidates);
  assert.equal(ranked.length, 2, 'NC license and low-res candidate must be filtered out');
  assert.equal(ranked[0].candidate.id, 'cand-a', 'ties must break deterministically by id');
  assert.equal(ranked[1].candidate.id, 'cand-b');
  assert.equal(ranked[0].score, ranked[1].score);
});

test('resolveSlotsForProgram falls back procedurally offline and fails loudly on unresolved required font', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-resolver-test-'));
  try {
    const locker = new AssetLocker(dir);
    const film = new MotionFilm('resolver-test', { title: 'Resolver Proof' })
      .beat('b1', 'Intro', 'hook', 0, 5)
      .asset({ id: 'grade', kind: 'lut', query: 'warm-editorial', source: 'unresolved', required: true })
      .asset({ id: 'bg', kind: 'image', query: 'aurora daylight', source: 'unresolved', required: true })
      .asset({ id: 'mark', kind: 'svg', query: 'brand star', source: 'unresolved', required: true })
      .asset({ id: 'amb', kind: 'audio_ambience', query: 'room tone', source: 'unresolved', required: true })
      .build();

    const res = await resolveSlotsForProgram(film, { locker, offlineOnly: true });
    assert.equal(res.ok, true, JSON.stringify(res.diagnostics));
    assert.equal(res.resolvedAssets.entries.length, 4);
    assert.equal(res.credits.length, 4);
    assert.equal(res.resolvedAssets.offlineReady, true);

    // Re-running hits pinned SHA-256 directly from locker with zero drift
    const res2 = await resolveSlotsForProgram(res.updatedMv2, { locker, offlineOnly: true });
    assert.equal(res2.ok, true);
    assert.deepEqual(
      res2.resolvedAssets.entries.map((e) => e.sha256),
      res.resolvedAssets.entries.map((e) => e.sha256),
    );
    assert.ok(res2.diagnostics.every((d) => d.code === 'SLOT_PINNED_HIT'));

    // Required slot with no procedural generator fails explicitly
    const failFilm = new MotionFilm('fail-test', { title: 'Fail Proof' })
      .beat('b1', 'Intro', 'hook', 0, 5)
      .asset({ id: 'custom-font', kind: 'font', query: 'nonexistent-serif', source: 'unresolved', required: true })
      .build();
    const failRes = await resolveSlotsForProgram(failFilm, { locker, offlineOnly: true });
    assert.equal(failRes.ok, false);
    assert.ok(failRes.diagnostics.some((d) => d.code === 'SLOT_REQUIRED_UNRESOLVED'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
