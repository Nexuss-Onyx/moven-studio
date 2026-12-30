import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Grid3X3,
} from 'lucide-react';
import { MovenRenderer } from '../engine/render/renderer';
import { MovenSoundEngine } from '../engine/audio/soundDesign';
import { compileMvn } from '../engine/mvn/compiler';
import type { MvnSourceProgram } from '../engine/mvn/schema';
import type { CompiledMvnFile } from '../engine/mvn/schema';
import type { ContinuousAudioEngine } from '../audio/dsp/playbackEngine';

interface StageCanvasProps {
  program: MvnSourceProgram;
  currentTime: number;
  isPlaying: boolean;
  onTimeChange: (t: number) => void;
  onTogglePlay: () => void;
  onBundleReady?: (bundle: CompiledMvnFile | null) => void;
  audioEngine?: ContinuousAudioEngine | null;
  hasSynthesizedVoice?: boolean;
  compact?: boolean;
  theaterMode?: boolean;
  onToggleTheater?: () => void;
}

export function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const d = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
}

export function StageCanvas({
  program,
  currentTime,
  isPlaying,
  onTimeChange,
  onTogglePlay,
  onBundleReady,
  audioEngine,
  hasSynthesizedVoice = false,
  compact = false,
  theaterMode = false,
  onToggleTheater,
}: StageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<MovenRenderer | null>(null);
  const soundRef = useRef<MovenSoundEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(currentTime);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(false);

  const compileResult = useMemo(() => compileMvn(program), [program]);
  const bundle = compileResult.bundle;

  useEffect(() => {
    onBundleReady?.(bundle);
  }, [bundle, onBundleReady]);

  // Keep ref in sync with controlled prop when user scrubs or clicks chapters
  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

  // Lazily instantiate deterministic renderer & procedural score engine once
  useEffect(() => {
    rendererRef.current = new MovenRenderer();
    soundRef.current = new MovenSoundEngine();
    soundRef.current.setEnabled(soundEnabled);
    return () => {
      soundRef.current?.reset();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    soundRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Render single crisp frame at currentTime whenever paused or program changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bundle || !rendererRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    rendererRef.current.renderFrame(bundle, currentTime, ctx, canvas.width, canvas.height, {
      showSafeZones,
    });
  }, [bundle, currentTime, showSafeZones]);

  // Playback loop (advances playhead, renders pure frames, triggers beat-grid music & foley)
  useEffect(() => {
    if (!isPlaying || !bundle) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (hasSynthesizedVoice && audioEngine) {
        audioEngine.pause();
      }
      return;
    }

    if (soundEnabled) {
      soundRef.current?.preloadDefaultMovenSfx();
    }

    lastFrameRef.current = performance.now();
    if (soundEnabled && soundRef.current) {
      soundRef.current.reset();
    }
    if (hasSynthesizedVoice && audioEngine && soundEnabled) {
      audioEngine.play(timeRef.current);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.06, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      const prev = timeRef.current;
      const next = prev + dt;

      if (next >= bundle.program.duration) {
        timeRef.current = 0;
        onTimeChange(0);
        soundRef.current?.reset();
        onTogglePlay();
        return;
      }

      timeRef.current = next;
      onTimeChange(next);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && rendererRef.current) {
        rendererRef.current.renderFrame(bundle, next, ctx, canvas.width, canvas.height, {
          showSafeZones,
        });
      }

      if (soundEnabled && soundRef.current) {
        const playedScore = soundRef.current.tickScore(bundle.program.score, prev, next);
        if (!playedScore) {
          soundRef.current.tick(bundle.program.soundCues, prev, next);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, bundle, soundEnabled, showSafeZones, hasSynthesizedVoice, audioEngine, onTimeChange, onTogglePlay]);

  const activeAct = useMemo(() => {
    return program.acts.find((a) => currentTime >= a.start && currentTime <= a.end) ?? program.acts[0];
  }, [program.acts, currentTime]);

  const handleRestart = () => {
    timeRef.current = 0;
    onTimeChange(0);
    soundRef.current?.reset();
    if (hasSynthesizedVoice && audioEngine) {
      audioEngine.seek(0);
    }
  };

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl overflow-hidden flex flex-col">
      {/* Stage Canvas Viewport */}
      <div
        className={`relative w-full bg-[#171816] flex items-center justify-center ${
          theaterMode ? 'aspect-video max-h-[68vh]' : compact ? 'aspect-video' : 'aspect-video'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          data-testid="moven-stage-canvas"
          aria-label={`Live motion preview for ${program.title}`}
          className="w-full h-full object-contain block"
        />
      </div>

      {/* Transport & Scrubber Bar */}
      <div className="px-4 py-3 bg-white border-t border-[#E5E2DA] flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={Math.max(1, program.duration)}
            step={0.05}
            value={Math.min(program.duration, currentTime)}
            aria-label="Timeline playhead"
            onChange={(e) => {
              const v = Number(e.target.value);
              timeRef.current = v;
              onTimeChange(v);
              soundRef.current?.reset();
              if (hasSynthesizedVoice && audioEngine) audioEngine.seek(v);
            }}
            className="studio-slider flex-1 cursor-pointer"
          />
          <span className="font-mono text-xs tabular-nums text-[#5F5E58] shrink-0 whitespace-nowrap text-right">
            {formatTimecode(currentTime)} / {formatTimecode(program.duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2B2D2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart from frame 0"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E2DA] text-[#5F5E58] hover:text-[#171816] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute preview audio' : 'Unmute preview audio'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E2DA] text-[#5F5E58] hover:text-[#171816] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="text-xs text-[#5F5E58] truncate max-w-[260px]">
            <span>{activeAct?.title ?? program.title}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{program.bpm} BPM</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{hasSynthesizedVoice ? 'Voice synced' : 'Score only'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSafeZones((s) => !s)}
              aria-pressed={showSafeZones}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSafeZones
                  ? 'bg-[#18A94E]/10 border-[#18A94E]/40 text-[#117A37]'
                  : 'border-[#E5E2DA] text-[#5F5E58] hover:text-[#171816]'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Guides
            </button>
            {onToggleTheater && (
              <button
                type="button"
                onClick={onToggleTheater}
                aria-label={theaterMode ? 'Exit theater mode' : 'Enter theater mode'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E2DA] text-[#5F5E58] hover:text-[#171816] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
