import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEmptyStudioProject } from './sync';
import {
  buildCaptionLinesFromProject,
  buildProjectAssetQuery,
  buildProjectGeneratorUrls,
} from './assetSync';

test('buildProjectAssetQuery maps StudioProject into valid Moven Assets bundle query', () => {
  const project = buildEmptyStudioProject({ idea: 'A documentary about coastal light', brandName: 'Moven', tagline: 'Clarity in motion', keyDetails: 'calm', targetAudience: 'viewers' });
  const query = buildProjectAssetQuery(project, false);

  assert.ok(query.prompt.length > 0);
  assert.ok(query.prompt.length <= 240);
  assert.ok(['cinematic', 'clean', 'energetic', 'minimal', 'editorial', 'dark'].includes(query.mood));
  assert.ok(/^[0-9a-f]{6}$/i.test(query.hex));
  assert.ok(query.durationSec >= 5);
  assert.equal(query.includeLive, false);

  const longQuery = buildProjectAssetQuery(
    {
      ...project,
      mvnProgram: { ...project.mvnProgram, duration: 120 },
    },
    false,
  );
  assert.equal(longQuery.durationSec, 480);
});

test('buildProjectGeneratorUrls resolves all /api/v1/generators/* endpoints cleanly', () => {
  const project = buildEmptyStudioProject({ idea: 'A documentary about coastal light', brandName: 'Moven', tagline: 'Clarity in motion', keyDetails: 'calm', targetAudience: 'viewers' });
  const urls = buildProjectGeneratorUrls(project);

  assert.match(urls.lutCubeUrl, /^\/api\/v1\/generators\/lut\/.+\.cube$/);
  assert.match(urls.backgroundSvgUrl, /^\/api\/v1\/generators\/background\/.+\.svg/);
  assert.match(urls.overlaySvgUrl, /^\/api\/v1\/generators\/overlay\/.+\.svg$/);
  assert.match(urls.grainSvgUrl, /^\/api\/v1\/generators\/noise\.svg/);
  assert.match(urls.displacementSvgUrl, /^\/api\/v1\/generators\/displacement\/.+\.svg$/);
  assert.match(urls.sfxUrls.whoosh, /^\/api\/v1\/generators\/sfx\/whoosh\.wav/);
  assert.match(urls.sfxUrls.impact, /^\/api\/v1\/generators\/sfx\/impact\.wav/);
  assert.match(urls.ambienceUrl, /^\/api\/v1\/generators\/sfx\/.+\.wav/);
});

test('buildCaptionLinesFromProject creates monotonic non-empty caption cues', () => {
  const project = buildEmptyStudioProject({ idea: 'A documentary about coastal light', brandName: 'Moven', tagline: 'Clarity in motion', keyDetails: 'calm', targetAudience: 'viewers' });
  const lines = buildCaptionLinesFromProject(project);

  assert.ok(lines.length > 0);
  for (let i = 0; i < lines.length; i++) {
    assert.ok(lines[i].endSec > lines[i].startSec);
    assert.ok(lines[i].text.length > 0);
    assert.ok(!lines[i].text.includes('['));
    if (i > 0) {
      assert.ok(lines[i].startSec >= lines[i - 1].startSec);
    }
  }
});
