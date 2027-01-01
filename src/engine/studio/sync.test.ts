import test from 'node:test';
import assert from 'node:assert/strict';
import { auditMvnProgram } from '../mvn/auditor';
import { compileMvn } from '../mvn/compiler';
import { analyzeContinuity } from '../voice/prosody';
import {
  applyReviewUpgradeToProject,
  buildOptimisticSeedProject,
  recommendProductionDecision,
  syncScriptToMvnProgram,
} from './sync';

test('buildOptimisticSeedProject produces a valid audited .mvn film and clean continuity script', () => {
  const project = buildOptimisticSeedProject();
  const compiled = compileMvn(project.mvnProgram);

  assert.equal(compiled.ok, true);
  assert.ok(compiled.bundle);
  assert.equal(compiled.bundle.program.rendererPreset, 'generic_scene_graph');
  assert.ok(compiled.bundle.audit.score >= 85, `Expected audit score >= 85, got ${compiled.bundle.audit.score}`);

  const audit = auditMvnProgram(project.mvnProgram);
  assert.equal(audit.passed, true);

  const continuity = analyzeContinuity(project.script);
  assert.equal(continuity.hasRoboticChopPatterns, false);
  assert.ok(continuity.breathCueCount >= 4);
  assert.ok(continuity.continuityScore >= 85);
});

test('recommendProductionDecision maps briefs onto distinct scripting methods and delivery purposes', () => {
  const lecture = recommendProductionDecision({
    idea: 'A clear lesson teaching how distributed consensus works',
    brandName: 'Raft',
    collaboratorName: 'Sam',
    tagline: 'Consensus made visual.',
    keyDetails: 'Explain leader election and log replication',
    targetAudience: 'Engineers',
    referenceVideoUrl: '',
    referenceNotes: '',
  });
  assert.equal(lecture.decision.method, 'expository');
  assert.equal(lecture.decision.purpose, 'lesson_lecture');
  assert.equal(lecture.decision.resolution, '480p');
  assert.equal(lecture.decision.fps, 30);

  const doc = recommendProductionDecision({
    idea: 'A documentary essay on the origin of ocean currents',
    brandName: 'Drift',
    collaboratorName: 'Elena',
    tagline: 'The planet’s silent engine.',
    keyDetails: 'Sensory depth and cinema pacing',
    targetAudience: 'Curious viewers',
    referenceVideoUrl: '',
    referenceNotes: '',
  });
  assert.equal(doc.decision.method, 'descriptive');
  assert.equal(doc.decision.purpose, 'documentary');
});

test('syncScriptToMvnProgram aligns acts with script movements and enforces Frame 0 & closing hold', () => {
  const project = buildOptimisticSeedProject();
  const synced = syncScriptToMvnProgram(project.mvnProgram, project.script, {
    bpm: 110,
    aspect: '9:16',
    paletteKey: 'kinetic_editorial',
    brandName: 'Beacon',
  });

  assert.equal(synced.acts.length, project.script.movements.length);
  assert.equal(synced.bpm, 110);
  assert.equal(synced.aspect, '9:16');
  assert.ok((synced.acts[0].preRollSec ?? 0) >= 0.45);
  const last = synced.acts[synced.acts.length - 1];
  assert.ok(last.end - last.start >= 3.0);
  assert.ok((synced.score?.events.length ?? 0) > 10);
});

test('applyReviewUpgradeToProject applies warmth, BPM, and closing hold patches cleanly', () => {
  const project = buildOptimisticSeedProject();
  const initialWarmth = project.decision.mastering.warmthDb;
  const initialBpm = project.decision.bpm;
  const initialDur = project.mvnProgram.duration;

  let next = applyReviewUpgradeToProject(project, project.reviewFindings[0]);
  next = applyReviewUpgradeToProject(next, project.reviewFindings[1]);
  next = applyReviewUpgradeToProject(next, project.reviewFindings[2]);

  assert.equal(next.reviewFindings[0].applied, true);
  assert.equal(next.decision.bpm, initialBpm + 4);
  assert.equal(next.decision.mastering.warmthDb, Number((initialWarmth + 0.6).toFixed(1)));
  assert.ok(next.mvnProgram.duration > initialDur);
});
