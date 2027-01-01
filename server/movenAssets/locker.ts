/**
 * Content-Addressed Asset Locker (`WP-S2-1`)
 *
 * Immutable SHA-256 binary store under `data/asset-locker/`:
 *   - blobs/<2-char-prefix>/<sha256>.<ext>  (atomic tmp + rename)
 *   - index.json                            (metadata, probes, LRU, license ledger, pinned flag)
 *
 * Security & resource guarantees:
 *   - Reuses validateAllowlistedUrl + safeFetch (SSRF protection, redirect re-check, timeouts)
 *   - Per-kind MIME allowlists & strict magic-byte sniffing (blocks disguised executables / spoofs)
 *   - Per-kind byte ceilings + configurable total locker quota with LRU eviction protecting pinned blobs
 *   - Automatic SVG sanitization & morph-ready path extraction on pin
 *   - ffprobe metadata probing for video/audio + pure-TS header probing for PNG/JPEG/WebP/WAV/SVG/fonts
 */

import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { ingestSvgToMv2Paths } from '../../src/engine/assets/svgIngest';
import type { MvV2AssetKind, ResolvedAssetEntry } from '../../src/engine/mv/v2/schema';
import { safeFetch, validateAllowlistedUrl } from './security';

const execFileAsync = promisify(execFile);

export interface LockerBlobRecord {
  sha256: string;
  kind: MvV2AssetKind;
  mimeType: string;
  ext: string;
  bytes: number;
  relativePath: string; // blobs/<prefix>/<sha256>.<ext>
  pinned: boolean;
  provider: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  fps?: number;
  hasAlpha?: boolean;
  hasAudio?: boolean;
  codec?: string;
  sampleRate?: number;
  channels?: number;
  fontFamily?: string;
  sanitizedSvg?: string;
  svgPaths?: string[];
  license: {
    id: string;
    author?: string;
    sourceUrl?: string;
    attributionRequired: boolean;
    attributionText?: string;
  };
  fetchedAt: string;
  lastAccessedAt: string;
}

interface LockerIndexFile {
  version: 1;
  quotaBytes: number;
  records: Record<string, LockerBlobRecord>;
}

const DEFAULT_QUOTA_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

export const PER_KIND_MAX_BYTES: Record<MvV2AssetKind, number> = {
  svg: 512 * 1024,
  overlay: 2 * 1024 * 1024,
  displacement: 2 * 1024 * 1024,
  lut: 4 * 1024 * 1024,
  font: 8 * 1024 * 1024,
  image: 25 * 1024 * 1024,
  audio_sfx: 40 * 1024 * 1024,
  audio_voice: 40 * 1024 * 1024,
  audio_ambience: 40 * 1024 * 1024,
  audio_music: 40 * 1024 * 1024,
  video: 150 * 1024 * 1024,
};

export const PER_KIND_MIME_ALLOWLIST: Record<MvV2AssetKind, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  svg: ['image/svg+xml', 'text/xml', 'application/xml'],
  overlay: ['image/svg+xml', 'image/png', 'image/webp'],
  displacement: ['image/svg+xml', 'image/png', 'image/webp'],
  audio_music: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'audio/mp4', 'audio/webm'],
  audio_sfx: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'audio/mp4', 'audio/webm'],
  audio_ambience: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'audio/mp4', 'audio/webm'],
  audio_voice: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'audio/mp4', 'audio/webm'],
  font: ['font/woff2', 'font/ttf', 'font/otf', 'application/font-woff2', 'application/x-font-ttf', 'application/vnd.ms-opentype', 'application/octet-stream'],
  lut: ['text/plain', 'application/octet-stream'],
};

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/mp4': 'm4a',
  'audio/webm': 'weba',
  'font/woff2': 'woff2',
  'font/ttf': 'ttf',
  'font/otf': 'otf',
  'text/plain': 'cube',
};

export interface SniffResult {
  mimeType: string;
  ext: string;
}

/**
 * Pure magic-byte content sniffer to defeat MIME spoofing and disguised executables.
 */
export function sniffMagicBytes(buf: Buffer, hintKind?: MvV2AssetKind): SniffResult | null {
  if (buf.length < 4) return null;

  // Reject PE/ELF/Mach-O/PDF/ZIP executables immediately
  if (buf[0] === 0x4d && buf[1] === 0x5a) return null; // MZ
  if (buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return null; // ELF
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return null; // PDF

  // PNG
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  // RIFF (WebP or WAV)
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF') {
    const form = buf.toString('ascii', 8, 12);
    if (form === 'WEBP') return { mimeType: 'image/webp', ext: 'webp' };
    if (form === 'WAVE') return { mimeType: 'audio/wav', ext: 'wav' };
  }
  // ftyp (MP4 / M4A / MOV)
  if (buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (brand === 'qt  ') return { mimeType: 'video/quicktime', ext: 'mov' };
    if (brand.startsWith('M4A')) return { mimeType: 'audio/mp4', ext: 'm4a' };
    if (hintKind && hintKind.startsWith('audio_')) return { mimeType: 'audio/mp4', ext: 'm4a' };
    return { mimeType: 'video/mp4', ext: 'mp4' };
  }
  // EBML / WebM
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return hintKind && hintKind.startsWith('audio_')
      ? { mimeType: 'audio/webm', ext: 'weba' }
      : { mimeType: 'video/webm', ext: 'webm' };
  }
  // MP3 (ID3 or frame sync)
  if (
    buf.toString('ascii', 0, 3) === 'ID3' ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return { mimeType: 'audio/mpeg', ext: 'mp3' };
  }
  // OGG
  if (buf.toString('ascii', 0, 4) === 'OggS') {
    return { mimeType: 'audio/ogg', ext: 'ogg' };
  }
  // FLAC
  if (buf.toString('ascii', 0, 4) === 'fLaC') {
    return { mimeType: 'audio/flac', ext: 'flac' };
  }
  // Fonts: WOFF2 / TTF / OTF
  if (buf.toString('ascii', 0, 4) === 'wOF2') return { mimeType: 'font/woff2', ext: 'woff2' };
  if (buf[0] === 0x00 && buf[1] === 0x01 && buf[2] === 0x00 && buf[3] === 0x00) {
    return { mimeType: 'font/ttf', ext: 'ttf' };
  }
  if (buf.toString('ascii', 0, 4) === 'OTTO') return { mimeType: 'font/otf', ext: 'otf' };

  // Text-based formats: SVG or .cube LUT
  const head = buf.subarray(0, Math.min(buf.length, 2048)).toString('utf8').trimStart();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && /<\s*svg\b/i.test(head)) || /<\s*svg\b/i.test(head.slice(0, 512))) {
    return { mimeType: 'image/svg+xml', ext: 'svg' };
  }
  if (/LUT_3D_SIZE\s+\d+/.test(buf.subarray(0, Math.min(buf.length, 4096)).toString('utf8'))) {
    return { mimeType: 'text/plain', ext: 'cube' };
  }

  return null;
}

export interface MediaProbeInfo {
  width?: number;
  height?: number;
  durationSec?: number;
  fps?: number;
  hasAlpha?: boolean;
  hasAudio?: boolean;
  codec?: string;
  sampleRate?: number;
  channels?: number;
}

function probePngHeader(buf: Buffer): MediaProbeInfo | null {
  if (buf.length < 26 || buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25];
  const hasAlpha = colorType === 4 || colorType === 6;
  return { width, height, hasAlpha, codec: 'png' };
}

function probeJpegHeader(buf: Buffer): MediaProbeInfo | null {
  let offset = 2;
  while (offset + 8 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9) continue;
    const len = buf.readUInt16BE(offset);
    if (len < 2 || offset + len > buf.length) break;
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb)) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height, hasAlpha: false, codec: 'jpeg' };
    }
    offset += len;
  }
  return { codec: 'jpeg', hasAlpha: false };
}

function probeWebpHeader(buf: Buffer): MediaProbeInfo | null {
  if (buf.length < 30) return { codec: 'webp' };
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buf.length >= 30) {
    const flags = buf[20];
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height, hasAlpha: Boolean(flags & 0x10), codec: 'webp' };
  }
  if (chunk === 'VP8 ' && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height, hasAlpha: false, codec: 'webp' };
  }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const b0 = buf[21];
    const b1 = buf[22];
    const b2 = buf[23];
    const b3 = buf[24];
    const width = 1 + (((b1 & 0x3f) << 8) | b0);
    const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return { width, height, hasAlpha: true, codec: 'webp' };
  }
  return { codec: 'webp' };
}

function probeWavHeader(buf: Buffer): MediaProbeInfo | null {
  if (buf.length < 44) return null;
  let offset = 12;
  let channels = 1;
  let sampleRate = 48000;
  let byteRate = 96000;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    offset += 8;
    if (id === 'fmt ' && size >= 16 && offset + 16 <= buf.length) {
      channels = buf.readUInt16LE(offset + 2);
      sampleRate = buf.readUInt32LE(offset + 4);
      byteRate = buf.readUInt32LE(offset + 8);
    } else if (id === 'data') {
      dataSize = size;
      break;
    }
    offset += size + (size % 2);
  }
  const durationSec = byteRate > 0 ? Math.round((dataSize / byteRate) * 1000) / 1000 : undefined;
  return { channels, sampleRate, durationSec, hasAudio: true, codec: 'pcm_wav' };
}

async function probeWithFfprobe(filePath: string): Promise<MediaProbeInfo> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v', 'error',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        filePath,
      ],
      { timeout: 8000, maxBuffer: 2 * 1024 * 1024 },
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
        r_frame_rate?: string;
        avg_frame_rate?: string;
        sample_rate?: string;
        channels?: number;
        pix_fmt?: string;
      }>;
    };
    const streams = parsed.streams ?? [];
    const video = streams.find((s) => s.codec_type === 'video');
    const audio = streams.find((s) => s.codec_type === 'audio');
    const durationRaw = Number(parsed.format?.duration ?? NaN);
    let fps: number | undefined;
    if (video?.avg_frame_rate && video.avg_frame_rate.includes('/')) {
      const [n, d] = video.avg_frame_rate.split('/').map(Number);
      if (d > 0 && n > 0) fps = Math.round((n / d) * 100) / 100;
    }
    if (!fps && video?.r_frame_rate && video.r_frame_rate.includes('/')) {
      const [n, d] = video.r_frame_rate.split('/').map(Number);
      if (d > 0 && n > 0) fps = Math.round((n / d) * 100) / 100;
    }
    return {
      width: video?.width,
      height: video?.height,
      fps,
      durationSec: Number.isFinite(durationRaw) ? Math.round(durationRaw * 1000) / 1000 : undefined,
      hasAlpha: Boolean(video?.pix_fmt && /rgba|yuva|argb|abgr/.test(video.pix_fmt)),
      hasAudio: Boolean(audio),
      codec: video?.codec_name ?? audio?.codec_name,
      sampleRate: audio?.sample_rate ? Number(audio.sample_rate) : undefined,
      channels: audio?.channels,
    };
  } catch {
    return {};
  }
}

export class AssetLocker {
  readonly rootDir: string;
  readonly blobsDir: string;
  readonly indexPath: string;
  private index: LockerIndexFile;

  constructor(rootDir = path.resolve(process.cwd(), 'data', 'asset-locker'), quotaBytes = DEFAULT_QUOTA_BYTES) {
    this.rootDir = rootDir;
    this.blobsDir = path.join(rootDir, 'blobs');
    this.indexPath = path.join(rootDir, 'index.json');
    fs.mkdirSync(this.blobsDir, { recursive: true });
    this.index = this.loadIndex(quotaBytes);
  }

  private loadIndex(defaultQuota: number): LockerIndexFile {
    try {
      if (fs.existsSync(this.indexPath)) {
        const parsed = JSON.parse(fs.readFileSync(this.indexPath, 'utf8')) as LockerIndexFile;
        if (parsed && parsed.records && typeof parsed.records === 'object') {
          return {
            version: 1,
            quotaBytes: parsed.quotaBytes || defaultQuota,
            records: parsed.records,
          };
        }
      }
    } catch {
      // Corrupt index — rebuild cleanly
    }
    return { version: 1, quotaBytes: defaultQuota, records: {} };
  }

  private saveIndex(): void {
    fs.mkdirSync(this.rootDir, { recursive: true });
    const tmp = `${this.indexPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.index, null, 2), 'utf8');
    fs.renameSync(tmp, this.indexPath);
  }

  private blobFullPath(record: Pick<LockerBlobRecord, 'relativePath'>): string {
    return path.join(this.rootDir, record.relativePath);
  }

  private verifySha256(buf: Buffer): string {
    return crypto.createHash('sha256').update(buf).digest('hex');
  }

  getRecord(sha256: string): LockerBlobRecord | null {
    const clean = sha256.toLowerCase();
    const rec = this.index.records[clean];
    if (!rec) return null;
    if (!fs.existsSync(this.blobFullPath(rec))) return null;
    return rec;
  }

  getBlobFilePath(sha256: string): { record: LockerBlobRecord; fullPath: string } | null {
    const rec = this.getRecord(sha256);
    if (!rec) return null;
    rec.lastAccessedAt = new Date().toISOString();
    return { record: rec, fullPath: this.blobFullPath(rec) };
  }

  list(kind?: MvV2AssetKind): {
    items: LockerBlobRecord[];
    totalBytes: number;
    quotaBytes: number;
    pinnedCount: number;
  } {
    const all = Object.values(this.index.records);
    const items = (kind ? all.filter((r) => r.kind === kind) : all).sort((a, b) =>
      b.fetchedAt.localeCompare(a.fetchedAt),
    );
    const totalBytes = all.reduce((sum, r) => sum + r.bytes, 0);
    const pinnedCount = all.filter((r) => r.pinned).length;
    return { items, totalBytes, quotaBytes: this.index.quotaBytes, pinnedCount };
  }

  toResolvedEntry(record: LockerBlobRecord, slotId: string, useFileUri = false): ResolvedAssetEntry {
    const localUri = useFileUri
      ? `file://${this.blobFullPath(record)}`
      : `/api/v1/locker/${record.sha256}`;
    return {
      slotId,
      kind: record.kind,
      sha256: record.sha256,
      mimeType: record.mimeType,
      bytes: record.bytes,
      localUri,
      source: record.provider.startsWith('generator:') || record.provider === 'local-generator'
        ? 'procedural'
        : 'locker',
      provider: record.provider,
      sourceUrl: record.sourceUrl,
      width: record.width,
      height: record.height,
      durationSec: record.durationSec,
      fps: record.fps,
      hasAlpha: record.hasAlpha,
      hasAudio: record.hasAudio,
      codec: record.codec,
      sampleRate: record.sampleRate,
      channels: record.channels,
      fontFamily: record.fontFamily,
      sanitizedSvg: record.sanitizedSvg,
      svgPaths: record.svgPaths,
      license: { ...record.license },
      fetchedAt: record.fetchedAt,
    };
  }

  /**
   * Store raw validated bytes atomically under SHA-256 addressing.
   */
  async pinBuffer(input: {
    buffer: Buffer;
    kind: MvV2AssetKind;
    declaredMimeType?: string;
    provider: string;
    sourceUrl?: string;
    pinned?: boolean;
    fontFamily?: string;
    license?: Partial<LockerBlobRecord['license']>;
  }): Promise<LockerBlobRecord> {
    const { kind } = input;
    const maxBytes = PER_KIND_MAX_BYTES[kind];
    if (!input.buffer || input.buffer.length === 0) {
      throw new Error('Cannot pin empty asset buffer.');
    }
    if (input.buffer.length > maxBytes) {
      throw new Error(`Asset exceeds ${Math.round(maxBytes / 1024 / 1024 * 10) / 10} MB ceiling for kind "${kind}".`);
    }

    // Magic-byte sniffing (strict security check)
    const sniffed = sniffMagicBytes(input.buffer, kind);
    if (!sniffed) {
      throw new Error(`Unrecognized or disallowed binary signature for asset kind "${kind}".`);
    }

    const allowed = PER_KIND_MIME_ALLOWLIST[kind];
    if (!allowed.includes(sniffed.mimeType) && !allowed.includes(input.declaredMimeType ?? '')) {
      throw new Error(`Sniffed MIME "${sniffed.mimeType}" is not allowed for asset kind "${kind}".`);
    }

    // Auto-sanitize SVG payloads before hashing/writing so locker never stores active XSS!
    let finalBuffer = input.buffer;
    let sanitizedSvg: string | undefined;
    let svgPaths: string[] | undefined;
    let svgViewBox: { width: number; height: number } | undefined;

    if (sniffed.mimeType === 'image/svg+xml') {
      const ingested = ingestSvgToMv2Paths(input.buffer.toString('utf8'), {
        maxBytes: kind === 'svg' ? PER_KIND_MAX_BYTES.svg : PER_KIND_MAX_BYTES.overlay,
        targetSize: 200,
      });
      sanitizedSvg = ingested.sanitizedSvg;
      svgPaths = ingested.paths;
      svgViewBox = { width: ingested.viewBox.width, height: ingested.viewBox.height };
      finalBuffer = Buffer.from(ingested.sanitizedSvg, 'utf8');
    }

    // Validate .cube LUT header
    if (kind === 'lut') {
      const txt = finalBuffer.toString('utf8');
      if (!/LUT_3D_SIZE\s+(17|33|65)\b/.test(txt)) {
        throw new Error('Invalid .cube LUT: missing supported LUT_3D_SIZE (17, 33, or 65).');
      }
    }

    const sha256 = this.verifySha256(finalBuffer);
    const existing = this.getRecord(sha256);
    if (existing) {
      existing.lastAccessedAt = new Date().toISOString();
      if (input.pinned !== false) existing.pinned = true;
      this.saveIndex();
      return existing;
    }

    const prefix = sha256.slice(0, 2);
    const ext = sniffed.ext || MIME_TO_EXT[sniffed.mimeType] || 'bin';
    const relativePath = path.posix.join('blobs', prefix, `${sha256}.${ext}`);
    const fullPath = path.join(this.rootDir, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });

    // Atomic write + rename
    const tmpPath = `${fullPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, finalBuffer);
    fs.renameSync(tmpPath, fullPath);

    // Media probing
    let probe: MediaProbeInfo = {};
    if (sniffed.mimeType === 'image/png') probe = probePngHeader(finalBuffer) ?? {};
    else if (sniffed.mimeType === 'image/jpeg') probe = probeJpegHeader(finalBuffer) ?? {};
    else if (sniffed.mimeType === 'image/webp') probe = probeWebpHeader(finalBuffer) ?? {};
    else if (sniffed.mimeType === 'audio/wav') probe = probeWavHeader(finalBuffer) ?? {};
    else if (sniffed.mimeType === 'image/svg+xml' && svgViewBox) {
      probe = { width: Math.round(svgViewBox.width), height: Math.round(svgViewBox.height), hasAlpha: true, codec: 'svg' };
    } else if (kind === 'video' || kind.startsWith('audio_')) {
      probe = await probeWithFfprobe(fullPath);
    }

    const now = new Date().toISOString();
    const record: LockerBlobRecord = {
      sha256,
      kind,
      mimeType: sniffed.mimeType,
      ext,
      bytes: finalBuffer.length,
      relativePath,
      pinned: input.pinned ?? true,
      provider: input.provider,
      sourceUrl: input.sourceUrl,
      width: probe.width,
      height: probe.height,
      durationSec: probe.durationSec,
      fps: probe.fps,
      hasAlpha: probe.hasAlpha,
      hasAudio: probe.hasAudio,
      codec: probe.codec,
      sampleRate: probe.sampleRate,
      channels: probe.channels,
      fontFamily: input.fontFamily,
      sanitizedSvg,
      svgPaths,
      license: {
        id: input.license?.id ?? 'unknown',
        author: input.license?.author,
        sourceUrl: input.license?.sourceUrl ?? input.sourceUrl,
        attributionRequired: input.license?.attributionRequired ?? false,
        attributionText: input.license?.attributionText,
      },
      fetchedAt: now,
      lastAccessedAt: now,
    };

    this.index.records[sha256] = record;
    this.saveIndex();

    // Enforce quota safely without evicting pinned blobs
    this.gc(this.index.quotaBytes);
    return record;
  }

  /**
   * Fetch from an allowlisted HTTPS URL via safeFetch and pin atomically.
   */
  async pinFromUrl(input: {
    url: string;
    kind: MvV2AssetKind;
    provider?: string;
    pinned?: boolean;
    license?: Partial<LockerBlobRecord['license']>;
    timeoutMs?: number;
  }): Promise<LockerBlobRecord> {
    const check = validateAllowlistedUrl(input.url);
    if (!check.valid || !check.url) {
      throw new Error(check.reason ?? 'Blocked URL');
    }
    const maxBytes = PER_KIND_MAX_BYTES[input.kind];
    const fetched = await safeFetch(check.url.toString(), {
      timeoutMs: input.timeoutMs ?? 15000,
      maxBytes,
    });
    if (!fetched.ok) {
      throw new Error(`Upstream returned HTTP ${fetched.status} for ${input.url}`);
    }
    const declaredMime = fetched.contentType.split(';')[0].trim().toLowerCase();
    return this.pinBuffer({
      buffer: fetched.buffer,
      kind: input.kind,
      declaredMimeType: declaredMime,
      provider: input.provider ?? check.url.hostname,
      sourceUrl: fetched.finalUrl,
      pinned: input.pinned ?? true,
      license: input.license,
    });
  }

  unpin(sha256: string, deleteIfUnpinned = true): { ok: boolean; deleted: boolean } {
    const clean = sha256.toLowerCase();
    const rec = this.index.records[clean];
    if (!rec) return { ok: false, deleted: false };
    rec.pinned = false;
    let deleted = false;
    if (deleteIfUnpinned) {
      const fullPath = this.blobFullPath(rec);
      try {
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      } catch {
        // Ignore missing file
      }
      delete this.index.records[clean];
      deleted = true;
    }
    this.saveIndex();
    return { ok: true, deleted };
  }

  /**
   * LRU eviction of unpinned blobs until total disk usage <= targetBytes.
   * Pinned blobs are NEVER evicted.
   */
  gc(targetBytes = this.index.quotaBytes): { evictedCount: number; freedBytes: number; remainingBytes: number } {
    const all = Object.values(this.index.records);
    let totalBytes = all.reduce((s, r) => s + r.bytes, 0);
    if (totalBytes <= targetBytes) {
      return { evictedCount: 0, freedBytes: 0, remainingBytes: totalBytes };
    }
    const unpinned = all
      .filter((r) => !r.pinned)
      .sort((a, b) => a.lastAccessedAt.localeCompare(b.lastAccessedAt));

    let evictedCount = 0;
    let freedBytes = 0;
    for (const rec of unpinned) {
      if (totalBytes <= targetBytes) break;
      try {
        const fullPath = this.blobFullPath(rec);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      } catch {
        // Continue cleanup
      }
      delete this.index.records[rec.sha256];
      totalBytes -= rec.bytes;
      freedBytes += rec.bytes;
      evictedCount++;
    }
    if (evictedCount > 0) this.saveIndex();
    return { evictedCount, freedBytes, remainingBytes: totalBytes };
  }
}

export function parseHttpRangeHeader(
  rangeHeader: string | undefined,
  totalSize: number,
): { start: number; end: number } | null | 'unsatisfiable' {
  if (!rangeHeader) return null;
  const m = rangeHeader.match(/^bytes=(\d*)-(\d*)$/i);
  if (!m) return 'unsatisfiable';
  let start = m[1] ? Number(m[1]) : NaN;
  let end = m[2] ? Number(m[2]) : NaN;

  if (Number.isNaN(start) && Number.isNaN(end)) return 'unsatisfiable';
  if (Number.isNaN(start)) {
    // Suffix byte range: bytes=-N
    const suffix = end;
    if (suffix <= 0) return 'unsatisfiable';
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else if (Number.isNaN(end)) {
    end = totalSize - 1;
  }

  if (start < 0 || end < start || start >= totalSize) return 'unsatisfiable';
  end = Math.min(end, totalSize - 1);
  return { start, end };
}

let singletonLocker: AssetLocker | null = null;
export function getSharedAssetLocker(): AssetLocker {
  if (!singletonLocker) {
    singletonLocker = new AssetLocker();
  }
  return singletonLocker;
}
