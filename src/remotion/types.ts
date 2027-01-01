import type { CompiledMvnFile, QualityTier, ResolutionId } from '../engine/mvn/schema';

export interface MvnCompositionProps {
  bundle: CompiledMvnFile;
  showSafeZones?: boolean;
  resolution?: ResolutionId;
  fps?: number;
  quality?: QualityTier;
}

export function resolveOutputDimensions(
  aspect: '16:9' | '9:16' | '1:1' | '4:5',
  resolution: ResolutionId = '720p'
): { width: number; height: number } {
  const shortOrHeightMap: Record<ResolutionId, number> = {
    '360p': 360,
    '480p': 480,
    '720p': 720,
    '1080p': 1080,
    '1440p': 1440,
    '2160p': 2160,
    '4320p': 4320,
  };
  const h = shortOrHeightMap[resolution] ?? 720;
  // Ensure even dimensions for H.264/VP9 yuv420p encoding compatibility
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

  switch (aspect) {
    case '9:16':
      return { width: even((h * 9) / 16), height: even(h) };
    case '1:1':
      return { width: even(h), height: even(h) };
    case '4:5':
      return { width: even((h * 4) / 5), height: even(h) };
    case '16:9':
    default:
      return { width: even((h * 16) / 9), height: even(h) };
  }
}

export function computeFrameCount(durationSec: number, fps: number): number {
  return Math.max(1, Math.round(Math.max(0.1, durationSec) * Math.max(1, fps)));
}
