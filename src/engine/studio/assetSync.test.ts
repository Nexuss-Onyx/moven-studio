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
  assert.equal(longQuery.durationSec, 120);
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
  const populated = {
    ...project,
    script: {
      ...project.script,
      movements: [
        {
          id: 'm-1',
          label: 'Opening',
          spokenText: 'Morning light moves quietly across the cliff face.',
          displayText: 'Morning light moves quietly across the cliff face.',
          voiceStyle: 'Warm and measured',
          emotionalIntensity: 0.4,
          pace: 'measured' as const,
          intentionalPauseMs: 420,
          pauseIntent: 'thought_settle' as const,
          craftNote: 'Opening image',
          crossfadeMs: 48,
        },
        {
          id: 'm-2',
          label: 'Close',
          spokenText: 'Every tide leaves a slower record in stone.',
          displayText: 'Every tide leaves a slower record in stone.',
          voiceStyle: 'Softening at close',
          emotionalIntensity: 0.35,
          pace: 'measured' as const,
          intentionalPauseMs: 600,
          pauseIntent: 'cadence_close' as const,
          craftNote: 'Landing line',
          crossfadeMs: 48,
        },
      ],
    },
  };
  const lines = buildCaptionLinesFromProject(populated);

  assert.equal(lines.length, 2);
  for (let i = 0; i < lines.length; i++) {
    assert.ok(lines[i].endSec > lines[i].startSec);
    assert.ok(lines[i].text.length > 0);
    assert.ok(!lines[i].text.includes('['));
    if (i > 0) {
      assert.ok(lines[i].startSec >= lines[i - 1].startSec);
    }
  }
});
