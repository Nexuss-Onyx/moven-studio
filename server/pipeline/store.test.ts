import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createRun,
  deleteRun,
  getRun,
  listRuns,
  readRunArtifactBuffer,
  readRunArtifactText,
  resolveRunArtifactPath,
  updateRun,
  writeRunArtifact,
} from './store.ts';

function withTempRunsDir(fn: () => void): void {
  const prev = process.env.MOVEN_RUNS_DIR;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-runs-test-'));
  process.env.MOVEN_RUNS_DIR = dir;
  try {
    fn();
  } finally {
    if (prev === undefined) delete process.env.MOVEN_RUNS_DIR;
    else process.env.MOVEN_RUNS_DIR = prev;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('create, read, update, list, artifact I/O, and delete round-trip', () => {
  withTempRunsDir(() => {
    const created = createRun({ brief: 'Calm documentary on timber joinery.' });
    assert.ok(created.runId.startsWith('run-'));
    assert.equal(getRun(created.runId)?.brief, 'Calm documentary on timber joinery.');

    const updated = updateRun(created.runId, (r) => ({ ...r, title: 'Timber Joinery' }));
    assert.equal(updated.title, 'Timber Joinery');

    const listed = listRuns();
    assert.equal(listed.length, 1);
    assert.equal(listed[0].title, 'Timber Joinery');

    writeRunArtifact(created.runId, 'variants/v1/rev-1/film.mvs', '{"mvs":"test"}');
    assert.equal(readRunArtifactText(created.runId, 'variants/v1/rev-1/film.mvs'), '{"mvs":"test"}');

    writeRunArtifact(created.runId, 'variants/v1/rev-1/bin.wav', Buffer.from([1, 2, 3, 4]));
    assert.deepEqual(readRunArtifactBuffer(created.runId, 'variants/v1/rev-1/bin.wav'), Buffer.from([1, 2, 3, 4]));

    assert.equal(deleteRun(created.runId), true);
    assert.equal(getRun(created.runId), null);
  });
});

test('rejects invalid runIds and path traversal attempts', () => {
  withTempRunsDir(() => {
    const created = createRun({ brief: 'Test confinement.' });
    assert.throws(() => resolveRunArtifactPath('../evil', 'run.json'));
    assert.throws(() => resolveRunArtifactPath(created.runId, '../secret.txt'));
    assert.throws(() => resolveRunArtifactPath(created.runId, '/etc/passwd'));
    assert.throws(() => resolveRunArtifactPath(created.runId, 'a\\b.txt'));
    assert.equal(getRun('../evil'), null);
  });
});
