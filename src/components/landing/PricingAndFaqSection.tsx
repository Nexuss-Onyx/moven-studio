import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { CRAFT_SPECS, FAQ_ENTRIES, PLAN_TIERS } from './data';

interface PricingAndFaqSectionProps {
  onOpenAccess: (planName?: string) => void;
  onWatchReel: () => void;
}

export function PricingAndFaqSection({ onOpenAccess, onWatchReel }: PricingAndFaqSectionProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Quiet technical craft strip */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/60 py-10">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 font-mono-code text-[12px] uppercase tracking-[0.08em] text-[var(--ink-subtle)] sm:justify-between sm:px-6">
          {CRAFT_SPECS.map((spec) => (
            <span key={spec}>{spec}</span>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-[var(--bg)] py-16 sm:py-24 lg:py-[104px]">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <h2
                className="font-display text-balance text-[38px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px] lg:text-[52px]"
                style={{ letterSpacing: '-0.036em' }}
              >
                Simple studio plans
              </h2>
              <p className="mt-3 max-w-[460px] text-[16px] leading-[1.6] text-[var(--ink-muted)]">
                Start locally at zero cost. Scale when your studio ships weekly.
              </p>
            </div>

            <div
              role="group"
              aria-label="Billing interval"
              className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
            >
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                aria-pressed={billing === 'monthly'}
                className={`h-8 cursor-pointer rounded-full px-4 text-[13px] font-medium transition-colors duration-200 ${
                  billing === 'monthly'
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-soft'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('annual')}
                aria-pressed={billing === 'annual'}
                className={`h-8 cursor-pointer rounded-full px-4 text-[13px] font-medium transition-colors duration-200 ${
                  billing === 'annual'
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-soft'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Annual · Save 20%
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PLAN_TIERS.map((tier) => {
              const price = billing === 'annual' ? tier.annual : tier.monthly;
              return (
                <article
                  key={tier.id}
                  className={`flex flex-col justify-between rounded-[14px] border bg-[var(--surface-elevated)] p-7 transition-shadow duration-200 ${
                    tier.featured
                      ? 'border-[var(--accent)] shadow-float'
                      : 'border-[var(--border)] hover:shadow-card'
                  }`}
                  style={
                    tier.featured
                      ? { boxShadow: 'inset 0 2px 0 0 var(--accent), var(--shadow-float)' }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[26px] font-normal text-[var(--ink)]">
                        {tier.name}
                      </h3>
                      {tier.featured && (
                        <span className="font-mono-code text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent)]">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-2 min-h-[44px] text-[14px] leading-[1.55] text-[var(--ink-muted)]">
                      {tier.description}
                    </p>

                    <div className="mt-6 flex items-baseline gap-2 border-b border-[var(--border)] pb-6">
                      <span
                        className="font-display tabular-nums text-[44px] font-normal leading-none text-[var(--ink)]"
                        style={{ letterSpacing: '-0.03em' }}
                      >
                        {price}
                      </span>
                      <span className="text-[13px] text-[var(--ink-subtle)]">{tier.unit}</span>
                    </div>

                    <ul className="mt-6 space-y-3 text-[14px] leading-[1.5] text-[var(--ink-muted)]">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                            strokeWidth={2}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAccess(tier.name)}
                    className={`mt-8 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-200 ${
                      tier.featured
                        ? 'bg-[var(--accent)] text-[var(--on-accent)] hover:bg-[var(--accent-hover)]'
                        : 'border border-[var(--border)] bg-transparent text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    {tier.cta}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-[var(--bg)] py-16 sm:py-24 lg:py-[104px]">
        <div className="mx-auto max-w-[780px] px-5 sm:px-6">
          <h2
            className="font-display text-center text-[38px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px] lg:text-[52px]"
            style={{ letterSpacing: '-0.036em' }}
          >
            Questions
          </h2>

          <div className="mt-12 divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {FAQ_ENTRIES.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left text-[17px] font-medium leading-[1.4] text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)] sm:text-[18px]"
                  >
                    <span>{item.question}</span>
                    <Plus
                      className={`h-4 w-4 shrink-0 text-[var(--ink-subtle)] transition-transform duration-200 ${
                        isOpen ? 'rotate-45 text-[var(--accent)]' : ''
                      }`}
                      style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                      strokeWidth={1.8}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-6 pr-8 text-[15px] leading-[1.68] text-[var(--ink-muted)]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]/55 py-20 sm:py-28 lg:py-[120px]">
        <div className="mx-auto max-w-[700px] px-5 text-center sm:px-6">
          <h2
            className="font-display text-balance text-[42px] font-normal leading-[1.05] text-[var(--ink)] sm:text-[56px] lg:text-[64px]"
            style={{ letterSpacing: '-0.036em' }}
          >
            Begin your next film.
          </h2>
          <p className="mx-auto mt-5 max-w-[440px] text-balance text-[16px] leading-[1.6] text-[var(--ink-muted)] sm:text-[17px]">
            Join the next cohort of directors shaping calm, deliberate motion work.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAccess()}
              className="inline-flex h-[50px] cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] px-8 text-[15px] font-semibold text-[var(--on-accent)] shadow-soft transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Start a film
            </button>
            <button
              type="button"
              onClick={onWatchReel}
              className="inline-flex h-[50px] cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-7 text-[15px] font-semibold text-[var(--ink)] transition-colors duration-200 hover:border-[var(--ink)] hover:bg-[var(--surface)]"
            >
              Watch the reel
            </button>
          </div>
        </div>
      </section>

      {/* Minimal footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-12">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5 text-[var(--ink)]">
            <BrandMark className="h-5 w-5" />
            <span className="font-mono-code text-[12px] font-bold uppercase tracking-[0.06em]">
              Moven Studio
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--ink-muted)]"
          >
            <a href="#workflow" className="transition-colors duration-200 hover:text-[var(--ink)]">
              Workflow
            </a>
            <a href="#reel" className="transition-colors duration-200 hover:text-[var(--ink)]">
              Reel
            </a>
            <a href="#showcases" className="transition-colors duration-200 hover:text-[var(--ink)]">
              Showcases
            </a>
            <a href="#pricing" className="transition-colors duration-200 hover:text-[var(--ink)]">
              Pricing
            </a>
            <a href="#faq" className="transition-colors duration-200 hover:text-[var(--ink)]">
              FAQ
            </a>
          </nav>

          <p className="text-[13px] text-[var(--ink-subtle)]">© 2026 Moven Studio</p>
        </div>
      </footer>
    </>
  );
}
