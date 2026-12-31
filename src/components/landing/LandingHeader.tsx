import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface LandingHeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAccess: (planName?: string) => void;
}

const NAV_LINKS = [
  { label: 'Workflow', href: '#workflow' },
  { label: 'Reel', href: '#reel' },
  { label: 'Showcases', href: '#showcases' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

export function LandingHeader({ theme, onToggleTheme, onOpenAccess }: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 h-[65px] surface-glass border-b border-[var(--border)] transition-colors duration-200"
      style={{ transitionTimingFunction: 'var(--ease-ui)' }}
    >
      <div className="mx-auto flex h-full max-w-[1180px] items-center justify-between px-5 sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)]"
        >
          <BrandMark className="h-6 w-6" />
          <span className="font-mono-code text-[13px] font-bold tracking-[0.06em] uppercase">
            Moven Studio
          </span>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-[14px] font-medium text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-transparent text-[var(--ink-muted)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" strokeWidth={1.6} /> : <Sun className="h-4 w-4" strokeWidth={1.6} />}
          </button>

          <button
            type="button"
            onClick={() => onOpenAccess()}
            className="hidden h-9 cursor-pointer items-center rounded-full bg-[var(--accent)] px-5 text-[14px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] sm:inline-flex"
          >
            Start a film
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)] md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" strokeWidth={1.7} /> : <Menu className="h-4 w-4" strokeWidth={1.7} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="border-b border-[var(--border)] bg-[var(--bg)] px-5 py-4 shadow-soft md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAccess();
              }}
              className="mt-2 inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] px-5 text-[14px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Start a film
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
