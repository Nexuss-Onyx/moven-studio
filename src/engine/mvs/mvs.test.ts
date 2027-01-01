import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOLDEN_MVS_FIXTURES,
  mvsToScenePlan,
  normalizeMvs,
  parseMvs,
  serializeMvs,
  validateMvs,
  type MvsDocument,
} from './index';

test('all 4 golden .mvs fixtures pass strict validation and parsing', () => {
  for (const [name, fixture] of Object.entries(GOLDEN_MVS_FIXTURES)) {
    const validation = validateMvs(fixture);
    assert.equal(validation.ok, true, `${name} should validate cleanly: ${JSON.stringify(validation.diagnostics)}`);
    const parsed = parseMvs(fixture);
    assert.equal(parsed.ok, true, `${name} should parse cleanly`);
    assert.ok(parsed.document);
    assert.equal(parsed.document.mvs, 'MVS1');
    assert.ok(parsed.document.scenes.length >= 3);
  }
});

test('invalid .mvs fixtures fail with actionable path and reason', () => {
  const bad = {
    mvs: 'WRONG',
    version: '2.0.0',
    id: '',
    title: '',
    subtitle: 123,
    brief: { idea: '', audience: '', keyDetails: '' },
    intent: { method: 'unknown', purpose: 'bad', toneKeywords: [], corePromise: '', emotionalArc: '' },
    voice: {},
    scenes: [
      {
        id: 'dup',
        label: 'A',
        role: 'invalid_role',
        narration: { spokenText: 'hi', displayText: 'hi' },
        onScreenText: {},
        visualIntent: '',
        pauseIntent: 'bad_pause',
        emphasis: 'bad_emphasis',
        assetHints: [{ kind: 'bogus', description: '' }],
      },
      {
        id: 'dup',
        label: 'B',
        role: 'resolve',
        narration: { spokenText: 'bye', displayText: 'bye' },
        onScreenText: {},
        visualIntent: 'ok',
        pauseIntent: 'landing_hold',
        emphasis: 'warm',
        assetHints: [],
      },
    ],
    captions: { enabled: 'yes' },
    metadata: { createdAt: '', updatedAt: '', authoringSource: 'alien' },
    eval: 'console.log(1)',
  };

  const result = validateMvs(bad);
  assert.equal(result.ok, false);
  const paths = new Set(result.diagnostics.filter((d) => d.level === 'error').map((d) => d.path));
  assert.ok(paths.has('$.mvs'));
  assert.ok(paths.has('$.version'));
  assert.ok(paths.has('$.eval'));
  assert.ok(paths.has('$.scenes[0].role'));
  assert.ok(paths.has('$.scenes[1].id'));
  assert.ok(paths.has('$.scenes[0].assetHints[0].kind'));
  assert.ok(paths.has('$.captions'));
  assert.ok(result.diagnostics.every((d) => d.reason.length > 5 && d.path.startsWith('$')));
});

test('malformed JSON string returns MVS_E000 diagnostic', () => {
  const parsed = parseMvs('{not valid json');
  assert.equal(parsed.ok, false);
  assert.equal(parsed.document, null);
  assert.equal(parsed.diagnostics[0].code, 'MVS_E000');
  assert.equal(parsed.diagnostics[0].path, '$');
});

test('normalizeMvs cleans text, strips spoken markup for display fallback, and produces deterministic scene plan', () => {
  const messy: MvsDocument = {
    ...structuredClone(GOLDEN_MVS_FIXTURES.product),
    id: '  My Product!! ',
    scenes: GOLDEN_MVS_FIXTURES.product.scenes.map((s, idx) => ({
      ...s,
      id: idx === 0 ? 'Same ID' : idx === 1 ? 'Same ID' : s.id,
      narration: {
        spokenText: '  Hello   world <breath>   now .  ',
        displayText: '',
      },
    })),
  };

  const n1 = normalizeMvs(messy);
  const n2 = normalizeMvs(messy);
  assert.deepEqual(n1, n2);
  assert.equal(n1.id, 'my-product');
  assert.equal(n1.scenes[0].id, 'same-id');
  assert.equal(n1.scenes[1].id, 'same-id-2');
  assert.equal(n1.scenes[0].narration.displayText, 'Hello world now.');

  const plan1 = mvsToScenePlan(messy);
  const plan2 = mvsToScenePlan(messy);
  assert.deepEqual(plan1, plan2);
  assert.equal(plan1.beats.length, messy.scenes.length);
  assert.equal(plan1.beats[0].role, 'hook');
  assert.equal(plan1.beats[plan1.beats.length - 1].role, 'resolve');
  assert.ok(plan1.totalEstimatedSec > 10);
});

test('serializeMvs / parseMvs round-trip is byte-stable', () => {
  for (const fixture of Object.values(GOLDEN_MVS_FIXTURES)) {
    const s1 = serializeMvs(fixture);
    const p1 = parseMvs(s1);
    assert.equal(p1.ok, true);
    assert.ok(p1.document);
    const s2 = serializeMvs(p1.document);
    assert.equal(s1, s2);
  }
});
