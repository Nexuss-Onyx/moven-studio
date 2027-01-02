import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { writeReport } from '../tools/reportStore.ts';
import { assembleStagePrompt, findDoctrineViolations, sanitizePromptText } from './prompts.ts';
import { createRunState, transitionStage } from './stageMachine.ts';

test('assembles stage prompts with core instructions, tools, stage doc, and zero runtime targets', () => {
  const prevReportDir = process.env.MOVEN_REPORT_DIR;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-prompt-test-'));
  process.env.MOVEN_REPORT_DIR = dir;
  try {
    let run = createRunState({ brief: 'An essay on architectural daylight.' }, 'run-prompt-001');
    const s1 = assembleStagePrompt(run, 1);
    assert.ok(s1.loadedFiles.includes('Instruction/System-Prompt.md'));
    assert.ok(s1.loadedFiles.includes('Instruction/TOOLS.md'));
    assert.equal(s1.doctrineClean, true, `Violations: ${s1.doctrineViolations.join(', ')}`);
    assert.ok(s1.systemPrompt.includes('CONTENT-DRIVEN') || s1.systemPrompt.includes('content-driven'));

    writeReport({
      sessionId: run.sessionId,
      name: 'STAGE-1-ANALYSIS.md',
      markdown: '# Stage 1\nCore insight verified.',
      json: { coreMessage: 'Light reveals form.' },
    });
    run = transitionStage(run, 1, 'running');
    run = transitionStage(run, 1, 'done');

    const s2 = assembleStagePrompt(run, 2);
    assert.ok(s2.approvedPriorReports.includes('STAGE-1-ANALYSIS.md'));
    assert.ok(s2.userPrompt.includes('Core insight verified.'));
    assert.equal(s2.doctrineClean, true, `Violations: ${s2.doctrineViolations.join(', ')}`);
  } finally {
    if (prevReportDir === undefined) delete process.env.MOVEN_REPORT_DIR;
    else process.env.MOVEN_REPORT_DIR = prevReportDir;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('sanitizePromptText removes banned runtime and word-count targets', () => {
  const dirty = 'Keep it under 2 min with a target duration and target spoken word count (~60 seconds total).';
  assert.ok(findDoctrineViolations(dirty).length >= 3);
  const cleaned = sanitizePromptText(dirty);
  assert.equal(findDoctrineViolations(cleaned).length, 0);
});
