import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { STUDIO_PILLARS, WALKTHROUGH_ARCHETYPES } from './data';

export function WalkthroughSection({ onOpenAccess }: { onOpenAccess: () => void }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotionRef.current) setAutoPlay(false);
  }, []);

  useEffect(() => {
    if (!autoPlay || reducedMotionRef.current) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WALKTHROUGH_ARCHETYPES.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const current = WALKTHROUGH_ARCHETYPES[activeIndex];

  const handleSelectArchetype = (idx: number) => {
    setActiveIndex(idx);
    setAutoPlay(false);
  };

  return (
    <section
      id="workflow"
      className="bg-[var(--bg)] py-16 sm:py-24 lg:py-[104px]"
    >
      <div className="mx-auto max-w-[1180px] px-5 sm:px-6">
        <div className="mx-auto max-w-[680px] text-center">
          <h2
            className="font-display text-balance text-[38px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px] lg:text-[52px]"
            style={{ letterSpacing: '-0.036em' }}
          >
            How Moven Studio works
          </h2>
          <p className="mt-4 text-balance text-[16px] leading-[1.6] text-[var(--ink-muted)] sm:text-[17px]">
            Bring one clear idea. Direct, verify, voice, and master every frame in one room.
          </p>
        </div>

        {/* Interactive darkroom theater window */}
        <div className="mt-10 overflow-hidden rounded-[20px] border border-[var(--stage-border)] bg-[var(--stage-bg)] text-[var(--stage-ink)] shadow-stage sm:mt-12">
          {/* Minimal studio chrome header */}
          <div className="flex items-center justify-between border-b border-[var(--stage-border)] px-5 py-3 text-[12px] text-[var(--stage-muted)]">
            <div className="flex items-center gap-4">
              <span className="font-mono-code font-bold tracking-[0.06em] text-white/90">
                MOVEN
              </span>
              <span className="hidden text-white/40 sm:inline">/</span>
              <span className="hidden sm:inline">Stage · {current.stage}</span>
            </div>
            <div className="font-mono-code flex items-center gap-3 text-[11px] tracking-[0.04em]">
              <span>{current.format}</span>
              <span className="text-white/30">·</span>
              <span>{current.bpm}</span>
              <span className="text-white/30">·</span>
              <span>{current.duration}</span>
            </div>
          </div>

          {/* Workspace body */}
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr]">
            {/* Left stage rail */}
            <aside className="hidden border-r border-[var(--stage-border)] p-4 lg:flex lg:flex-col lg:justify-between">
              <div className="space-y-1">
                <p className="px-3 pb-2 font-mono-code text-[11px] uppercase tracking-[0.08em] text-white/45">
                  Pipeline
                </p>
                {STUDIO_PILLARS.map((pillar) => {
                  const isActive = pillar.id === current.stage;
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => {
                        const match = WALKTHROUGH_ARCHETYPES.findIndex(
                          (item) => item.stage === pillar.id
                        );
                        if (match >= 0) handleSelectArchetype(match);
                      }}
                      className={`flex w-full cursor-pointer flex-col rounded-[10px] px-3 py-2.5 text-left transition-colors duration-200 ${
                        isActive
                          ? 'bg-white/10 text-white'
                          : 'text-white/55 hover:bg-white/5 hover:text-white/90'
                      }`}
                    >
                      <span className="flex items-center justify-between text-[13px] font-semibold">
                        <span>{pillar.id}</span>
                        {isActive && (
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent)' }}
                          />
                        )}
                      </span>
                      <span className="mt-0.5 text-[11px] text-white/45">{pillar.caption}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-[12px] border border-[var(--stage-border)] bg-white/[0.03] p-3.5">
                <p className="font-mono-code text-[10px] uppercase tracking-[0.08em] text-white/45">
                  Active output
                </p>
                <p className="mt-1 text-[13px] leading-[1.45] text-white/85">{current.note}</p>
              </div>
            </aside>

            {/* Main interactive composition frame */}
            <div className="relative flex flex-col justify-between gap-6 p-5 sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1.15fr_0.85fr] lg:gap-10">
                <div>
                  <h3
                    className="font-display text-balance text-[28px] font-normal leading-[1.14] text-white sm:text-[36px]"
                    style={{ letterSpacing: '-0.028em' }}
                  >
                    What should we make?
                  </h3>
                  <p className="mt-2 text-[14px] text-white/60">
                    Bring an idea. Leave with a finished, reversible master.
                  </p>

                  {/* Simulated director brief composer */}
                  <div className="mt-6 rounded-[14px] border border-[var(--stage-border)] bg-[var(--stage-surface)] p-4 sm:p-5">
                    <p className="min-h-[64px] text-[15px] leading-[1.6] text-white/92 transition-opacity duration-200">
                      {current.brief}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                      <span className="font-mono-code text-[11px] text-white/50">
                        {current.format} · {current.duration}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenAccess}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                      >
                        <span>Start production</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live cinema frame preview */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-white/12 bg-black/40 sm:aspect-[16/11] md:aspect-[4/5]">
                  {WALKTHROUGH_ARCHETYPES.map((item, idx) => (
                    <img
                      key={item.id}
                      src={item.image}
                      alt={`${item.label} preview still`}
                      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                        idx === activeIndex ? 'opacity-100' : 'opacity-0'
                      }`}
                      style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                    />
                  ))}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(11,14,13,0) 0%, rgba(11,14,13,0.84) 100%)',
                    }}
                  />
                  <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white">
                    <div>
                      <p className="text-[13px] font-semibold">{current.label}</p>
                      <p className="font-mono-code text-[11px] text-white/70">{current.note}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom archetype selector bar (openmontage rhythm) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--stage-border)] bg-black/25 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                aria-label={autoPlay ? 'Pause walkthrough' : 'Play walkthrough'}
                className="mr-1 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-white/5 text-white/85 transition-colors duration-200 hover:bg-white/15"
              >
                {autoPlay ? (
                  <Pause className="h-3 w-3" strokeWidth={2} />
                ) : (
                  <Play className="h-3 w-3 translate-x-[0.5px]" strokeWidth={2} />
                )}
              </button>

              {WALKTHROUGH_ARCHETYPES.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectArchetype(idx)}
                    aria-pressed={selected}
                    className={`h-8 cursor-pointer rounded-full px-3.5 text-[12px] font-medium transition-colors duration-200 ${
                      selected
                        ? 'bg-[#F7F5F0] text-[#141614]'
                        : 'text-white/65 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveIndex(0);
                setAutoPlay(true);
              }}
              aria-label="Restart walkthrough"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-white/5 text-white/75 transition-colors duration-200 hover:bg-white/15 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
