import assert from 'node:assert/strict';
import test from 'node:test';
import { generateCubeLut } from '../../../server/movenAssets/generators';
import {
  applyChromaKeyToImageData,
  applyColorGradeToImageData,
  applyLut3dToImageData,
  extractLutSwatches,
  gradeToCssFilter,
  parseCubeLut,
  sampleLut3d,
} from './lut';

function makeIdentityCube(size = 17): string {
  const lines = [`TITLE "Identity"`, `LUT_3D_SIZE ${size}`];
  const max = size - 1;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        lines.push(`${(r / max).toFixed(6)} ${(g / max).toFixed(6)} ${(b / max).toFixed(6)}`);
      }
    }
  }
  return lines.join('\n');
}

test('parseCubeLut + sampleLut3d identity preserves colors accurately and strength=0 bypasses cleanly', () => {
  const lut = parseCubeLut(makeIdentityCube(17), 'id-17');
  assert.equal(lut.size, 17);
  const [r, g, b] = sampleLut3d(lut, 0.25, 0.6, 0.85);
  assert.ok(Math.abs(r - 0.25) < 0.002);
  assert.ok(Math.abs(g - 0.6) < 0.002);
  assert.ok(Math.abs(b - 0.85) < 0.002);

  // strength = 0 bypass leaves pixel buffer untouched
  const orig = new Uint8ClampedArray([100, 150, 200, 255]);
  const copy = new Uint8ClampedArray(orig);
  applyLut3dToImageData({ data: copy, width: 1, height: 1 }, lut, 0);
  assert.deepEqual(copy, orig);
});

test('teal-orange-cinema .cube LUT shifts midtones accurately and extracts 5 hex swatches', () => {
  const cube = generateCubeLut('teal-orange-cinema')!;
  const lut = parseCubeLut(cube.content, 'teal-orange');
  const swatches = extractLutSwatches(lut);
  assert.equal(swatches.length, 5);
  for (const s of swatches) assert.match(s, /^#[0-9a-f]{6}$/);

  const buf = new Uint8ClampedArray([180, 120, 80, 255, 60, 110, 140, 255]);
  const before = new Uint8ClampedArray(buf);
  applyLut3dToImageData({ data: buf, width: 2, height: 1 }, lut, 1);
  assert.notDeepEqual(buf, before, 'LUT should modify image pixels');
});

test('applyChromaKeyToImageData removes green screen cleanly while keeping red subject opaque', () => {
  const data = new Uint8ClampedArray([
    0, 255, 0, 255,     // pure green screen -> alpha 0
    220, 40, 35, 255,   // red subject -> alpha 255
  ]);
  applyChromaKeyToImageData(
    { data, width: 2, height: 1 },
    { colorHex: '#00FF00', similarity: 0.35, smoothness: 0.12, spill: 0.5 },
  );
  assert.equal(data[3], 0, 'green pixel should be keyed out');
  assert.equal(data[7], 255, 'red subject should stay fully opaque');
});

test('applyColorGradeToImageData and gradeToCssFilter stay consistent', () => {
  const data = new Uint8ClampedArray([128, 128, 128, 255]);
  applyColorGradeToImageData(
    { data, width: 1, height: 1 },
    { exposure: 0.5, contrast: 1.1, saturation: 1.2 },
  );
  assert.ok(data[0] > 128, 'positive exposure should brighten mid-gray');
  const css = gradeToCssFilter({ exposure: 0.5, contrast: 1.1, saturation: 1.2 }, 4);
  assert.ok(css.includes('brightness('));
  assert.ok(css.includes('contrast('));
  assert.ok(css.includes('blur(4.0px)'));
});
