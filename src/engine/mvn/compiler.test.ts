import test from 'node:test';
import assert from 'node:assert/strict';
import { compileMvn, deserializeMvn, serializeMvn } from './compiler';
import type { MvnSourceProgram } from './schema';

function makeProgram(overrides: Partial<MvnSourceProgram> = {}): MvnSourceProgram {
  return {
    id: 'film-test',
    title: 'Test Film',
    subtitle: 'A clear test',
    type: 'storytelling',
    rendererPreset: 'generic_scene_graph',
    duration: 12,
    bpm: 100,
    aspect: '16:9',
    defaultResolution: '480p',
    defaultFps: 30,
    seed: 1,
    author: '',
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'moven-dsl-ts',
    acts: [
      {
        id: 'a1',
        title: 'Opening',
        role: 'hook',
        start: 0,
        end: 4,
        preRollSec: 0.5,
        transitionIn: 'cut',
        subtitle: 'A clear opening.',
        palette: { bg: '#FAF8F4', primary: '#38D962', accent: '#F5A623', ink: '#171816' },
      },
      {
        id: 'a2',
        title: 'Middle',
        role: 'build',
        start: 4,
        end: 8,
        transitionIn: 'cross_morph',
        subtitle: 'A meaningful middle.',
        palette: { bg: '#FAF8F4', primary: '#38D962', accent: '#F5A623', ink: '#171816' },
      },
      {
        id: 'a3',
        title: 'Resolve',
        role: 'resolve',
        start: 8,
        end: 12,
        transitionIn: 'iris_cream_clear',
        subtitle: 'A calm ending.',
        palette: { bg: '#FAF8F4', primary: '#38D962', accent: '#F5A623', ink: '#171816' },
      },
    ],
    voiceCues: [{ id: 'v1', start: 0.2, end: 3.5, text: 'A clear opening.', emphasis: 'warm' }],
    soundCues: [{ id: 's1', time: 0.1, type: 'chime_bloom', gain: 0.4 }],
    assets: [],
    sourceCode: 'export const film = {};',
    palette: {
      cream: '#FAF8F4',
      ink: '#171816',
      emerald: '#38D962',
      emeraldLight: '#8CF4A5',
      amber: '#F5A623',
      cyan: '#26D0FE',
      indigo: '#232A5F',
      violet: '#6F3BE8',
      obsidian: '#090D0B',
      sunriseTop: '#5C2AE8',
      sunriseMid: '#F25FB2',
      sunriseGold: '#FFD166',
    },
    ...overrides,
  };
}

test('compileMvn produces a deterministic, auditable bundle', () => {
  const res = compileMvn(makeProgram());
  assert.equal(res.ok, true);
  assert.ok(res.bundle);
  assert.equal(res.bundle.magic, 'MVN2');
  assert.equal(res.bundle.program.rendererPreset, 'generic_scene_graph');
  assert.ok(res.bundle.checksum.length >= 16);
  assert.ok(res.bundle.ops.length > 5);
  assert.ok(res.bundle.audit.score > 0);
});

test('serializeMvn/deserializeMvn round-trips and preserves checksum', () => {
  const compiled = compileMvn(makeProgram());
  assert.ok(compiled.bundle);
  const raw = serializeMvn(compiled.bundle);
  const round = deserializeMvn(raw);
  assert.equal(round.ok, true);
  assert.ok(round.bundle);
  assert.equal(round.bundle.checksum, compiled.bundle.checksum);
  assert.equal(round.bundle.program.title, 'Test Film');
});

test('deserializeMvn rejects invalid magic header', () => {
  const bad = deserializeMvn(JSON.stringify({ magic: 'NOPE', program: makeProgram() }));
  assert.equal(bad.ok, false);
});

test('compileMvn fails on invalid act intervals', () => {
  const bad = makeProgram({ acts: [{ ...(makeProgram().acts[0]), start: 5, end: 2 }] as any });
  const res = compileMvn(bad);
  assert.equal(res.ok, false);
});

test('compileMvn accepts content-driven durations (no runtime cap)', () => {
  const long = makeProgram({ duration: 600, acts: [
    { ...(makeProgram().acts[0]), end: 300 },
    { ...(makeProgram().acts[2]), id: 'a2', start: 300, end: 600, role: 'resolve' as const },
  ] });
  const res = compileMvn(long);
  assert.equal(res.ok, true);
});
