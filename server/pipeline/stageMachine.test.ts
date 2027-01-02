import assert from 'node:assert/strict';
import test from 'node:test';
import {
  affectedStagesForChange,
  approveStage,
  assertStageCanStart,
  clampVariantCount,
  clearRunBlocker,
  createRunState,
  extractRequestedVariantCount,
  resetStagesForRevision,
  setRunBlocker,
  summarizeRun,
  transitionStage,
} from './stageMachine.ts';

test('defaults to 2 variants and respects explicit 1-4 requests with clamping', () => {
  assert.deepEqual(extractRequestedVariantCount('A quiet film about coastal geology.'), {
    count: 2,
    source: 'default',
  });
  assert.deepEqual(extractRequestedVariantCount('Make 1 film about morning light.'), {
    count: 1,
    source: 'explicit',
  });
  assert.deepEqual(extractRequestedVariantCount('Deliver 3 versions of this story.'), {
    count: 3,
    source: 'explicit',
  });
  assert.deepEqual(extractRequestedVariantCount('Please create 9 versions for us.'), {
    count: 4,
    source: 'explicit',
  });
  assert.deepEqual(extractRequestedVariantCount('Give me one film only.'), {
    count: 1,
    source: 'explicit',
  });
  assert.equal(clampVariantCount(0), 1);
  assert.equal(clampVariantCount(99), 4);
  assert.equal(clampVariantCount(Number.NaN), 2);
});

test('empty brief creates a real Stage 1 blocker instead of proceeding', () => {
  const run = createRunState({ brief: '   ' }, 'run-empty-001');
  assert.equal(run.status, 'blocked');
  assert.equal(run.blocker?.code, 'empty_brief');
  assert.equal(run.blocker?.stage, 1);
  assert.throws(() => assertStageCanStart(run, 2));
});

test('enforces approval gates and rejects illegal stage transitions', () => {
  let run = createRunState(
    { brief: 'A film about how ocean tides shape sandstone cliffs.', autoApproveGates: false },
    'run-gates-001',
  );
  assert.equal(run.status, 'idle');
  assert.throws(() => assertStageCanStart(run, 2));
  assert.throws(() => transitionStage(run, 1, 'approved'));

  run = transitionStage(run, 1, 'running');
  assert.equal(run.status, 'running');
  run = transitionStage(run, 1, 'waiting_approval', { summary: 'Analysis ready.' });
  assert.equal(run.status, 'waiting_approval');
  assert.throws(() => assertStageCanStart(run, 2));

  run = approveStage(run, 1, 'tester');
  assert.equal(run.stages[0].status, 'approved');
  assert.doesNotThrow(() => assertStageCanStart(run, 2));
});

test('blocker set/clear and selective revision resets work cleanly', () => {
  let run = createRunState({ brief: 'Study of ceramic glazing techniques.' }, 'run-rev-001');
  run = transitionStage(run, 1, 'running');
  run = transitionStage(run, 1, 'done');
  run = setRunBlocker(run, {
    stage: 8,
    code: 'missing_required_asset',
    reason: 'Required hero photo missing.',
    needed: 'Attach photo.',
  });
  assert.equal(run.status, 'blocked');
  assert.equal(summarizeRun(run).hasBlocker, true);

  run = clearRunBlocker(run, 'pending');
  assert.equal(run.blocker, null);
  assert.equal(summarizeRun(run).hasBlocker, false);

  assert.deepEqual(affectedStagesForChange('rerender'), [10, 11]);
  assert.deepEqual(affectedStagesForChange('patch'), [8, 9, 10, 11]);
  assert.deepEqual(affectedStagesForChange('restage'), [7, 8, 9, 10, 11]);
  assert.deepEqual(affectedStagesForChange('rewrite'), [5, 6, 7, 8, 9, 10, 11]);

  const revised = resetStagesForRevision(run, [8, 9, 10, 11]);
  assert.equal(revised.activeRevision, 2);
  assert.equal(revised.currentStage, 8);
  assert.equal(revised.stages[0].status, 'done');
  assert.equal(revised.stages[7].status, 'pending');
});
