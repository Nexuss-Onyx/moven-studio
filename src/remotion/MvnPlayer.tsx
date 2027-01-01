import { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ChevronLeft,
  ChevronRight,
  Frame,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CompiledMvnFile, ResolutionId } from '../engine/mvn/schema';
import { MvnComposition } from './MvnComposition';
import { computeFrameCount, resolveOutputDimensions } from './types';

export interface MvnPlayerProps {
  bundle: CompiledMvnFile;
  resolution?: ResolutionId;
  fps?: number;
  initialShowSafeZones?: boolean;
  onFrameChange?: (frame: number, timeSec: number) => void;
}

function formatTimecode(frame: number, fps: number): string {
  const safeFps = Math.max(1, Math.round(fps));
  const totalSec = Math.floor(frame / safeFps);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  const ff = frame % safeFps;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
}

/**
 * Studio preview player backed directly by `@remotion/player` and `MvnComposition`.
 * Shares the exact same deterministic frame evaluator as headless server export.
 */
export function MvnPlayer({
  bundle,
  resolution,
  fps: fpsOverride,
  initialShowSafeZones = false,
  onFrameChange,
}: MvnPlayerProps) {
  const playerRef = useRef<PlayerRef | null>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(initialShowSafeZones);

  const fps = fpsOverride ?? bundle.exportProfile?.fps ?? bundle.program.defaultFps ?? 30;
  const duration = bundle.renderPlan?.duration ?? bundle.program.duration;
  const durationInFrames = useMemo(() => computeFrameCount(duration, fps), [duration, fps]);
  const aspect = bundle.renderPlan?.aspect ?? bundle.program.aspect ?? '16:9';
  const dims = useMemo(
    () => resolveOutputDimensions(aspect, resolution ?? '720p'),
    [aspect, resolution]
  );

  const scenes = bundle.renderPlan?.scenes ?? [];
  const currentTimeSec = currentFrame / Math.max(1, fps);
  const activeScene = useMemo(() => {
    return (
      scenes.find((s) => currentTimeSec >= s.start && currentTimeSec < s.end) ??
      scenes[scenes.length - 1] ??
      null
    );
  }, [scenes, currentTimeSec]);

  useEffect(() => {
    setCurrentFrame(0);
    setPlaying(false);
    playerRef.current?.seekTo(0);
  }, [bundle.checksum]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);
      onFrameChange?.(f, f / Math.max(1, fps));
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
    };
  }, [fps, onFrameChange]);

  const seekFrame = (target: number) => {
    const clamped = Math.max(0, Math.min(durationInFrames - 1, Math.round(target)));
    playerRef.current?.seekTo(clamped);
    setCurrentFrame(clamped);
    onFrameChange?.(clamped, clamped / Math.max(1, fps));
  };

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    if (playing) p.pause();
    else p.play();
  };

  return (
    <div className="flex flex-col gap-3" data-testid="mvn-player">
      {/* Stage Viewport */}
      <div className="relative overflow-hidden rounded-[14px] border border-[var(--border)] bg-[#0D0F0E] shadow-card">
        <div
          className="relative mx-auto w-full"
          style={{
            aspectRatio: `${dims.width} / ${dims.height}`,
            maxHeight: '440px',
          }}
        >
          <Player
            ref={playerRef}
            component={MvnComposition}
            inputProps={{ bundle, showSafeZones }}
            durationInFrames={durationInFrames}
            fps={fps}
            compositionWidth={dims.width}
            compositionHeight={dims.height}
            style={{ width: '100%', height: '100%' }}
            controls={false}
            loop
            acknowledgeRemotionLicense
          />
        </div>
      </div>

      {/* Frame-accurate Transport Bar */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => seekFrame(0)}
              aria-label="Jump to frame 0"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => seekFrame(currentFrame - 1)}
              aria-label="Step back one frame"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 text-[12px] font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-90"
            >
              {playing ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={2} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => seekFrame(currentFrame + 1)}
              aria-label="Step forward one frame"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-code text-[11.5px] font-medium text-[var(--ink)]" data-testid="mvn-timecode">
              {formatTimecode(currentFrame, fps)} / {formatTimecode(durationInFrames - 1, fps)}
            </span>
            <span className="hidden font-mono-code text-[11px] text-[var(--ink-subtle)] sm:inline">
              F{currentFrame}
            </span>
            <button
              type="button"
              onClick={() => setShowSafeZones((prev) => !prev)}
              aria-pressed={showSafeZones}
              aria-label="Toggle safe-area guides"
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border px-2 text-[11px] font-medium transition-colors ${
                showSafeZones
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Frame className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Safe</span>
            </button>
          </div>
        </div>

        {/* Scrubber */}
        <div className="mt-2.5">
          <input
            type="range"
            min={0}
            max={Math.max(0, durationInFrames - 1)}
            value={currentFrame}
            onChange={(e) => seekFrame(Number(e.target.value))}
            aria-label="Scrub timeline frame"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--border)] accent-[var(--accent)]"
          />
        </div>

        {/* Scene Jump Strip */}
        {scenes.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {scenes.map((scene) => {
              const isActive = activeScene?.id === scene.id;
              const transDur = scene.transitionIn.durationSec ?? 0;
              const settledOffset =
                transDur > 0 ? Math.min(transDur + 0.05, (scene.end - scene.start) * 0.25) : 0;
              const targetFrame = Math.ceil((scene.start + settledOffset + 0.001) * fps);
              return (
                <button
                  key={scene.id}
                  type="button"
                  title={`${scene.role.toUpperCase()} — ${scene.label}`}
                  onClick={() => seekFrame(targetFrame)}
                  className={`max-w-[220px] cursor-pointer truncate rounded-[6px] border px-2 py-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="font-mono-code mr-1 text-[9.5px] uppercase opacity-70">{scene.role}</span>
                  {scene.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
