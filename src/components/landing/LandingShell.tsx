'use client';

import { useCallback, useEffect, useState } from 'react';
import { SiteNav } from '@/components/nav/SiteNav';
import { SmoothScroll } from '@/components/landing/SmoothScroll';
import { HeroSection } from '@/components/landing/HeroSection';
import { MilkPourTransition } from '@/components/hero/MilkPourTransition';
import { ProcessSection } from '@/components/landing/ProcessSection';
import { ProductsSection } from '@/components/landing/ProductsSection';
import { PromiseSection } from '@/components/landing/PromiseSection';
import { PackBuilder } from '@/components/range/PackBuilder';
import { B2BSection } from '@/components/b2b/B2BSection';
import { FaqSection } from '@/components/faq/FaqSection';
import { SiteFooter } from '@/components/footer/SiteFooter';
import { AiConcierge } from '@/components/concierge/AiConcierge';
import { IntroOverlay } from '@/components/intro/IntroOverlay';

export type LandingShellProps = {
  /** Passed from Server Component so absent MP3 never triggers a 404 console error. */
  hasAmbientAudio: boolean;
};

/**
 * Interactive storefront shell unifying:
 * - Fast sessionStorage-gated Vaigai milk-drop IntroOverlay (with Skip)
 * - Liquid Glass SiteNav + user-toggled AmbientAudioToggle + CartDrawer
 * - 4-section editorial rhythm (Hero → grounded MilkPourTransition → Process →
 *   Products → Promise) merged cleanly with preserved 3-Pack, B2B crates, FAQ,
 *   SiteFooter, and Vaigai AI Concierge.
 */
export function LandingShell({ hasAmbientAudio }: LandingShellProps) {
  const [scrolled, setScrolled] = useState(false);
  const [overDark, setOverDark] = useState(true);
  const [introVisible, setIntroVisible] = useState(true);
  const [navArmed, setNavArmed] = useState(true);

  const finishIntro = useCallback(() => {
    setNavArmed(true);
  }, []);

  const dismissIntro = useCallback(() => {
    setIntroVisible(false);
    setNavArmed(true);
  }, []);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const navHeight =
        document.querySelector<HTMLElement>('.site-nav')?.offsetHeight || 72;
      const topRect = document.getElementById('top')?.getBoundingClientRect();
      const pourRect = document.getElementById('milk-pour')?.getBoundingClientRect();
      const rangeRect = document.getElementById('range')?.getBoundingClientRect();

      setScrolled((prev) => {
        const next = window.scrollY > 28;
        return prev === next ? prev : next;
      });

      const overHero =
        topRect !== undefined && topRect.top <= navHeight && topRect.bottom > navHeight;
      const overPour =
        pourRect !== undefined && pourRect.top <= navHeight && pourRect.bottom > navHeight;
      const overRange =
        rangeRect !== undefined && rangeRect.top <= navHeight && rangeRect.bottom > navHeight;
      const nextDark = overHero || overPour || overRange;

      setOverDark((prev) => (prev === nextDark ? prev : nextDark));
    };

    const schedule = () => {
      if (raf === 0) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf !== 0) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <>
      <SmoothScroll />
      <SiteNav
        scrolled={scrolled}
        dark={overDark}
        armed={navArmed}
        hasAmbientAudio={hasAmbientAudio}
      />

      <main>
        <HeroSection />
        <MilkPourTransition />
        <ProcessSection />
        <ProductsSection />
        <PromiseSection />
        <PackBuilder />
        <B2BSection />
        <FaqSection />
      </main>

      <SiteFooter />
      <AiConcierge dark={overDark} />

      {introVisible ? (
        <IntroOverlay onFinish={finishIntro} onGone={dismissIntro} />
      ) : null}
    </>
  );
}

export default LandingShell;
