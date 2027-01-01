import { useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Pause, Play, Sun } from 'lucide-react';
import { HERO_MEDIA } from './data';

interface HeroSectionProps {
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  onOpenAccess: () => void;
  onWatchReel: () => void;
}

const MAX_TIMECODE_FRAMES = 24 * 24; // display-only timecode

function formatTimecode(frame: number): string {
  const safe = Math.max(0, Math.min(MAX_TIMECODE_FRAMES, Math.round(frame)));
  const totalSec = Math.floor(safe / 24);
  const f = safe % 24;
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}

export function HeroSection({
  theme,
  onSetTheme,
  onOpenAccess,
  onWatchReel,
}: HeroSectionProps) {
  const [frame, setFrame] = useState(106); // 00:04:10 opening frame
  const [playing, setPlaying] = useState(true);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotionRef.current) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing || reducedMotionRef.current) return;
    const id = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % (MAX_TIMECODE_FRAMES + 1));
    }, 1000 / 8); // Gentle cinematic tick advance
    return () => window.clearInterval(id);
  }, [playing]);

  const progress = frame / MAX_TIMECODE_FRAMES;

  const sceneTransform = useMemo(() => {
    const scrubShiftX = (progress - 0.5) * -28;
    const scrubShiftY = Math.sin(progress * Math.PI * 2) * -8;
    const parallaxX = pointer.x * 12;
    const parallaxY = pointer.y * 8;
    return `translate3d(${(scrubShiftX + parallaxX).toFixed(2)}px, ${(scrubShiftY + parallaxY).toFixed(2)}px, 0) scale(1.06)`;
  }, [progress, pointer]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotionRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setPointer({ x: nx, y: ny });
  };

  return (
    <section
      id="top"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
      className="relative flex min-h-[min(860px,calc(100svh-65px))] flex-col justify-between overflow-hidden bg-[var(--bg)]"
    >
      {/* Crossfading Day / Night fine-art cinema plate */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="h-full w-full transition-transform duration-300 ease-out"
          style={{ transform: sceneTransform }}
        >
          <img
            src={HERO_MEDIA.day}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-300 ${
              theme === 'light' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transitionTimingFunction: 'var(--ease-ui)' }}
          />
          <img
            src={HERO_MEDIA.night}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-300 ${
              theme === 'dark' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transitionTimingFunction: 'var(--ease-ui)' }}
          />
        </div>

        {/* Soft directional editorial scrim so headline contrast stays impeccable on every width */}
        <div
          className="absolute inset-0"
          style={{ background: 'var(--hero-fade)' }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-32"
          style={{ background: 'var(--hero-bottom-fade)' }}
        />
      </div>

      {/* Main editorial headline stack */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1180px] flex-1 items-center px-5 pt-16 pb-20 sm:px-6 sm:pt-20 md:py-24">
        <div className="max-w-[540px]">
          <h1
            className="font-display text-[52px] font-normal leading-[1.03] text-[var(--ink)] sm:text-[64px] lg:text-[76px]"
            style={{ letterSpacing: '-0.032em' }}
          >
            <span className="block">Moven</span>
            <span className="block italic text-[var(--accent)]">Studio</span>
          </h1>

          <p className="mt-6 max-w-[400px] text-balance text-[17px] leading-[1.55] text-[var(--ink-muted)] sm:text-[18px]">
            Direct, score, and finish cinema-grade motion films from a single brief.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenAccess}
              className="inline-flex h-[50px] cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] px-7 text-[15px] font-semibold text-[var(--on-accent)] shadow-soft transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Request early access
            </button>

            <button
              type="button"
              onClick={onWatchReel}
              className="group inline-flex h-[50px] cursor-pointer items-center gap-2.5 px-2 text-[15px] font-medium text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] transition-colors duration-200 group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" strokeWidth={1.8} />
              </span>
              <span className="underline decoration-transparent underline-offset-[6px] transition-colors duration-200 group-hover:decoration-current">
                Watch the reel
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Signature floating frosted-glass timeline scrubber bar */}
      <div className="relative z-10 mx-auto w-full max-w-[1180px] px-5 pb-6 sm:px-6 sm:pb-8">
        <div className="surface-bar flex flex-wrap items-center gap-3 rounded-[20px] px-3.5 py-3 text-white shadow-float sm:flex-nowrap sm:gap-4 sm:rounded-full sm:px-4 sm:py-2">
          <button
            type="button"
            onClick={() => setPlaying((prev) => !prev)}
            aria-label={playing ? 'Pause timeline scrub' : 'Play timeline scrub'}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors duration-200 hover:bg-white/20"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" strokeWidth={2} />
            )}
          </button>

          <span className="font-mono-code w-[74px] shrink-0 text-[13px] tracking-[0.04em] text-white/95">
            {formatTimecode(frame)}
          </span>

          <div className="timeline-ticks relative flex min-w-[120px] flex-1 items-center">
            <input
              type="range"
              min={0}
              max={MAX_TIMECODE_FRAMES}
              value={frame}
              aria-label="Hero timeline playhead"
              onChange={(e) => {
                setPlaying(false);
                setFrame(Number(e.target.value));
              }}
              className="moven-scrubber"
            />
          </div>

          <div
            role="group"
            aria-label="Lighting mode"
            className="ml-auto flex shrink-0 items-center rounded-full border border-white/16 bg-black/25 p-1"
          >
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors duration-200 ${
                theme === 'light'
                  ? 'bg-[#F7F5F0] text-[#141614]'
                  : 'text-white/78 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Day</span>
            </button>
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors duration-200 ${
                theme === 'dark'
                  ? 'bg-[#F3F1EC] text-[#0B0E0D]'
                  : 'text-white/78 hover:text-white'
              }`}
            >
              <Moon className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Night</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
