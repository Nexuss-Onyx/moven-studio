import { useState } from 'react';
import { Play } from 'lucide-react';
import { HERO_MEDIA, PIPELINE_STEPS } from './data';

export function EditorialAndReelSection() {
  const [reelPlaying, setReelPlaying] = useState(false);

  return (
    <>
      {/* Two-column quiet editorial craft rhythm */}
      <section className="bg-[var(--bg)] py-16 sm:py-24 lg:py-[104px]">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-12 px-5 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-[72px]">
          <div className="lg:sticky lg:top-[104px] lg:self-start">
            <h2
              className="font-display text-balance text-[40px] font-normal leading-[1.06] text-[var(--ink)] sm:text-[52px] lg:text-[58px]"
              style={{ letterSpacing: '-0.036em' }}
            >
              One continuous thread, frame to sound.
            </h2>
            <p className="mt-6 max-w-[440px] text-pretty text-[16px] leading-[1.65] text-[var(--ink-muted)] sm:text-[17px]">
              Most tools shatter a film into disconnected drafts. Moven Studio keeps your brief,
              research, narration, and musical tempo bound together from opening frame to final cut.
            </p>
          </div>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {PIPELINE_STEPS.map((step) => (
              <div
                key={step.num}
                className="grid grid-cols-[44px_1fr] items-baseline gap-4 py-7 sm:py-8"
              >
                <span className="font-mono-code text-[13px] font-bold text-[var(--accent)]">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display text-[22px] font-normal leading-[1.2] text-[var(--ink)] sm:text-[24px]">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-[460px] text-[15px] leading-[1.6] text-[var(--ink-muted)]">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screening Room — real bundled 60s master film inside a museum-grade 16:9 frame */}
      <section id="reel" className="bg-[var(--bg)] pb-16 sm:pb-24 lg:pb-[104px]">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-6">
          <div className="relative aspect-video w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[#0B0E0D] shadow-stage">
            {reelPlaying ? (
              <video
                src={HERO_MEDIA.masterVideoUrl}
                poster={HERO_MEDIA.reelPoster}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <button
                type="button"
                onClick={() => setReelPlaying(true)}
                aria-label="Play Moven Studio master film: AGI — The Quiet Dawn"
                className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden"
              >
                <img
                  src={HERO_MEDIA.reelPoster}
                  alt="Moven Studio Screening Room poster frame"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                />
                <div
                  className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-80"
                  style={{
                    background:
                      'radial-gradient(circle at center, rgba(11,14,13,0.18) 0%, rgba(11,14,13,0.52) 100%)',
                  }}
                />
                <span className="relative z-10 inline-flex h-[76px] w-[76px] items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors duration-200 group-hover:border-transparent group-hover:bg-[var(--accent)]">
                  <Play className="h-7 w-7 translate-x-[2px]" strokeWidth={1.6} />
                </span>
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[12px] tracking-[0.04em] text-[var(--ink-subtle)]">
            <span>AGI — THE QUIET DAWN</span>
            <span>01:00 · 100 BPM · 24 FPS · MASTER CUT</span>
          </div>
        </div>
      </section>
    </>
  );
}
