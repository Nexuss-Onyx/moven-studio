import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_SPECS,
  DISPLACEMENT_SPECS,
  LUT_PRESETS,
  MOCKUP_SPECS,
  OVERLAY_SPECS,
  buildVoiceoverPlan,
  contrastRatio,
  formatEasingSnippets,
  generateBackgroundSvg,
  generateCaptions,
  generateColorPalette,
  generateCubeLut,
  generateDisplacementSvg,
  generateMockupSvg,
  generateNoiseSvg,
  generateOverlaySvg,
  generatePatternSvg,
} from './generators';

test('LUT_PRESETS has 24 looks and generates valid 17^3 Adobe .cube files', () => {
  assert.equal(LUT_PRESETS.length, 24);
  for (const spec of LUT_PRESETS) {
    const lut = generateCubeLut(spec.id);
    assert.ok(lut, `Failed LUT: ${spec.id}`);
    const lines = lut.content.trim().split('\n');
    assert.ok(lines.some((l) => l === 'LUT_3D_SIZE 17'));
    assert.equal(lines.length, 5 + 17 * 17 * 17);
  }
  assert.equal(generateCubeLut('does-not-exist'), null);
});

test('generateNoiseSvg emits valid monochrome SVG with feTurbulence', () => {
  const svg = generateNoiseSvg({ baseFrequency: 0.9, octaves: 3, opacity: 0.2, seed: 11 });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('feTurbulence'));
  assert.ok(svg.includes('feColorMatrix'));
});

test('generatePatternSvg sanitizes color and supports known slugs', () => {
  const ok = generatePatternSvg('dot-grid', '#0f172a', 0.3);
  assert.ok(ok && ok.includes('#0f172a'));
  const sanitized = generatePatternSvg('blueprint-grid', 'javascript:alert(1)', 0.2);
  assert.ok(sanitized && sanitized.includes('#64748b') && !sanitized.includes('javascript'));
  assert.equal(generatePatternSvg('bad-slug' as 'dot-grid'), null);
});

test('generateMockupSvg supports all 8 devices and escapes untrusted XML', () => {
  assert.equal(MOCKUP_SPECS.length, 8);
  for (const m of MOCKUP_SPECS) {
    const svg = generateMockupSvg(m.slug, { title: '<script>alert(1)</script>', accent: 'javascript:bad' });
    assert.ok(svg && svg.startsWith('<svg'));
    assert.ok(!svg.includes('<script>'));
    assert.ok(!svg.includes('javascript:'));
  }
  assert.equal(generateMockupSvg('unknown-device'), null);
});

test('backgrounds, overlays, and displacement generators cover all specs', () => {
  assert.equal(BACKGROUND_SPECS.length, 8);
  for (const b of BACKGROUND_SPECS) {
    const svg = generateBackgroundSvg(b.slug, { c1: '#1d4ed8', c2: '#0ea5e9' });
    assert.ok(svg && svg.startsWith('<svg'), `Missing bg ${b.slug}`);
  }
  assert.equal(OVERLAY_SPECS.length, 12);
  for (const o of OVERLAY_SPECS) {
    const svg = generateOverlaySvg(o.slug, { opacity: 0.7, seed: 5 });
    assert.ok(svg && svg.startsWith('<svg'), `Missing overlay ${o.slug}`);
  }
  assert.equal(DISPLACEMENT_SPECS.length, 8);
  for (const d of DISPLACEMENT_SPECS) {
    const svg = generateDisplacementSvg(d.slug, 19);
    assert.ok(svg && svg.startsWith('<svg'), `Missing disp ${d.slug}`);
  }
});

test('generateColorPalette returns WCAG contrast ratios and valid CSS variables', () => {
  assert.ok(contrastRatio('#000000', '#ffffff') >= 20.9);
  const p = generateColorPalette('1d4ed8', 'complementary');
  assert.equal(p.baseHex, '#1d4ed8');
  assert.ok(p.contrast.onPrimaryRatio >= 4.5);
  assert.equal(p.contrast.wcagAA, true);
  assert.ok(p.cssVariables.includes('--color-primary: #1d4ed8;'));
  assert.equal(Object.keys(p.scales.primary).length, 11);
});

test('generateCaptions and buildVoiceoverPlan emit valid SRT, VTT, and SSML', () => {
  const cues = [
    { startSec: 0, endSec: 2.5, text: 'Hello world' },
    { startSec: 2.5, endSec: 5.1, text: 'Autonomous motion kit' },
  ];
  const srt = generateCaptions(cues, 'srt');
  assert.ok(srt.includes('00:00:00,000 --> 00:00:02,500'));
  const vtt = generateCaptions(cues, 'vtt');
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.ok(vtt.includes('00:00:02.500 --> 00:00:05.100'));

  const vo = buildVoiceoverPlan('One two three four <test>', { wpm: 150 });
  assert.equal(vo.wordCount, 5);
  assert.ok(vo.ssml.includes('&lt;test&gt;'));
  assert.ok(vo.pipeline.synthesizeKokoro.includes('KPipeline'));
});

test('formatEasingSnippets outputs CSS, Tailwind, GSAP, and Remotion snippets', () => {
  const s = formatEasingSnippets('easeOutExpo', [0.16, 1, 0.3, 1]);
  assert.ok(s.css.includes('cubic-bezier(0.16, 1, 0.3, 1)'));
  assert.ok(s.tailwind.includes('ease-[cubic-bezier(0.16,1,0.3,1)]'));
  assert.ok(s.remotion.includes('Easing.bezier(0.16, 1, 0.3, 1)'));
  assert.ok(s.gsap.includes('CustomEase.create'));
});
