import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseMvs } from '../mvs';
import { compileMv2ToMvn } from '../mvn/compiler';
import { buildMv2FromMvs } from './choreograph';

const FIXTURE_DIR = path.resolve('Instruction/Fixtures');

test('all golden .mvs fixtures choreograph to continuous MV2 and pass anti-slideshow audit', () => {
  const files = fs.readdirSync(FIXTURE_DIR).filter((f) => f.endsWith('.mvs'));
  assert.ok(files.length >= 3, 'expected golden .mvs fixtures');

  for (const file of files) {
    const raw = fs.readFileSync(path.join(FIXTURE_DIR, file), 'utf8');
    const parsed = parseMvs(raw);
    assert.ok(parsed.ok && parsed.document, `failed to parse ${file}`);

    const mv2 = buildMv2FromMvs(parsed.document, { fps: 24, motionStyle: 'optimistic_daylight' });
    const compiled = compileMv2ToMvn(mv2, { audioSampleRate: 12000 });
    assert.ok(compiled.ok && compiled.bundle, `failed to compile MV2 for ${file}`);
    assert.equal(compiled.bundle.audit.checks.length, 16);
    assert.equal(
      compiled.bundle.audit.passed,
      true,
      `audit failed for ${file}: ${JSON.stringify(compiled.bundle.audit.checks)}`
    );
  }
});
