/**
 * Stage 1 Acceptance Proof Generator (`scripts/stage1_proof.ts`)
 *
 * Produces real, verifiable Stage 1 exit artifacts under `archive/stage1-proof/`:
 *   1. `film.mvs`         — Canonical `.mvs` script source (from golden documentary fixture)
 *   2. `film.mv`          — Canonical `.mv` motion program built from `.mvs`
 *   3. `film.mvn`         — Compiled deterministic `.mvn` (`MVN2`) bundle
 *   4. `film-export.mp4`  — Real headless Remotion render of the exact same `.mvn` bundle
 *   5. `proof-report.json`— Checksums, determinism checks, round-trip checks, frame hashes, ffprobe stats
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { GOLDEN_MVS_FIXTURES, parseMvs, serializeMvs } from '../src/engine/mvs';
import { buildMvFromMvs, evaluateRenderPlanFrame, parseMv, serializeMv } from '../src/engine/mv';
import { auditMvnProgram, compileMvToMvn, deserializeMvn, serializeMvn } from '../src/engine/mvn';
import { hashEvaluatedFrame } from '../src/engine/render/hashFrame';
import { renderBundleToFile } from '../server/render/exportService';
import { resolveOutputDimensions } from '../src/remotion/types';

const OUT_DIR = path.resolve(process.cwd(), 'archive', 'stage1-proof');

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. Canonical .mvs source
  const sourceDoc = GOLDEN_MVS_FIXTURES.documentary;
  const mvsText = serializeMvs(sourceDoc);
  const mvsParsed = parseMvs(mvsText);
  if (!mvsParsed.ok || !mvsParsed.document) {
    throw new Error(`MVS validation failed: ${JSON.stringify(mvsParsed.diagnostics)}`);
  }

  // 2. Build deterministic .mv motion program from .mvs
  const mvProgram = buildMvFromMvs(mvsParsed.document, {
    aspect: '16:9',
    fps: 24,
    resolution: '480p',
    stage: 'final',
    exportFormat: 'mp4',
    exportQuality: 'normal',
  });
  const mvText = serializeMv(mvProgram);
  const mvParsed = parseMv(mvText);
  if (!mvParsed.ok || !mvParsed.program) {
    throw new Error(`MV validation failed: ${JSON.stringify(mvParsed.diagnostics)}`);
  }

  // 3. Compile .mv -> .mvn twice and confirm identical checksum
  const compileA = compileMvToMvn(mvParsed.program);
  const compileB = compileMvToMvn(mvParsed.program);
  if (!compileA.ok || !compileA.bundle || !compileB.ok || !compileB.bundle) {
    throw new Error(`MVN compile failed: ${JSON.stringify(compileA.diagnostics)}`);
  }
  const bundle = compileA.bundle;
  const doubleCompileMatch = compileA.bundle.checksum === compileB.bundle.checksum;
  if (!doubleCompileMatch) {
    throw new Error(`Non-deterministic MVN compile: ${compileA.bundle.checksum} !== ${compileB.bundle.checksum}`);
  }

  // 4. Serialize/deserialize round-trip check
  const mvnText = serializeMvn(bundle);
  const roundTrip = deserializeMvn(mvnText);
  if (!roundTrip.ok || !roundTrip.bundle) {
    throw new Error(`MVN round-trip failed: ${JSON.stringify(roundTrip.diagnostics)}`);
  }
  const roundTripMatch = roundTrip.bundle.checksum === bundle.checksum;
  if (!roundTripMatch) {
    throw new Error(`MVN round-trip checksum mismatch: ${roundTrip.bundle.checksum} !== ${bundle.checksum}`);
  }

  // 5. Audit & frame evaluation determinism hashes (start / mid / end)
  const audit = auditMvnProgram(bundle.program, bundle.renderPlan);
  const plan = bundle.renderPlan;
  if (!plan) throw new Error('Compiled MVN bundle is missing renderPlan');

  const samplePoints = [
    { label: 'start', timeSec: 0 },
    { label: 'mid', timeSec: Number((plan.duration * 0.5).toFixed(3)) },
    { label: 'end', timeSec: plan.duration },
  ];
  const frameHashes = samplePoints.map((pt) => {
    const s1 = evaluateRenderPlanFrame(plan, pt.timeSec);
    const s2 = evaluateRenderPlanFrame(roundTrip.bundle!.renderPlan!, pt.timeSec);
    const h1 = hashEvaluatedFrame(s1);
    const h2 = hashEvaluatedFrame(s2);
    if (h1 !== h2) {
      throw new Error(`Frame hash mismatch at ${pt.label} (${pt.timeSec}s): ${h1} !== ${h2}`);
    }
    return {
      label: pt.label,
      timeSec: pt.timeSec,
      frameIndex: s1.frameIndex,
      activeSceneId: s1.activeScene?.sceneId ?? null,
      frameHash: h1,
      reopenedHashMatch: h1 === h2,
      warningCount: s1.warnings.length,
    };
  });

  // Save .mvs, .mv, .mvn artifacts
  const mvsPath = path.join(OUT_DIR, 'film.mvs');
  const mvPath = path.join(OUT_DIR, 'film.mv');
  const mvnPath = path.join(OUT_DIR, 'film.mvn');
  fs.writeFileSync(mvsPath, mvsText, 'utf8');
  fs.writeFileSync(mvPath, mvText, 'utf8');
  fs.writeFileSync(mvnPath, mvnText, 'utf8');

  // 6. Real Remotion headless render of the exact same .mvn bundle
  // Render a 6-second excerpt (144 frames at 24fps, 480p) covering opening + transition for crisp proof speed
  // while keeping the bundle's creative duration untouched.
  const fps = 24;
  const resolution = '480p' as const;
  const dims = resolveOutputDimensions(plan.aspect, resolution);
  const fullFrameCount = Math.ceil(plan.duration * fps);
  const proofFrames = Math.min(fullFrameCount, 96); // 4.0 seconds @ 24fps (Frame 0 + opening + motion)
  const mp4Path = path.join(OUT_DIR, 'film-export.mp4');

  console.log(`[proof] Rendering ${proofFrames}/${fullFrameCount} frames (${dims.width}x${dims.height} @ ${fps}fps) via Remotion renderer...`);
  const rendered = await renderBundleToFile(
    roundTrip.bundle,
    {
      format: 'mp4',
      quality: 'normal',
      resolution,
      width: dims.width,
      height: dims.height,
      fps,
      durationSec: plan.duration,
      totalFrames: proofFrames,
      showSafeZones: false,
    },
    mp4Path,
    (status, progress) => {
      if (progress === 5 || progress === 12 || progress % 25 === 0 || progress === 100) {
        console.log(`[proof] ${status}: ${progress}%`);
      }
    }
  );

  // 7. Inspect rendered MP4 with ffprobe
  let ffprobeSummary: Record<string, unknown> | null = null;
  try {
    const raw = execFileSync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=codec_name,pix_fmt,width,height,r_frame_rate,duration,nb_frames',
      '-show_entries', 'format=format_name,size,duration',
      '-of', 'json',
      mp4Path,
    ], { encoding: 'utf8' });
    ffprobeSummary = JSON.parse(raw);
  } catch (err) {
    ffprobeSummary = { error: err instanceof Error ? err.message : String(err) };
  }

  const report = {
    generatedAt: new Date().toISOString(),
    stage: 'Stage 1 — Film Language & Motion',
    fixtureId: sourceDoc.id,
    title: sourceDoc.title,
    checksum: bundle.checksum,
    doubleCompileMatch,
    roundTripMatch,
    auditScore: audit.score,
    auditPassed: audit.passed,
    auditChecks: audit.checks,
    durationSec: plan.duration,
    sceneCount: plan.scenes.length,
    layerCount: bundle.metrics.layerCount,
    captionCount: bundle.metrics.captionCount,
    assetSlotCount: plan.assets.length,
    frameHashes,
    export: {
      engine: 'remotion-renderer',
      path: 'archive/stage1-proof/film-export.mp4',
      width: dims.width,
      height: dims.height,
      fps,
      renderedFrames: proofFrames,
      fullFilmFrames: fullFrameCount,
      fileBytes: rendered.fileBytes,
      outputSha256: rendered.outputSha256,
      ffprobe: ffprobeSummary,
    },
    artifacts: {
      mvs: 'archive/stage1-proof/film.mvs',
      mv: 'archive/stage1-proof/film.mv',
      mvn: 'archive/stage1-proof/film.mvn',
      mp4: 'archive/stage1-proof/film-export.mp4',
    },
  };

  const reportPath = path.join(OUT_DIR, 'proof-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log('[proof] Stage 1 proof complete!');
  console.log(JSON.stringify({
    checksum: report.checksum,
    doubleCompileMatch,
    roundTripMatch,
    auditScore: report.auditScore,
    frameHashes: frameHashes.map((f) => `${f.label}:${f.frameHash}`),
    mp4Bytes: rendered.fileBytes,
    outputSha256: rendered.outputSha256,
    ffprobe: ffprobeSummary,
  }, null, 2));
}

main().catch((err) => {
  console.error('[proof] FAILED:', err);
  process.exit(1);
});
