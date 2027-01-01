import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_MVS_FIXTURES } from '../../src/engine/mvs';
import { buildMvFromMvs } from '../../src/engine/mv';
import { compileMvToMvn, serializeMvn } from '../../src/engine/mvn';
import { validateAndResolveExportRequest } from './exportService';

test('validateAndResolveExportRequest validates valid .mvn export config deterministically', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary, { aspect: '16:9', fps: 30, resolution: '720p' });
  const { bundle } = compileMvToMvn(mv);
  assert.ok(bundle);

  const res = validateAndResolveExportRequest({
    serializedMvn: serializeMvn(bundle),
    format: 'mp4',
    quality: 'normal',
    resolution: '480p',
    fps: 30,
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.config.width % 2, 0);
    assert.equal(res.config.height % 2, 0);
    assert.equal(res.config.width, 854);
    assert.equal(res.config.height, 480);
    assert.equal(res.bundle.checksum, bundle.checksum);
    assert.ok(res.config.totalFrames > 100);
  }
});

test('validateAndResolveExportRequest rejects invalid format, fps, and missing bundle', () => {
  const noBundle = validateAndResolveExportRequest({ format: 'mp4' });
  assert.equal(noBundle.ok, false);

  const badFormat = validateAndResolveExportRequest({ serializedMvn: '{}', format: 'avi' });
  assert.equal(badFormat.ok, false);

  const badFps = validateAndResolveExportRequest({ serializedMvn: '{}', fps: 240 });
  assert.equal(badFps.ok, false);
});
