import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_PRESETS, AUDIO_SAMPLE_RATE, generateSfxWav } from './audioGen';

test('all 18 audio presets synthesize valid RIFF/WAVE 16-bit PCM mono buffers', () => {
  assert.equal(AUDIO_PRESETS.length, 18);
  for (const preset of AUDIO_PRESETS) {
    const res = generateSfxWav(preset.id, 0.25, 99);
    assert.ok(res, `Failed preset: ${preset.id}`);
    assert.equal(res.filename, `${preset.id}.wav`);
    assert.equal(res.contentType, 'audio/wav');
    assert.equal(res.buffer.toString('ascii', 0, 4), 'RIFF');
    assert.equal(res.buffer.toString('ascii', 8, 12), 'WAVE');
    assert.equal(res.buffer.toString('ascii', 12, 16), 'fmt ');
    assert.equal(res.buffer.readUInt16LE(20), 1); // PCM
    assert.equal(res.buffer.readUInt16LE(22), 1); // mono
    assert.equal(res.buffer.readUInt32LE(24), AUDIO_SAMPLE_RATE);
    assert.equal(res.buffer.readUInt16LE(34), 16); // 16-bit
    const dataBytes = res.buffer.readUInt32LE(40);
    assert.equal(res.buffer.length, 44 + dataBytes);
    assert.ok(dataBytes > 10000);
  }
});

test('generateSfxWav returns null for unknown preset and stays deterministic per seed', () => {
  assert.equal(generateSfxWav('nonexistent-sound'), null);
  const a = generateSfxWav('whoosh', 0.3, 123);
  const b = generateSfxWav('whoosh', 0.3, 123);
  assert.ok(a && b);
  assert.equal(Buffer.compare(a.buffer, b.buffer), 0);
});

test('generateSfxWav clamps duration safely', () => {
  const shortRes = generateSfxWav('click', 0.001);
  assert.ok(shortRes && shortRes.durationSec >= 0.05);
  const longRes = generateSfxWav('click', 999);
  assert.ok(longRes && longRes.durationSec <= 0.5);
});
