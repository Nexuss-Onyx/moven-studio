import { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ChevronLeft,
  ChevronRight,
  Frame,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CompiledMvnFile, ResolutionId } from '../engine/mvn/schema';
import { MvnComposition } from './MvnComposition';
import { computeFrameCount, resolveOutputDimensions } from './types';

export interface MvnPlayerProps {
  bundle: CompiledMvnFile;
  resolution?: ResolutionId;
  fps?: number;
  initialShowSafeZones?: boolean;
  audioWavBytes?: Uint8Array;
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
  audioWavBytes,
  onFrameChange,
}: MvnPlayerProps) {
  const playerRef = useRef<PlayerRef | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(initialShowSafeZones);

  const fps = fpsOverride ?? bundle.exportProfile?.fps ?? bundle.program.defaultFps ?? 30;
  const duration = bundle.renderPlanV2?.duration ?? bundle.renderPlan?.duration ?? bundle.program.duration;
  const durationInFrames = useMemo(() => computeFrameCount(duration, fps), [duration, fps]);
  const aspect = bundle.renderPlanV2?.aspect ?? bundle.renderPlan?.aspect ?? bundle.program.aspect ?? '16:9';
  const dims = useMemo(
    () => resolveOutputDimensions(aspect, resolution ?? '720p'),
    [aspect, resolution]
  );

  // Create object URL for live synthesized WAV playback
  const audioUrl = useMemo(() => {
    if (!audioWavBytes || audioWavBytes.length < 44) return null;
    const copy = new Uint8Array(audioWavBytes.byteLength);
    copy.set(audioWavBytes);
    const blob = new Blob([copy], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  }, [audioWavBytes]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const beats = useMemo(() => {
    if (bundle.renderPlanV2) {
      return bundle.renderPlanV2.beats.map((b) => ({
        id: b.id,
        role: b.role,
        label: b.label,
        start: b.start,
        end: b.end,
        transitionDur: 0.45,
      }));
    }
    return (bundle.renderPlan?.scenes ?? []).map((s) => ({
      id: s.id,
      role: s.role,
      label: s.label,
      start: s.start,
      end: s.end,
      transitionDur: s.transitionIn.durationSec ?? 0,
    }));
  }, [bundle]);

  const waveformBars = useMemo(() => {
    const rms = bundle.audioEnvelopes?.rms ?? bundle.renderPlanV2?.audioEnvelopes?.rms ?? [];
    if (rms.length === 0) return [];
    const buckets = 64;
    const step = rms.length / buckets;
    const out: number[] = [];
    for (let i = 0; i < buckets; i++) {
      const start = Math.floor(i * step);
      const end = Math.max(start + 1, Math.floor((i + 1) * step));
      let sum = 0;
      for (let j = start; j < end && j < rms.length; j++) sum += rms[j];
      out.push(Math.max(0.12, Math.min(1, sum / (end - start))));
    }
    return out;
  }, [bundle]);

  const currentTimeSec = currentFrame / Math.max(1, fps);
  const activeBeat = useMemo(() => {
    return (
      beats.find((s) => currentTimeSec >= s.start && currentTimeSec < s.end) ??
      beats[beats.length - 1] ??
      null
    );
  }, [beats, currentTimeSec]);

  useEffect(() => {
    setCurrentFrame(0);
    setPlaying(false);
    playerRef.current?.seekTo(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [bundle.checksum]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);
      onFrameChange?.(f, f / Math.max(1, fps));
    };
    const onPlay = () => {
      setPlaying(true);
      if (audioRef.current && !muted) {
        audioRef.current.currentTime = currentFrame / Math.max(1, fps);
        audioRef.current.play().catch(() => {});
      }
    };
    const onPause = () => {
      setPlaying(false);
      audioRef.current?.pause();
    };
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
    };
  }, [fps, muted, onFrameChange, currentFrame]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
      if (playing && !muted) audioRef.current.play().catch(() => {});
    }
  }, [muted, playing]);

  const seekFrame = (target: number) => {
    const clamped = Math.max(0, Math.min(durationInFrames - 1, Math.round(target)));
    playerRef.current?.seekTo(clamped);
    setCurrentFrame(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped / Math.max(1, fps);
    }
    onFrameChange?.(clamped, clamped / Math.max(1, fps));
  };

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    if (playing) p.pause();
    else p.play();
  };

  const progressPct = durationInFrames > 1 ? (currentFrame / (durationInFrames - 1)) * 100 : 0;

  return (
    <div className="flex flex-col gap-3" data-testid="mvn-player">
      {audioUrl && <audio ref={audioRef} src={audioUrl} loop preload="auto" muted={muted} />}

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
            {audioUrl && (
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            )}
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

        {/* Audio Waveform Envelope Scrubber */}
        <div className="relative mt-3 flex flex-col gap-2">
          {waveformBars.length > 0 && (
            <div className="relative flex h-8 items-end gap-[2px] overflow-hidden rounded-[8px] bg-[var(--bg)] px-1.5 py-1.5" aria-hidden="true">
              {waveformBars.map((amp, i) => {
                const barPct = (i / waveformBars.length) * 100;
                const active = barPct <= progressPct;
                return (
                  <div
                    key={i}
                    className="flex-1 rounded-full transition-colors"
                    style={{
                      height: `${Math.round(amp * 100)}%`,
                      backgroundColor: active ? 'var(--accent)' : 'var(--border-strong)',
                      opacity: active ? 0.92 : 0.45,
                    }}
                  />
                );
              })}
              {/* Subtle vertical playhead line aligned inside waveform */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[var(--accent)]"
                style={{ left: `${progressPct}%` }}
              />
            </div>
          )}
          <input
            type="range"
            min={0}
            max={Math.max(0, durationInFrames - 1)}
            value={currentFrame}
            onChange={(e) => seekFrame(Number(e.target.value))}
            aria-label="Scrub timeline frame"
            className="my-0.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--border)] accent-[var(--accent)]"
          />
        </div>

        {/* Beat Jump Strip */}
        {beats.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {beats.map((scene) => {
              const isActive = activeBeat?.id === scene.id;
              const settledOffset =
                scene.transitionDur > 0
                  ? Math.min(scene.transitionDur + 0.05, (scene.end - scene.start) * 0.25)
                  : 0;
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
