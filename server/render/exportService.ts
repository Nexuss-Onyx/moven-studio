/**
 * Stage 1 Headless Export Backbone (`server/render/exportService.ts`)
 *
 * Uses the EXACT same `MvnComposition` -> `MovenRenderer` -> `MotionRenderPlan`
 * evaluator as the studio Remotion Player via `@remotion/bundler` + `@remotion/renderer`.
 *
 * Validates export config strictly with `zod`, resolves deterministic dimensions/fps/quality,
 * and writes downloadable MP4 / WebM artifacts into `archive/exports/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { z } from 'zod';
import { renderMv2Audio } from '../../src/engine/audio/offlineRender';
import { computeChecksum } from '../../src/engine/mvn/hash';
import { deserializeMvn, serializeMvn } from '../../src/engine/mvn/compiler';
import type { CompiledMvnFile, QualityTier, ResolutionId } from '../../src/engine/mvn/schema';
import { computeFrameCount, resolveOutputDimensions } from '../../src/remotion/types';

export const EXPORT_DIR = path.resolve(process.cwd(), 'archive', 'exports');

export const ExportRequestSchema = z.object({
  bundle: z.unknown().optional(),
  serializedMvn: z.string().optional(),
  format: z.enum(['mp4', 'webm']).default('mp4'),
  quality: z.enum(['normal', 'high', 'ultra', 'master']).default('normal'),
  resolution: z.enum(['360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p']).default('480p'),
  fps: z.number().int().min(12).max(120).default(30),
  showSafeZones: z.boolean().optional().default(false),
  /** Optional proof cap in frames (never changes creative duration; only for quick smoke checks) */
  maxFrames: z.number().int().min(1).max(36000).optional(),
});

export type ExportRequestInput = z.infer<typeof ExportRequestSchema>;

export type ExportJobStatus = 'queued' | 'bundling' | 'rendering' | 'completed' | 'failed';

export interface ExportJobRecord {
  id: string;
  status: ExportJobStatus;
  progress: number; // 0..100
  format: 'mp4' | 'webm';
  quality: QualityTier;
  resolution: ResolutionId;
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  durationSec: number;
  mvnChecksum: string;
  outputPath?: string;
  fileName?: string;
  fileBytes?: number;
  outputSha256?: string;
  error?: string;
  engine: 'remotion-renderer';
  createdAt: string;
  updatedAt: string;
}

const CRF_BY_QUALITY: Record<QualityTier, number> = {
  normal: 26,
  high: 21,
  ultra: 16,
  master: 12,
};

function findBrowserExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_EXECUTABLE,
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

const jobs = new Map<string, ExportJobRecord>();
let cachedServeUrl: string | null = null;
let bundlingPromise: Promise<string> | null = null;

export function listExportJobs(): ExportJobRecord[] {
  return Array.from(jobs.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getExportJob(id: string): ExportJobRecord | undefined {
  return jobs.get(id);
}

export function validateAndResolveExportRequest(raw: unknown): {
  ok: true;
  bundle: CompiledMvnFile;
  config: {
    format: 'mp4' | 'webm';
    quality: QualityTier;
    resolution: ResolutionId;
    width: number;
    height: number;
    fps: number;
    durationSec: number;
    totalFrames: number;
    showSafeZones: boolean;
    maxFrames?: number;
  };
} | {
  ok: false;
  error: string;
} {
  const parsed = ExportRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join('.') || 'request'}: ${i.message}`).join('; '),
    };
  }

  let rawMvnText: string | null = parsed.data.serializedMvn ?? null;
  if (!rawMvnText && parsed.data.bundle && typeof parsed.data.bundle === 'object') {
    rawMvnText = serializeMvn(parsed.data.bundle as CompiledMvnFile);
  }
  if (!rawMvnText) {
    return { ok: false, error: 'Either "bundle" or "serializedMvn" must be provided.' };
  }

  const recompiled = deserializeMvn(rawMvnText);
  if (!recompiled.ok || !recompiled.bundle) {
    return {
      ok: false,
      error: `Invalid .mvn bundle: ${recompiled.diagnostics.map((d) => d.message).join(' | ')}`,
    };
  }

  const bundle = recompiled.bundle;
  const aspect = bundle.renderPlanV2?.aspect ?? bundle.renderPlan?.aspect ?? bundle.program.aspect ?? '16:9';
  const dims = resolveOutputDimensions(aspect, parsed.data.resolution);
  const durationSec = bundle.renderPlanV2?.duration ?? bundle.renderPlan?.duration ?? bundle.program.duration;
  const fullFrames = computeFrameCount(durationSec, parsed.data.fps);
  const totalFrames = parsed.data.maxFrames ? Math.min(fullFrames, parsed.data.maxFrames) : fullFrames;

  return {
    ok: true,
    bundle,
    config: {
      format: parsed.data.format,
      quality: parsed.data.quality,
      resolution: parsed.data.resolution,
      width: dims.width,
      height: dims.height,
      fps: parsed.data.fps,
      durationSec,
      totalFrames,
      showSafeZones: parsed.data.showSafeZones,
      maxFrames: parsed.data.maxFrames,
    },
  };
}

async function ensureRemotionBundle(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;
  if (bundlingPromise) return bundlingPromise;
  bundlingPromise = (async () => {
    const { bundle: bundleRemotion } = await import('@remotion/bundler');
    const entryPoint = path.resolve(process.cwd(), 'src/remotion/entry.ts');
    const serveUrl = await bundleRemotion({
      entryPoint,
      onProgress: () => {},
    });
    cachedServeUrl = serveUrl;
    return serveUrl;
  })();
  try {
    return await bundlingPromise;
  } catch (err) {
    bundlingPromise = null;
    throw err;
  }
}

export async function renderBundleToFile(
  bundle: CompiledMvnFile,
  config: {
    format: 'mp4' | 'webm';
    quality: QualityTier;
    resolution: ResolutionId;
    width: number;
    height: number;
    fps: number;
    durationSec: number;
    totalFrames: number;
    showSafeZones?: boolean;
    concurrency?: number;
  },
  outputPath: string,
  onStatus?: (status: ExportJobStatus, progress: number) => void
): Promise<{ fileBytes: number; outputSha256: string }> {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  onStatus?.('bundling', 5);
  const serveUrl = await ensureRemotionBundle();

  const { selectComposition, renderMedia } = await import('@remotion/renderer');
  const http = await import('node:http');
  const browserExecutable = findBrowserExecutable();

  // Ephemeral 127.0.0.1 loopback blob server so headless Chromium & <OffthreadVideo>
  // load offline content-addressed blobs with HTTP Range support (zero external network).
  let renderBundle: CompiledMvnFile = bundle;
  let assetServer: import('node:http').Server | null = null;
  if (bundle.resolvedAssets && bundle.resolvedAssets.entries.length > 0) {
    const { getSharedAssetLocker, parseHttpRangeHeader } = await import('../movenAssets/locker');
    const locker = getSharedAssetLocker();
    const blobMap = new Map<string, { fullPath: string; mimeType: string }>();

    for (const entry of bundle.resolvedAssets.entries) {
      const found = locker.getBlobFilePath(entry.sha256);
      if (found && fs.existsSync(found.fullPath)) {
        blobMap.set(entry.sha256.toLowerCase(), { fullPath: found.fullPath, mimeType: entry.mimeType });
        continue;
      }
      if (entry.localUri.startsWith('file://')) {
        const p = decodeURIComponent(entry.localUri.slice(7));
        if (fs.existsSync(p)) {
          blobMap.set(entry.sha256.toLowerCase(), { fullPath: p, mimeType: entry.mimeType });
        }
      }
    }

    if (blobMap.size > 0) {
      assetServer = http.createServer((req, res) => {
        const reqPath = (req.url ?? '').split('?')[0];
        const match = reqPath.match(/^\/blob\/([a-f0-9]{64})(?:\.[a-z0-9]+)?$/i);
        if (!match) {
          res.statusCode = 404;
          res.end('Not found');
          return;
        }
        const blob = blobMap.get(match[1].toLowerCase());
        if (!blob || !fs.existsSync(blob.fullPath)) {
          res.statusCode = 404;
          res.end('Blob missing');
          return;
        }
        const total = fs.statSync(blob.fullPath).size;
        res.setHeader('Content-Type', blob.mimeType);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        const range = parseHttpRangeHeader(
          typeof req.headers.range === 'string' ? req.headers.range : undefined,
          total,
        );
        if (range === 'unsatisfiable') {
          res.setHeader('Content-Range', `bytes */${total}`);
          res.statusCode = 416;
          res.end();
          return;
        }
        if (range) {
          res.statusCode = 206;
          res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${total}`);
          res.setHeader('Content-Length', String(range.end - range.start + 1));
          fs.createReadStream(blob.fullPath, { start: range.start, end: range.end }).pipe(res);
          return;
        }
        res.setHeader('Content-Length', String(total));
        fs.createReadStream(blob.fullPath).pipe(res);
      });

      await new Promise<void>((resolve) => assetServer!.listen(0, '127.0.0.1', () => resolve()));
      const addr = assetServer.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      const rewrittenEntries = bundle.resolvedAssets.entries.map((entry) => {
        const hit = blobMap.get(entry.sha256.toLowerCase());
        if (!hit) return entry;
        const ext = path.extname(hit.fullPath) || '';
        return {
          ...entry,
          localUri: `http://127.0.0.1:${port}/blob/${entry.sha256.toLowerCase()}${ext}`,
        };
      });
      const rewrittenManifest = { ...bundle.resolvedAssets, entries: rewrittenEntries };
      renderBundle = {
        ...bundle,
        resolvedAssets: rewrittenManifest,
        renderPlanV2: bundle.renderPlanV2
          ? { ...bundle.renderPlanV2, resolvedAssets: rewrittenManifest }
          : bundle.renderPlanV2,
      };
    }
  }

  const inputProps = {
    bundle: renderBundle,
    showSafeZones: Boolean(config.showSafeZones),
    resolution: config.resolution,
    fps: config.fps,
    quality: config.quality,
  };

  const codec = config.format === 'webm' ? 'vp8' : 'h264';
  const crf = CRF_BY_QUALITY[config.quality] ?? 24;
  const endFrame = Math.max(0, config.totalFrames - 1);

  const wantsAudio = Boolean(bundle.program.motionProgramV2?.audio && bundle.program.motionProgramV2.exports.includeAudio !== false);
  const tempVideoPath = wantsAudio ? `${outputPath}.video_only.${config.format}` : outputPath;
  const tempWavPath = wantsAudio ? `${outputPath}.score.wav` : null;

  try {
    const composition = await selectComposition({
      serveUrl,
      id: 'MvnFilm',
      inputProps,
      browserExecutable,
      chromiumOptions: {
        gl: 'swiftshader',
      },
    });

    onStatus?.('rendering', 12);
    await renderMedia({
      composition: {
        ...composition,
        width: config.width,
        height: config.height,
        fps: config.fps,
      },
      serveUrl,
      codec,
      outputLocation: tempVideoPath,
      inputProps,
      browserExecutable,
      crf,
      pixelFormat: 'yuv420p',
      frameRange: [0, endFrame],
      concurrency: config.concurrency ?? 2,
      chromiumOptions: {
        gl: 'swiftshader',
      },
      onProgress: ({ progress }) => {
        const pct = Math.min(92, Math.max(12, Math.round(12 + progress * 80)));
        onStatus?.('rendering', pct);
      },
    });
  } finally {
    if (assetServer) {
      await new Promise<void>((resolve) => assetServer!.close(() => resolve()));
    }
  }

  if (wantsAudio && tempWavPath && bundle.program.motionProgramV2) {
    const audioDur = Math.min(config.durationSec, config.totalFrames / Math.max(1, config.fps));
    const mv2Audio = bundle.program.motionProgramV2.audio;
    const stems = mv2Audio.stems ?? [];
    let wavBytes: Uint8Array;

    if (stems.length > 0 && bundle.resolvedAssets) {
      const { decodeAudioFileToStereoPcm, mixMultiTrackAudio } = await import('../../src/engine/audio/mixer');
      const { getSharedAssetLocker } = await import('../movenAssets/locker');
      const locker = getSharedAssetLocker();
      const pcmLookup: Record<string, ReturnType<typeof decodeAudioFileToStereoPcm>> = {};

      for (const stem of stems) {
        if (pcmLookup[stem.assetSlot]) continue;
        const entry = bundle.resolvedAssets.entries.find((e) => e.slotId === stem.assetSlot);
        if (!entry) continue;
        const found = locker.getBlobFilePath(entry.sha256);
        const filePath = found?.fullPath ?? (entry.localUri.startsWith('file://') ? entry.localUri.slice(7) : null);
        if (filePath && fs.existsSync(filePath)) {
          try {
            pcmLookup[stem.assetSlot] = decodeAudioFileToStereoPcm(filePath, 48000);
          } catch {
            // Skip unreadable stem gracefully
          }
        }
      }

      const mixed = mixMultiTrackAudio(mv2Audio, audioDur, pcmLookup, {
        sampleRate: 48000,
        includeProceduralScore: true,
        exportStems: Boolean(mv2Audio.exportStems),
      });
      wavBytes = mixed.wavBytes;
      if (mixed.stemBuffers) {
        const stemDir = path.join(path.dirname(outputPath), 'stems');
        fs.mkdirSync(stemDir, { recursive: true });
        for (const [name, bytes] of Object.entries(mixed.stemBuffers)) {
          fs.writeFileSync(path.join(stemDir, name), bytes);
        }
      }
    } else {
      const audioArtifact = renderMv2Audio(mv2Audio, audioDur, {
        sampleRate: 48000,
      });
      wavBytes = audioArtifact.wavBytes;
    }

    fs.writeFileSync(tempWavPath, wavBytes);
    const args =
      config.format === 'webm'
        ? ['-y', '-i', tempVideoPath, '-i', tempWavPath, '-c:v', 'copy', '-c:a', 'libopus', '-b:a', '128k', '-shortest', outputPath]
        : ['-y', '-i', tempVideoPath, '-i', tempWavPath, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', outputPath];
    execFileSync('ffmpeg', args, { stdio: 'ignore' });
    fs.rmSync(tempVideoPath, { force: true });
    fs.rmSync(tempWavPath, { force: true });
  }

  // Write sidecar credits.json + credits.md if bundle carries credits/manifest
  if (bundle.credits && bundle.credits.length > 0) {
    const { formatCreditsMarkdown } = await import('../../src/engine/assets/credits');
    const outDir = path.dirname(outputPath);
    fs.writeFileSync(path.join(outDir, 'credits.json'), JSON.stringify(bundle.credits, null, 2), 'utf8');
    fs.writeFileSync(
      path.join(outDir, 'credits.md'),
      formatCreditsMarkdown(bundle.program.title, bundle.credits),
      'utf8',
    );
  }

  onStatus?.('rendering', 99);
  const stat = fs.statSync(outputPath);
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(outputPath));
  return {
    fileBytes: stat.size,
    outputSha256: hash.digest('hex'),
  };
}

export function startExportJob(raw: unknown): {
  ok: true;
  job: ExportJobRecord;
} | {
  ok: false;
  error: string;
} {
  const validated = validateAndResolveExportRequest(raw);
  if (!validated.ok) return validated;

  const { bundle, config } = validated;
  const shortId = computeChecksum(`${bundle.checksum}-${crypto.randomUUID()}`).slice(0, 10);
  const id = `exp-${shortId}`;
  const fileName = `${bundle.program.id}-${config.resolution}-${config.fps}fps-${bundle.checksum.slice(0, 8)}.${config.format}`;
  const outputPath = path.join(EXPORT_DIR, `${id}-${fileName}`);
  const now = new Date().toISOString();

  const job: ExportJobRecord = {
    id,
    status: 'queued',
    progress: 0,
    format: config.format,
    quality: config.quality,
    resolution: config.resolution,
    width: config.width,
    height: config.height,
    fps: config.fps,
    totalFrames: config.totalFrames,
    durationSec: config.durationSec,
    mvnChecksum: bundle.checksum,
    fileName,
    outputPath,
    engine: 'remotion-renderer',
    createdAt: now,
    updatedAt: now,
  };
  jobs.set(id, job);

  // Fire-and-forget deterministic render job
  void renderBundleToFile(bundle, config, outputPath, (status, progress) => {
    const existing = jobs.get(id);
    if (!existing) return;
    existing.status = status;
    existing.progress = progress;
    existing.updatedAt = new Date().toISOString();
  })
    .then(({ fileBytes, outputSha256 }) => {
      const existing = jobs.get(id);
      if (!existing) return;
      existing.status = 'completed';
      existing.progress = 100;
      existing.fileBytes = fileBytes;
      existing.outputSha256 = outputSha256;
      existing.updatedAt = new Date().toISOString();
    })
    .catch((err) => {
      const existing = jobs.get(id);
      if (!existing) return;
      existing.status = 'failed';
      existing.error = err instanceof Error ? err.message : String(err);
      existing.updatedAt = new Date().toISOString();
    });

  return { ok: true, job };
}
