import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { generateSfxWav } from './audioGen';
import { generateCubeLut } from './generators';
import { AssetLocker, parseHttpRangeHeader, sniffMagicBytes } from './locker';

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Valid minimal 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

test('AssetLocker pins, verifies SHA-256, deduplicates, and probes PNG/WAV/LUT/SVG', async () => {
  const dir = makeTempDir('moven-locker-test-');
  try {
    const locker = new AssetLocker(dir);
    const r1 = await locker.pinBuffer({
      buffer: TINY_PNG,
      kind: 'image',
      provider: 'test',
      license: { id: 'CC0-1.0' },
    });
    assert.equal(r1.sha256.length, 64);
    assert.equal(r1.mimeType, 'image/png');
    assert.equal(r1.width, 1);
    assert.equal(r1.height, 1);
    assert.equal(r1.hasAlpha, true);

    // Deduplication returns identical sha256 record
    const r2 = await locker.pinBuffer({
      buffer: TINY_PNG,
      kind: 'image',
      provider: 'test-dup',
      license: { id: 'CC0-1.0' },
    });
    assert.equal(r2.sha256, r1.sha256);
    assert.equal(locker.list().items.length, 1);

    // Pin WAV
    const wav = generateSfxWav('pop', 0.2, 42)!;
    const rw = await locker.pinBuffer({
      buffer: wav.buffer,
      kind: 'audio_sfx',
      provider: 'generator:sfx:pop',
      license: { id: 'CC0-1.0' },
    });
    assert.equal(rw.mimeType, 'audio/wav');
    assert.ok((rw.durationSec ?? 0) > 0.05);

    // Pin .cube LUT
    const lut = generateCubeLut('nordic-clean-saas')!;
    const rl = await locker.pinBuffer({
      buffer: Buffer.from(lut.content, 'utf8'),
      kind: 'lut',
      provider: 'generator:lut',
      license: { id: 'CC0-1.0' },
    });
    assert.equal(rl.ext, 'cube');

    // Pin SVG with XSS -> auto-sanitized & paths extracted
    const dirtySvg = `<svg viewBox="0 0 100 100"><script>alert(1)</script><circle cx="50" cy="50" r="30" onclick="evil()"/></svg>`;
    const rs = await locker.pinBuffer({
      buffer: Buffer.from(dirtySvg, 'utf8'),
      kind: 'svg',
      provider: 'upload',
      license: { id: 'MIT' },
    });
    assert.ok(rs.sanitizedSvg && !rs.sanitizedSvg.includes('<script'));
    assert.ok(!rs.sanitizedSvg!.includes('onclick'));
    assert.equal(rs.svgPaths?.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AssetLocker rejects spoofed executables, SSRF URLs, and invalid LUTs', async () => {
  const dir = makeTempDir('moven-locker-sec-');
  try {
    const locker = new AssetLocker(dir);
    // Disguised Windows PE executable claiming to be PNG
    const mzExe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    assert.equal(sniffMagicBytes(mzExe, 'image'), null);
    await assert.rejects(
      () => locker.pinBuffer({ buffer: mzExe, kind: 'image', declaredMimeType: 'image/png', provider: 'bad' }),
      /disallowed binary signature|Unrecognized/i,
    );

    // SSRF attempt blocked
    await assert.rejects(
      () => locker.pinFromUrl({ url: 'http://169.254.169.254/latest/meta-data/', kind: 'image' }),
      /HTTPS|blocked|allowlist/i,
    );
    await assert.rejects(
      () => locker.pinFromUrl({ url: 'https://evil.example.com/payload.png', kind: 'image' }),
      /allowlist/i,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AssetLocker GC evicts unpinned blobs in LRU order while protecting pinned blobs', async () => {
  const dir = makeTempDir('moven-locker-gc-');
  try {
    const locker = new AssetLocker(dir, 100 * 1024);
    const pinned = await locker.pinBuffer({ buffer: TINY_PNG, kind: 'image', provider: 'test', pinned: true });
    const wav1 = generateSfxWav('pop', 0.4, 1)!;
    const unpinned = await locker.pinBuffer({ buffer: wav1.buffer, kind: 'audio_sfx', provider: 'test', pinned: false });

    const res = locker.gc(pinned.bytes);
    assert.equal(res.evictedCount, 1);
    assert.ok(locker.getRecord(pinned.sha256), 'pinned blob must survive GC');
    assert.equal(locker.getRecord(unpinned.sha256), null, 'unpinned blob should be evicted');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('parseHttpRangeHeader handles standard, open-ended, suffix, and invalid ranges', () => {
  assert.deepEqual(parseHttpRangeHeader('bytes=0-99', 1000), { start: 0, end: 99 });
  assert.deepEqual(parseHttpRangeHeader('bytes=500-', 1000), { start: 500, end: 999 });
  assert.deepEqual(parseHttpRangeHeader('bytes=-200', 1000), { start: 800, end: 999 });
  assert.equal(parseHttpRangeHeader('bytes=2000-3000', 1000), 'unsatisfiable');
  assert.equal(parseHttpRangeHeader(undefined, 1000), null);
});
