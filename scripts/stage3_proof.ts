/**
 * Stage 3 End-to-End Proof Script (`scripts/stage3_proof.ts`)
 *
 * Runs one freeform brief through Stages 1–11 -> 2 finished films (.mvs, .mv2, .mvn,
 * master.wav, credits.md, REPORT/STAGE-1..11-*.md) -> 1 higher-quality rerender (same checksum)
 * -> 1 plain-language feedback revision -> copies proof artifacts into archive/stage3-proof/.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  executePipelineRun,
  rerenderVariantHigherQuality,
  submitRunFeedback,
} from '../server/pipeline/director.ts';
import { createRun, readRunArtifactBuffer, readRunArtifactText } from '../server/pipeline/store.ts';

async function main(): Promise<void> {
  const proofRoot = path.resolve(process.cwd(), 'archive', 'stage3-proof');
  const runsDir = path.join(proofRoot, 'runs');
  const reportsDir = path.join(proofRoot, 'reports');

  fs.rmSync(proofRoot, { recursive: true, force: true });
  fs.mkdirSync(runsDir, { recursive: true });
  fs.mkdirSync(reportsDir, { recursive: true });

  process.env.MOVEN_RUNS_DIR = runsDir;
  process.env.MOVEN_REPORT_DIR = reportsDir;

  const brief =
    'A calm documentary essay on coastal tidepools after winter storms. Show how small ecosystems rebuild between low and high tide with quiet clarity.';

  const created = createRun({
    brief,
    executionMode: 'deterministic',
    autoApproveGates: true,
  });

  console.log(`[proof] Created run ${created.runId} (${created.requestedVariantCount} ${created.variantCountSource})`);

  const delivered = await executePipelineRun(created.runId, {
    offlineAssetsOnly: true,
    triggerRemotionExport: false,
  });

  if (delivered.status !== 'done') {
    throw new Error(`Expected run status "done", got "${delivered.status}" (blocker: ${delivered.blocker?.reason ?? 'none'})`);
  }

  const initialChecksums = Object.fromEntries(
    delivered.variants.map((v) => [v.id, v.mvnChecksum]),
  );

  // Higher-quality re-render check (must keep exact same .mvn checksum!)
  const rerendered = await rerenderVariantHigherQuality(delivered.runId, 'v1', {
    resolution: '1080p',
    quality: 'high',
    fps: 30,
  });
  const rerenderChecksum = rerendered.variants.find((v) => v.id === 'v1')?.mvnChecksum;
  if (rerenderChecksum !== initialChecksums.v1) {
    throw new Error(`Re-render changed .mvn checksum (${initialChecksums.v1} -> ${rerenderChecksum})`);
  }

  // Plain-language feedback revision
  const revised = await submitRunFeedback(delivered.runId, {
    feedback: 'Make Version 1 slightly slower and warmer',
    variantId: 'v1',
  });
  if (revised.action !== 'applied') {
    throw new Error(`Expected feedback action "applied", got "${revised.action}"`);
  }

  // Copy key delivered artifacts to flat summary directory for easy inspection
  const deliveredDir = path.join(proofRoot, 'delivered');
  fs.mkdirSync(deliveredDir, { recursive: true });
  for (const v of delivered.variants) {
    const vDir = path.join(deliveredDir, v.id);
    fs.mkdirSync(vDir, { recursive: true });
    if (v.mvsPath) {
      const t = readRunArtifactText(delivered.runId, v.mvsPath);
      if (t) fs.writeFileSync(path.join(vDir, 'film.mvs'), t);
    }
    if (v.mv2Path) {
      const t = readRunArtifactText(delivered.runId, v.mv2Path);
      if (t) fs.writeFileSync(path.join(vDir, 'film.mv2'), t);
    }
    if (v.mvnPath) {
      const t = readRunArtifactText(delivered.runId, v.mvnPath);
      if (t) fs.writeFileSync(path.join(vDir, 'film.mvn'), t);
    }
    if (v.audioWavPath) {
      const b = readRunArtifactBuffer(delivered.runId, v.audioWavPath);
      if (b) fs.writeFileSync(path.join(vDir, 'master.wav'), b);
    }
    if (v.creditsPath) {
      const t = readRunArtifactText(delivered.runId, v.creditsPath);
      if (t) fs.writeFileSync(path.join(vDir, 'credits.md'), t);
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    runId: delivered.runId,
    brief,
    exportBaseline: delivered.exportBaseline,
    variantCount: delivered.variants.length,
    initialChecksums,
    rerenderChecksumPreserved: rerenderChecksum === initialChecksums.v1,
    rerenderProfile: rerendered.variants.find((v) => v.id === 'v1')?.exportProfile,
    feedbackRevision: {
      action: revised.action,
      activeRevision: revised.run.activeRevision,
      summary: revised.summary,
      priorRevisionCountV1: revised.run.variants.find((v) => v.id === 'v1')?.previousRevisions?.length ?? 0,
    },
    stagesCompleted: delivered.stages.map((s) => ({
      n: s.n,
      name: s.name,
      status: s.status,
      reportName: s.reportName,
    })),
    variants: delivered.variants.map((v) => ({
      id: v.id,
      label: v.label,
      durationSec: v.durationSec,
      auditPassed: v.auditPassed,
      auditScore: v.auditScore,
      resolvedAssetCount: v.resolvedAssetCount,
      mvnChecksum: v.mvnChecksum,
    })),
  };

  fs.writeFileSync(path.join(proofRoot, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('[proof] Stage 3 proof complete:', JSON.stringify(manifest, null, 2));
}

main().catch((err) => {
  console.error('[proof] FAILED:', err);
  process.exit(1);
});
