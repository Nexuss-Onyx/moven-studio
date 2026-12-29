import test from 'node:test';
import assert from 'node:assert/strict';
import { compileMvn } from '../mvn/compiler';
import { auditMvnProgram } from '../mvn/auditor';
import { AGI_QUIET_DAWN_PROGRAM, QD_VO_PLACEMENTS, buildAgiQuietDawnProject } from './agiQuietDawn';

test('AGI Quiet Dawn hits exact 60.0s duration and 100.0 BPM beat grid', () => {
  assert.equal(AGI_QUIET_DAWN_PROGRAM.duration, 60.0);
  assert.equal(AGI_QUIET_DAWN_PROGRAM.bpm, 100.0);
  assert.equal(AGI_QUIET_DAWN_PROGRAM.acts.length, 7);
  for (const act of AGI_QUIET_DAWN_PROGRAM.acts) {
    const beatsStart = act.start / 0.6;
    const beatsEnd = act.end / 0.6;
    assert.ok(Math.abs(beatsStart - Math.round(beatsStart)) < 1e-6, `${act.id} start off beat`);
    assert.ok(Math.abs(beatsEnd - Math.round(beatsEnd)) < 1e-6, `${act.id} end off beat`);
  }
});

test('Voiceover placements never overlap and keep >= 3.0s resolve hold', () => {
  for (let i = 0; i < QD_VO_PLACEMENTS.length - 1; i++) {
    const currEnd = QD_VO_PLACEMENTS[i].startSec + QD_VO_PLACEMENTS[i].durationSec;
    const nextStart = QD_VO_PLACEMENTS[i + 1].startSec;
    assert.ok(currEnd < nextStart, `VO overlap between ${QD_VO_PLACEMENTS[i].id} and ${QD_VO_PLACEMENTS[i + 1].id}`);
  }
  const last = QD_VO_PLACEMENTS[QD_VO_PLACEMENTS.length - 1];
  const tailHold = AGI_QUIET_DAWN_PROGRAM.duration - (last.startSec + last.durationSec);
  assert.ok(tailHold >= 3.0, `Expected >= 3.0s closing hold, got ${tailHold.toFixed(2)}s`);
});

test('Compiled AGI Quiet Dawn MVN bundle passes audit cleanly', () => {
  const result = compileMvn(AGI_QUIET_DAWN_PROGRAM);
  assert.equal(result.ok, true);
  assert.ok(result.bundle);
  const audit = auditMvnProgram(AGI_QUIET_DAWN_PROGRAM);
  assert.ok(audit.score >= 90, `Expected audit >= 90, got ${audit.score}`);
  const proj = buildAgiQuietDawnProject();
  assert.equal(proj.script.method, 'narrative');
  assert.equal(proj.script.purpose, 'documentary');
  assert.equal(proj.script.voiceName, 'Charon');
});
