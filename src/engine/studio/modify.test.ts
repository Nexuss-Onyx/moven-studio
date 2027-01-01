import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getToolDefinitions, TOOL_REGISTRY } from '../../../server/tools/registry';
import { auditMvnProgram } from '../mvn/auditor';
import { compileMvn } from '../mvn/compiler';
import {
  applyModifyPlan,
  buildModifyContext,
  computeProjectChecksum,
  rollbackToRevision,
  sanitizeModifyPlan,
} from './modify';
import type { ModifyPlan } from './modifyTypes';
import {
  applyReviewUpgradeToProject,
  buildOptimisticSeedProject,
  recommendProductionDecision,
  selectSemanticTransition,
} from './sync';
import { PIPELINE_STAGES } from './types';

function makePlan(overrides: Partial<ModifyPlan>): ModifyPlan {
  return {
    id: overrides.id ?? `plan-test-${Date.now()}`,
    turnId: overrides.turnId ?? 'turn-1',
    strategy: overrides.strategy ?? 'patch',
    summary: overrides.summary ?? 'Test modification plan',
    rationale: overrides.rationale ?? 'Testing deterministic apply engine',
    affectedStages: overrides.affectedStages ?? [11],
    requiresTts: overrides.requiresTts ?? false,
    requiresResync: overrides.requiresResync ?? false,
    requiresRender: overrides.requiresRender ?? true,
    ops: overrides.ops ?? [],
    createdAt: overrides.createdAt ?? new Date().toISOString(),
    ...(overrides.restageFromStage !== undefined ? { restageFromStage: overrides.restageFromStage } : {}),
  };
}

test('1. mastering_adjust and bpm_adjust clamp correctly and update script.masteringPreset + program.bpm', () => {
  const project = buildOptimisticSeedProject();
  const plan = makePlan({
    ops: [
      {
        op: 'mastering_adjust',
        deltas: { warmthDb: 100, roomMix: 5, bedLevel: -2, outputTrimDb: -20 },
      },
      { op: 'bpm_adjust', delta: 99 },
    ],
  });

  const { project: next, skippedOps } = applyModifyPlan(project, plan, 'Boost warmth and tempo');
  assert.equal(skippedOps.length, 0);
  assert.equal(next.decision.mastering.warmthDb, 6);
  assert.equal(next.decision.mastering.roomMix, 0.45);
  assert.equal(next.decision.mastering.bedLevel, 0);
  assert.equal(next.decision.mastering.outputTrimDb, -6);
  assert.deepEqual(next.script.masteringPreset, next.decision.mastering);
  assert.equal(next.decision.bpm, 130);
  assert.equal(next.mvnProgram.bpm, 130);

  // Also test lower clamp for BPM
  const lowered = applyModifyPlan(next, makePlan({ ops: [{ op: 'bpm_set', value: 40 }] }));
  assert.equal(lowered.project.decision.bpm, 82);
  assert.equal(lowered.project.mvnProgram.bpm, 82);
});

test('2. act_set resolves by index/id and rejects bad transition into skippedOps', () => {
  const project = buildOptimisticSeedProject();
  const secondActId = project.mvnProgram.acts[1].id;

  const { project: next, skippedOps } = applyModifyPlan(
    project,
    makePlan({
      ops: [
        {
          op: 'act_set',
          actIndex: 0,
          patch: { title: 'Opening Spark', subtitle: 'Start right now', transitionIn: 'cut' },
        },
        {
          op: 'act_set',
          actId: secondActId,
          patch: {
            transitionIn: 'invalid_warp' as unknown as 'cut',
          },
        },
      ],
    })
  );

  assert.equal(next.mvnProgram.acts[0].title, 'Opening Spark');
  assert.equal(next.mvnProgram.acts[0].subtitle, 'Start right now');
  assert.equal(skippedOps.length, 1);
  assert.match(skippedOps[0].reason, /Invalid transitionIn/);
});

test('3. movement_set pause change + movements_replace set requiresResync and rebuild acts/cues/score', () => {
  const project = buildOptimisticSeedProject();

  const patched = applyModifyPlan(
    project,
    makePlan({
      strategy: 'patch',
      ops: [
        {
          op: 'movement_set',
          movementIndex: 0,
          patch: { intentionalPauseMs: 9000 },
        },
      ],
    })
  );
  assert.equal(patched.revision.requiresResync, true);
  assert.equal(patched.revision.requiresTts, true);
  assert.equal(patched.project.script.movements[0].intentionalPauseMs, 1500);

  const rewritten = applyModifyPlan(
    patched.project,
    makePlan({
      strategy: 'rewrite',
      ops: [
        {
          op: 'movements_replace',
          movements: [
            {
              id: 'rw-1',
              label: 'New Hook',
              spokenText: 'A quiet desk <breath> ready for a shared morning.',
              displayText: 'A quiet desk ready for a shared morning.',
              voiceStyle: 'Warm and close.',
              emotionalIntensity: 0.45,
              pace: 'conversational',
              intentionalPauseMs: 520,
              pauseIntent: 'breath_catch',
              craftNote: 'Tight rewrite.',
              crossfadeMs: 45,
            },
            {
              id: 'rw-2',
              label: 'New Build',
              spokenText: 'Two people press start and distraction falls away.',
              displayText: 'Two people press start and distraction falls away.',
              voiceStyle: 'Steady warm lift.',
              emotionalIntensity: 0.7,
              pace: 'flowing',
              intentionalPauseMs: 600,
              pauseIntent: 'dramatic_turn',
              craftNote: 'Carry momentum.',
              crossfadeMs: 50,
            },
            {
              id: 'rw-3',
              label: 'New Resolve',
              spokenText: 'Sprout. <breath> Focus better, together.',
              displayText: 'Sprout. Focus better, together.',
              voiceStyle: 'Unhurried smile.',
              emotionalIntensity: 0.5,
              pace: 'measured',
              intentionalPauseMs: 850,
              pauseIntent: 'cadence_close',
              craftNote: 'Clean brand hold.',
              crossfadeMs: 50,
            },
          ],
        },
      ],
    })
  );

  assert.equal(rewritten.revision.requiresResync, true);
  assert.equal(rewritten.project.script.movements.length, 3);
  assert.equal(rewritten.project.mvnProgram.acts.length, 3);
  assert.equal(rewritten.project.mvnProgram.voiceCues.length, 3);
  assert.ok((rewritten.project.mvnProgram.score?.events.length ?? 0) > 5);
});

test('4. closing_extend grows duration and final act end', () => {
  const project = buildOptimisticSeedProject();
  const initialDur = project.mvnProgram.duration;
  const initialLastEnd = project.mvnProgram.acts[project.mvnProgram.acts.length - 1].end;

  const { project: next } = applyModifyPlan(
    project,
    makePlan({ ops: [{ op: 'closing_extend', seconds: 2.5 }] })
  );

  const nextLastEnd = next.mvnProgram.acts[next.mvnProgram.acts.length - 1].end;
  assert.equal(nextLastEnd, Number((initialLastEnd + 2.5).toFixed(2)));
  assert.equal(next.mvnProgram.duration, Number((initialDur + 2.5).toFixed(2)));
});

test('5. revision appended with before/after checksums and rollbackToRevision restores exactly', () => {
  const project = buildOptimisticSeedProject();
  const originalChecksum = computeProjectChecksum(project);

  const applied = applyModifyPlan(
    project,
    makePlan({
      summary: 'Lift tempo and change title',
      ops: [
        { op: 'bpm_set', value: 118 },
        { op: 'program_meta_set', title: 'Sprout — Director Cut' },
        { op: 'mastering_adjust', deltas: { warmthDb: 1.0 } },
      ],
    }),
    'Make it snappier and warmer'
  );

  assert.equal(applied.revision.checksumBefore, originalChecksum);
  assert.notEqual(applied.revision.checksumAfter, applied.revision.checksumBefore);
  assert.equal(applied.project.revisions?.length, 1);

  const rolled = rollbackToRevision(applied.project, applied.revision.id);
  assert.equal(computeProjectChecksum(rolled.project), originalChecksum);
  assert.deepEqual(rolled.project.decision, project.decision);
  assert.deepEqual(rolled.project.script.movements, project.script.movements);
  assert.equal(rolled.project.mvnProgram.title, project.mvnProgram.title);
  assert.equal(rolled.project.mvnProgram.bpm, project.mvnProgram.bpm);
  assert.equal(rolled.project.revisions?.length, 2);
});

test('6. unknown op and missing targets are skipped without throwing', () => {
  const project = buildOptimisticSeedProject();
  const { skippedOps, revision } = applyModifyPlan(
    project,
    makePlan({
      ops: [
        { op: 'totally_unknown_op' } as unknown as ModifyPlan['ops'][number],
        { op: 'act_set', actId: 'does-not-exist', patch: { title: 'Nope' } },
        { op: 'movement_set', movementIndex: 99, patch: { label: 'Nope' } },
        { op: 'feedback_resolve', feedbackId: 'missing-fb', status: 'resolved' },
      ],
    })
  );

  assert.equal(skippedOps.length, 4);
  assert.equal(revision.appliedOps.length, 0);
  assert.equal(revision.skippedOps.length, 4);
});

test('7. legacy applyReviewUpgradeToProject remains compatible and clamps BPM 82..130', () => {
  const project = buildOptimisticSeedProject();
  const upgraded = applyReviewUpgradeToProject(project, project.reviewFindings[0]);
  assert.equal(upgraded.reviewFindings[0].applied, true);
  assert.equal(upgraded.decision.bpm, project.decision.bpm + 4);

  const high = applyReviewUpgradeToProject(project, {
    ...project.reviewFindings[0],
    patch: { bpmDelta: 80 },
  });
  assert.equal(high.decision.bpm, 130);

  const low = applyReviewUpgradeToProject(project, {
    ...project.reviewFindings[0],
    patch: { bpmDelta: -80 },
  });
  assert.equal(low.decision.bpm, 82);
});

test('8. registry parity: every registered tool has schema + handler and matches Instruction/TOOLS.md verbatim', () => {
  assert.equal(TOOL_REGISTRY.length, 14);
  for (const tool of TOOL_REGISTRY) {
    assert.ok(tool.name.length > 0);
    assert.ok(tool.description.length > 0);
    assert.equal(typeof tool.handler, 'function');
    assert.equal((tool.inputSchema as { type?: string }).type, 'object');
  }

  const toolsMdPath = path.resolve(process.cwd(), 'Instruction/TOOLS.md');
  const toolsMd = fs.readFileSync(toolsMdPath, 'utf8');
  const match = toolsMd.match(
    /<!-- MOVEN_TOOL_SCHEMAS_START -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- MOVEN_TOOL_SCHEMAS_END -->/
  );
  assert.ok(match, 'Instruction/TOOLS.md must include MOVEN_TOOL_SCHEMAS JSON block');

  const documented = JSON.parse(match[1]) as { tools: ReturnType<typeof getToolDefinitions> };
  const live = getToolDefinitions();
  assert.deepEqual(documented.tools, live);
});

test('pipeline stage model, semantic transitions, videoArchetype, and no runtime caps work together', () => {
  assert.equal(PIPELINE_STAGES.length, 11);
  assert.equal(PIPELINE_STAGES[2].id, 'research');
  assert.equal(PIPELINE_STAGES[2].index, 3);
  assert.equal(PIPELINE_STAGES[10].id, 'present');
  assert.equal(PIPELINE_STAGES[10].index, 11);

  const rec = recommendProductionDecision({
    idea: 'Launch film for a calm design studio',
    brandName: 'Quiet',
    collaboratorName: 'Alex',
    tagline: 'Design clearly.',
    keyDetails: 'Warm minimalist narrative',
    targetAudience: 'Founders',
    referenceVideoUrl: '',
    referenceNotes: '',
  });
  assert.equal(rec.decision.videoArchetype, rec.analysis.recommendedVideoType);

  assert.equal(selectSemanticTransition('turn', 'build', undefined, 'descriptive'), 'cross_morph');
  assert.equal(selectSemanticTransition('turn', 'build', undefined, 'storytelling'), 'iris_zoom_out');
  assert.equal(selectSemanticTransition('climax', 'tension', undefined, 'storytelling'), 'hard_obsidian');

  // Verify no 60s warning gate remains in compiler or auditor
  const project = buildOptimisticSeedProject();
  const longProgram = structuredClone(project.mvnProgram);
  longProgram.duration = 140;
  longProgram.acts[longProgram.acts.length - 1].end = 140;
  const compiled = compileMvn(longProgram);
  assert.equal(compiled.ok, true);
  assert.equal(compiled.diagnostics.some((d) => d.code === 'MVN_W001'), false);
  const audit = auditMvnProgram(longProgram);
  const extentCheck = audit.checks.find((c) => c.id === 'duration-envelope');
  assert.equal(extentCheck?.status, 'pass');

  // Compact context omits base64 audio
  const ctx = buildModifyContext(
    {
      ...project,
      audioAsset: {
        wavBase64: 'AAAA'.repeat(200),
      } as NonNullable<typeof project.audioAsset>,
    },
    'Test'
  );
  assert.equal(JSON.stringify(ctx).includes('AAAA'.repeat(50)), false);

  // Sanitizer strips unknown ops, clamps BPM, and recomputes flags
  const sanitized = sanitizeModifyPlan(
    {
      strategy: 'patch',
      summary: 'Mixed plan',
      rationale: 'Keep safe ops',
      affectedStages: [1, 99, 11],
      requiresTts: false,
      requiresResync: false,
      ops: [
        { op: 'hack_everything' },
        { op: 'bpm_set', value: 250 },
        { op: 'movement_set', movementIndex: 0, patch: { intentionalPauseMs: 99999 } },
      ],
    },
    project
  );
  assert.equal(sanitized.ops.length, 2);
  assert.equal((sanitized.ops[0] as { value: number }).value, 130);
  assert.equal(sanitized.requiresTts, true);
  assert.equal(sanitized.requiresResync, true);
  assert.deepEqual(sanitized.affectedStages, [1, 11]);
});
