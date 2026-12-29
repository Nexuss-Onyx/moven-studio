/**
 * Moven Multi-Resolution Video & `.mvn` Bundle Exporter
 *
 * Supports target presets from 360p Standard up to 4320p 8K Master at 24–120 FPS
 * across Normal / High / Ultra / Master quality tiers.
 *
 * Uses offscreen canvas deterministic frame stepping + MediaRecorder VP9/VP8/H.264
 * encoding when supported by the browser. Includes memory-safe capping hints for
 * ultra-high resolutions in browser environments.
 */

import {
  CompiledMvnFile,
  FpsPreset,
  QUALITY_MULTIPLIERS,
  QualityTier,
  RESOLUTION_PRESETS,
  ResolutionId,
} from '../mvn/schema';
import { serializeMvn } from '../mvn/compiler';
import { MovenRenderer } from './renderer';

export interface ExportConfig {
  resolution: ResolutionId;
  fps: FpsPreset;
  quality: QualityTier;
}

export interface ExportProgress {
  phase: 'idle' | 'rendering' | 'encoding' | 'done' | 'error';
  progress: number; // 0..1
  currentFrame: number;
  totalFrames: number;
  note?: string;
}

export function downloadMvnFile(bundle: CompiledMvnFile): void {
  const content = serializeMvn(bundle);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${bundle.program.id}.mvn`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function pickSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  if (typeof MediaRecorder === 'undefined') return 'video/webm';
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return 'video/webm';
}

export async function exportMvnVideo(
  bundle: CompiledMvnFile,
  config: ExportConfig,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal
): Promise<Blob | null> {
  const preset = RESOLUTION_PRESETS.find((r) => r.id === config.resolution) ?? RESOLUTION_PRESETS[3];
  const qual = QUALITY_MULTIPLIERS[config.quality];

  // Guard against browser GPU/RAM crash on 8K canvases: cap live WebM encoder safely if needed
  const MAX_BROWSER_DIM = 3840;
  const scaleDown = preset.width > MAX_BROWSER_DIM ? MAX_BROWSER_DIM / preset.width : 1;
  const renderW = Math.round(preset.width * scaleDown);
  const renderH = Math.round(preset.height * scaleDown);

  const canvas = document.createElement('canvas');
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    onProgress({ phase: 'error', progress: 0, currentFrame: 0, totalFrames: 0, note: '2D canvas unavailable.' });
    return null;
  }

  if (typeof MediaRecorder === 'undefined' || !('captureStream' in canvas)) {
    onProgress({
      phase: 'error',
      progress: 0,
      currentFrame: 0,
      totalFrames: 0,
      note: 'MediaRecorder video export is not supported in this browser.',
    });
    return null;
  }

  const renderer = new MovenRenderer();
  const totalFrames = Math.max(1, Math.ceil(bundle.program.duration * config.fps));
  const mimeType = pickSupportedMimeType();
  const bps = Math.round(preset.recommendedBitrateMbps * qual.bitrateFactor * 1_000_000);

  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack & { requestFrame?: () => void };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: Math.min(bps, 80_000_000),
    });
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start();

  const note =
    scaleDown < 1
      ? `Browser encoder capped ${preset.id} to ${renderW}x${renderH} (full 8K spec saved in .mvn)`
      : `Encoding ${renderW}x${renderH} @ ${config.fps}fps (${qual.label})`;

  const frameIntervalMs = Math.max(1, Math.round(1000 / Math.min(config.fps, 60)));

  for (let frame = 0; frame < totalFrames; frame++) {
    if (signal?.aborted) {
      recorder.stop();
      onProgress({ phase: 'idle', progress: 0, currentFrame: 0, totalFrames, note: 'Export cancelled.' });
      return null;
    }

    const t = frame / config.fps;
    renderer.renderFrame(bundle, t, ctx, renderW, renderH);
    if (typeof track.requestFrame === 'function') {
      track.requestFrame();
    }

    onProgress({
      phase: 'rendering',
      progress: frame / totalFrames,
      currentFrame: frame + 1,
      totalFrames,
      note,
    });

    // Yield cleanly to browser event loop
    await new Promise((r) => setTimeout(r, frameIntervalMs));
  }

  onProgress({ phase: 'encoding', progress: 0.99, currentFrame: totalFrames, totalFrames, note: 'Finalizing container…' });
  recorder.stop();
  const blob = await stopped;

  // Trigger download automatically
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${bundle.program.id}-${preset.id}-${config.fps}fps.webm`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  onProgress({
    phase: 'done',
    progress: 1,
    currentFrame: totalFrames,
    totalFrames,
    note: `Exported ${bundle.program.id}-${preset.id}-${config.fps}fps.webm`,
  });

  return blob;
}
