import { useEffect, useState } from 'react';
import { AccessModal } from './components/landing/AccessModal';
import { EditorialAndReelSection } from './components/landing/EditorialAndReelSection';
import { HeroSection } from './components/landing/HeroSection';
import { LandingHeader } from './components/landing/LandingHeader';
import { PricingAndFaqSection } from './components/landing/PricingAndFaqSection';
import { ShowcaseArcSection } from './components/landing/ShowcaseArcSection';
import { WalkthroughSection } from './components/landing/WalkthroughSection';
import { StudioEmptyState } from './components/workspace/StudioEmptyState';

const THEME_KEY = 'moven_landing_theme_v1';

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Default to light gallery mode
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [accessOpen, setAccessOpen] = useState(false);
  const [accessPlan, setAccessPlan] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const handleEnterWorkspace = (planName?: string) => {
    if (planName === 'Production House') {
      setAccessPlan(planName);
      setAccessOpen(true);
      return;
    }
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenUpgrade = () => {
    setAccessPlan('Director');
    setAccessOpen(true);
  };

  const handleWatchReel = () => {
    const el = document.getElementById('reel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (view === 'workspace') {
    return (
      <>
        <StudioEmptyState
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          onBackToLanding={handleBackToLanding}
          onOpenUpgrade={handleOpenUpgrade}
        />
        <AccessModal
          open={accessOpen}
          planName={accessPlan}
          onClose={() => setAccessOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <LandingHeader
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenAccess={handleEnterWorkspace}
      />

      <main>
        <HeroSection
          theme={theme}
          onSetTheme={setTheme}
          onOpenAccess={() => handleEnterWorkspace()}
          onWatchReel={handleWatchReel}
        />

        <WalkthroughSection onOpenAccess={() => handleEnterWorkspace()} />

        <EditorialAndReelSection />

        <ShowcaseArcSection />

        <PricingAndFaqSection
          onOpenAccess={handleEnterWorkspace}
          onWatchReel={handleWatchReel}
        />
      </main>

      <AccessModal
        open={accessOpen}
        planName={accessPlan}
        onClose={() => setAccessOpen(false)}
      />
    </div>
  );
}
