import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SHOWCASE_ITEMS, type ShowcaseItem } from './data';

const ARC_TILTS = [-3.2, -1.6, 0.2, 1.4, -0.9, 2.6];
const ARC_OFFSETS = [22, 6, -4, 8, 18, 2];

export function ShowcaseArcSection() {
  const [selected, setSelected] = useState<ShowcaseItem | null>(null);
  const [activeOffset, setActiveOffset] = useState(0);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const orderedItems = SHOWCASE_ITEMS.map((_, idx) => {
    const wrapped = (idx + activeOffset + SHOWCASE_ITEMS.length) % SHOWCASE_ITEMS.length;
    return SHOWCASE_ITEMS[wrapped];
  });

  return (
    <section
      id="showcases"
      className="overflow-hidden bg-[var(--bg)] py-16 sm:py-24 lg:py-[104px]"
    >
      <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-end sm:px-6">
        <div>
          <h2
            className="font-display text-balance text-[38px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px] lg:text-[52px]"
            style={{ letterSpacing: '-0.036em' }}
          >
            Made with Moven Studio
          </h2>
          <p className="mt-3 max-w-[460px] text-[16px] leading-[1.6] text-[var(--ink-muted)]">
            Six visual grammars shaped from a single calm design language.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setActiveOffset((prev) => (prev - 1 + SHOWCASE_ITEMS.length) % SHOWCASE_ITEMS.length)
            }
            aria-label="Previous showcase"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setActiveOffset((prev) => (prev + 1) % SHOWCASE_ITEMS.length)}
            aria-label="Next showcase"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Gentle curved arc gallery */}
      <div className="mx-auto mt-12 max-w-[1440px] px-5 sm:mt-16 sm:px-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-5">
          {orderedItems.map((item, idx) => {
            const tilt = ARC_TILTS[idx % ARC_TILTS.length];
            const offsetY = ARC_OFFSETS[idx % ARC_OFFSETS.length];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className="group flex cursor-pointer flex-col text-left transition-transform duration-300 lg:hover:-translate-y-2"
                style={{
                  transform: `translate3d(0, ${offsetY}px, 0) rotate(${tilt}deg)`,
                  transitionTimingFunction: 'var(--ease-ui)',
                }}
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)] shadow-card transition-shadow duration-300 group-hover:shadow-float">
                  <img
                    src={item.image}
                    alt={`${item.title} — ${item.category}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(11,14,13,0) 0%, rgba(11,14,13,0.78) 100%)',
                    }}
                  />
                  <span className="font-mono-code absolute right-3 bottom-3 text-[11px] text-white/85">
                    {item.duration}
                  </span>
                </div>
                <div className="mt-3 px-1">
                  <p className="text-[14px] font-semibold text-[var(--ink)] transition-colors duration-200 group-hover:text-[var(--accent)]">
                    {item.title}
                  </p>
                  <p className="text-[12px] text-[var(--ink-subtle)]">{item.category}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox inspection modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid w-full max-w-[760px] grid-cols-1 overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg)] shadow-stage sm:grid-cols-[0.9fr_1.1fr]"
          >
            <div className="aspect-[9/16] max-h-[420px] w-full overflow-hidden bg-black sm:max-h-[540px]">
              <img
                src={selected.image}
                alt={selected.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent)]">
                    {selected.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close preview"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </div>

                <h3
                  className="font-display mt-3 text-[32px] font-normal leading-[1.12] text-[var(--ink)]"
                  style={{ letterSpacing: '-0.028em' }}
                >
                  {selected.title}
                </h3>
                <p className="mt-4 text-[15px] leading-[1.65] text-[var(--ink-muted)]">
                  {selected.summary}
                </p>
              </div>

              <div className="mt-8 border-t border-[var(--border)] pt-4 font-mono-code text-[12px] text-[var(--ink-subtle)]">
                <div className="flex items-center justify-between">
                  <span>Duration</span>
                  <span className="text-[var(--ink)]">{selected.duration}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span>Specification</span>
                  <span className="text-[var(--ink)]">{selected.spec}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
