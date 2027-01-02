import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { deserializeMvn } from '../../src/engine/mvn/compiler.ts';
import {
  detectQualityRerenderRequest,
  executePipelineRun,
  executeSingleStage,
  rerenderVariantHigherQuality,
  submitRunFeedback,
} from './director.ts';
import { createRun, getRun, readRunArtifactBuffer, readRunArtifactText } from './store.ts';

function withIsolatedDirs(fn: () => Promise<void>): Promise<void> {
  const prevRuns = process.env.MOVEN_RUNS_DIR;
  const prevReports = process.env.MOVEN_REPORT_DIR;
  const runsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-dir-runs-'));
  const reportsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-dir-reports-'));
  process.env.MOVEN_RUNS_DIR = runsDir;
  process.env.MOVEN_REPORT_DIR = reportsDir;
  return fn().finally(() => {
    if (prevRuns === undefined) delete process.env.MOVEN_RUNS_DIR;
    else process.env.MOVEN_RUNS_DIR = prevRuns;
    if (prevReports === undefined) delete process.env.MOVEN_REPORT_DIR;
    else process.env.MOVEN_REPORT_DIR = prevReports;
    fs.rmSync(runsDir, { recursive: true, force: true });
    fs.rmSync(reportsDir, { recursive: true, force: true });
  });
}

test('full deterministic 11-stage run delivers 2 variants, reports, credits, rerender parity, and selective revision', async () => {
  await withIsolatedDirs(async () => {
    const created = createRun({
      brief: 'A calm documentary essay on how morning fog lifts over coastal cedar forests. Show slow atmospheric light and quiet field textures.',
      executionMode: 'deterministic',
      autoApproveGates: true,
    });

    const finished = await executePipelineRun(created.runId, {
      offlineAssetsOnly: true,
      triggerRemotionExport: false,
    });

    assert.equal(finished.status, 'done');
    assert.equal(finished.variants.length, 2);
    assert.equal(finished.variants[0].label, 'Version 1');
    assert.equal(finished.variants[1].label, 'Version 2');
    assert.deepEqual(finished.exportBaseline, {
      resolution: '480p',
      fps: 30,
      quality: 'normal',
      aspect: '16:9',
      format: 'mp4',
    });

    for (const v of finished.variants) {
      assert.ok(v.mvsPath);
      assert.ok(v.mv2Path);
      assert.ok(v.mvnPath);
      assert.ok(v.audioWavPath);
      assert.ok(v.creditsPath);
      assert.ok(v.mvnChecksum);
      assert.ok((v.resolvedAssetCount ?? 0) >= 1, `Expected bound assets for ${v.label}, got ${v.resolvedAssetCount}`);

      const creditsText = readRunArtifactText(finished.runId, v.creditsPath!);
      assert.ok(creditsText && creditsText.length > 0);

      const mvnText = readRunArtifactText(finished.runId, v.mvnPath!);
      assert.ok(mvnText);
      const parsed = deserializeMvn(mvnText!);
      assert.equal(parsed.ok, true);
      assert.ok(parsed.bundle);

      const wav = readRunArtifactBuffer(finished.runId, v.audioWavPath!);
      assert.ok(wav && wav.length > 44);
    }

    // All 11 stages should be complete with report paths
    assert.equal(finished.stages.length, 11);
    for (const s of finished.stages) {
      assert.ok(s.status === 'done' || s.status === 'approved', `Stage ${s.n} status=${s.status}`);
      assert.ok(s.reportPath, `Stage ${s.n} missing reportPath`);
    }

    // Higher quality rerender preserves EXACT SAME .mvn checksum
    const originalChecksum = finished.variants[0].mvnChecksum;
    const rerendered = await rerenderVariantHigherQuality(finished.runId, 'v1', {
      resolution: '1080p',
      quality: 'high',
      fps: 30,
    });
    assert.equal(rerendered.variants[0].mvnChecksum, originalChecksum);
    assert.equal(rerendered.variants[0].exportProfile.resolution, '1080p');
    assert.equal(rerendered.variants[0].exportProfile.quality, 'high');

    // Feedback restage bumps revision and archives prior revision
    const fb = await submitRunFeedback(finished.runId, {
      feedback: 'Make Version 1 slower and warmer',
      variantId: 'v1',
    });
    assert.equal(fb.action, 'applied');
    assert.ok(fb.run.activeRevision > rerendered.activeRevision);
    assert.ok((fb.run.variants[0].previousRevisions?.length ?? 0) >= 1);

    // Rewrite-class feedback triggers real confirmation blocker
    const rw = await submitRunFeedback(finished.runId, {
      feedback: 'Completely rewrite the story from scratch with a different angle',
      variantId: 'v1',
    });
    assert.equal(rw.action, 'awaiting_confirmation');
    assert.equal(rw.run.status, 'blocked');
    assert.equal(rw.run.blocker?.code, 'rewrite_confirmation');
  });
});

test('unreadable attachment surfaces real Stage 1 blocker', async () => {
  await withIsolatedDirs(async () => {
    const created = createRun({
      brief: 'Film using attached research notes.',
      attachments: [
        {
          id: 'att-bad',
          name: 'corrupt.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 0,
          kind: 'document',
          unreadableReason: 'File is empty (0 bytes).',
        },
      ],
      executionMode: 'deterministic',
    });
    const blocked = await executeSingleStage(created.runId, 1);
    assert.equal(blocked.status, 'blocked');
    assert.equal(blocked.blocker?.code, 'unreadable_attachment');
    assert.equal(getRun(created.runId)?.status, 'blocked');
  });
});

test('detectQualityRerenderRequest identifies quality upgrades accurately', () => {
  assert.equal(detectQualityRerenderRequest('Give me higher quality in 4k').isRerender, true);
  assert.equal(detectQualityRerenderRequest('Give me higher quality in 4k').resolution, '2160p');
  assert.equal(detectQualityRerenderRequest('Make the pacing calmer').isRerender, false);
});
