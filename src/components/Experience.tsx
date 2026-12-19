'use client';

/**
 * The page, assembled.
 *
 * `ExperienceBody` owns the few things that cross section boundaries: the
 * shared frame loader, the active flavour, and the scroll readout for the
 * pinned section. The fixed canvas sits outside `<main>` so no section can
 * trap it in a stacking context.
 *
 * The page ships three lazy films only (farm, range and UGC) — never an
 * auto-playing intro download against first paint.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { FlavorsHero } from '@/components/hero/FlavorsHero';
import { MilkPourTransition } from '@/components/hero/MilkPourTransition';
import { InsideSection } from '@/components/inside/InsideSection';
import { FaqSection } from '@/components/faq/FaqSection';
import { SiteFooter } from '@/components/footer/SiteFooter';
import { SiteNav } from '@/components/nav/SiteNav';
import { BottleStage } from '@/components/stage/BottleStage';
import { ShopSection } from '@/components/shop/ShopSection';
import { LineupShowcase } from '@/components/showcase/LineupShowcase';
import { PackBuilder } from '@/components/range/PackBuilder';
import { B2BSection } from '@/components/b2b/B2BSection';
import { UgcShowcase } from '@/components/ugc/UgcShowcase';
import { AiConcierge } from '@/components/concierge/AiConcierge';
import { IntroOverlay } from '@/components/intro/IntroOverlay';
import { ExperienceProvider, useExperience } from '@/components/ExperienceProvider';
import { FRAME_SEQUENCE, framePath } from '@/data/vaigaiVariants';
import { useFrameSequence } from '@/hooks/useFrameSequence';
import { clamp, prefersReducedMotion, smoothstep } from '@/lib/motion';
import { writeStage } from '@/lib/stageBus';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type InsideState = { step: number; on: boolean; storm: boolean };

export function Experience({ hasAmbientAudio = false }: { hasAmbientAudio?: boolean }) {
  return (
    <ExperienceProvider>
      <ExperienceBody hasAmbientAudio={hasAmbientAudio} />
    </ExperienceProvider>
  );
}

function ExperienceBody({ hasAmbientAudio }: { hasAmbientAudio: boolean }) {
  const { active, setActive, variant } = useExperience();
  const mainRef = useRef<HTMLElement | null>(null);

  const [scrolled, setScrolled] = useState(false);
  const [overDark, setOverDark] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const [navArmed, setNavArmed] = useState(false);
  const dismissIntro = useCallback(() => {
    setIntroVisible(false);
    setNavArmed(true);
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);
  const finishIntro = useCallback(() => {
    setNavArmed(true);
  }, []);
  const [inside, setInsideState] = useState<InsideState>({ step: 0, on: false, storm: false });
  const [shopParked, setShopParked] = useState(false);
  const insideRef = useRef<InsideState>({ step: 0, on: false, storm: false });
  /** Warm the priority bottle frames right after first paint. */
  const [framesWarm, setFramesWarm] = useState(false);
  const [compactViewport, setCompactViewport] = useState(false);

  useEffect(() => {
    setCompactViewport(window.innerWidth < 768);
    // Let first paint finish cleanly, then start warming priority bottle frames
    // immediately so the hero arc sharpens quickly without blocking initial load.
    let cancel = () => {};
    const arm = () => setFramesWarm(true);
    const rafId = window.requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(arm, { timeout: 240 });
        cancel = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(arm, 160);
        cancel = () => window.clearTimeout(id);
      }
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      cancel();
    };
  }, []);

  const path = useMemo(() => (index: number) => framePath(index), []);
  const sequence = useFrameSequence({
    framePath: path,
    totalFrames: FRAME_SEQUENCE.totalFrames,
    initialFrame: FRAME_SEQUENCE.totalFrames - 1,
    // The five settled bottles first, then key scrub stops along the pour path.
    priorityFrames: [239, 233, 227, 221, 215, 207, 160, 120, 80, 40, 0],
    concurrency: compactViewport ? 3 : 4,
    windowSize: compactViewport ? 7 : 11,
    enabled: framesWarm,
  });

  // Tell the canvas which flavour the solo bottle should wear.
  useEffect(() => {
    writeStage({ active });
  }, [active]);

  // Enforce `preload="metadata"` and off-viewport pause across all storefront videos.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video'));
    videos.forEach((video) => {
      video.preload = 'metadata';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (!entry.isIntersecting && !video.paused) {
            video.pause();
          }
        }
      },
      { threshold: 0 },
    );
    videos.forEach((video) => observer.observe(video));

    const onVisibility = () => {
      if (!document.hidden) return;
      videos.forEach((video) => {
        if (!video.paused) video.pause();
      });
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Subtle GPU-only scroll settle on secondary media frames with automatic cleanup.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.b2b-media__card, .ugc-frame');
        if (cards.length === 0) return;
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 12, scale: 0.992, force3D: true },
            {
              y: 0,
              scale: 1,
              duration: 0.6,
              ease: 'power3.out',
              immediateRender: false,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                once: true,
              },
            },
          );
        });
      });
    },
    { scope: mainRef },
  );

  /* -------------------------------------------------- scroll readout */

  useEffect(() => {
    let raf = 0;
    let vh = window.innerHeight;
    let navBottom = 72;

    let pourNode: HTMLElement | null = null;
    let insideNode: HTMLElement | null = null;
    let shopNode: HTMLElement | null = null;
    let rangeNode: HTMLElement | null = null;
    let tableNode: HTMLElement | null = null;
    let navNode: HTMLElement | null = null;

    let lastInsideP = '';
    let lastInsideVis = '';
    let lastShopEnter = '';

    const resolveNodes = () => {
      if (!pourNode || !pourNode.isConnected) pourNode = document.getElementById('milk-pour');
      if (!insideNode || !insideNode.isConnected) insideNode = document.getElementById('inside');
      if (!shopNode || !shopNode.isConnected) shopNode = document.getElementById('shop');
      if (!rangeNode || !rangeNode.isConnected) rangeNode = document.getElementById('range');
      if (!tableNode || !tableNode.isConnected) tableNode = document.getElementById('table');
      if (!navNode || !navNode.isConnected) {
        navNode = document.querySelector<HTMLElement>('.site-nav');
      }
    };

    const measureChrome = () => {
      vh = window.innerHeight;
      resolveNodes();
      navBottom = navNode?.offsetHeight || 72;
    };

    const update = () => {
      raf = 0;
      resolveNodes();

      setScrolled((value) => {
        const next = window.scrollY > 24;
        return next === value ? value : next;
      });

      // Read every rect before writing any custom property so the browser
      // never performs a forced synchronous layout mid-tick.
      const pourRect = pourNode?.getBoundingClientRect();
      const insideRect = insideNode?.getBoundingClientRect();
      const shopRect = shopNode?.getBoundingClientRect();
      const rangeRect = rangeNode?.getBoundingClientRect();
      const tableRect = tableNode?.getBoundingClientRect();

      if (insideNode && insideRect) {
        const total = Math.max(1, insideRect.height - vh);
        const progress = clamp(-insideRect.top / total);
        const step = Math.min(3, Math.max(0, Math.floor(progress * 4)));
        // Crisp entry & exit envelope keeps fixed Morning Harvest layers strictly inside
        // their section bounds so no translucent wash lingers over Pour or Shop.
        const enterVis = smoothstep(vh * 0.04, 0, insideRect.top);
        const exitVis = smoothstep(vh * 0.96, vh, insideRect.bottom);
        const vis = clamp(enterVis * exitVis);
        const on = vis > 0.06;
        const storm = progress > 0.87;
        const nextP = progress.toFixed(4);
        if (nextP !== lastInsideP) {
          lastInsideP = nextP;
          insideNode.style.setProperty('--inside-p', nextP);
        }
        const nextVis = vis.toFixed(3);
        if (nextVis !== lastInsideVis) {
          lastInsideVis = nextVis;
          insideNode.style.setProperty('--inside-vis', nextVis);
        }

        const previous = insideRef.current;
        if (previous.step !== step || previous.on !== on || previous.storm !== storm) {
          insideRef.current = { step, on, storm };
          setInsideState({ step, on, storm });
        }
      }

      if (shopNode && shopRect) {
        const parked = shopRect.top < vh * 0.5 && shopRect.bottom > vh * 0.4;
        setShopParked((value) => (value === parked ? value : parked));
        const shopEnter = 1 - smoothstep(0, vh * 0.8, shopRect.top);
        const nextEnter = shopEnter.toFixed(4);
        if (nextEnter !== lastShopEnter) {
          lastShopEnter = nextEnter;
          shopNode.style.setProperty('--shop-enter', nextEnter);
        }
      }

      const overPour =
        pourRect !== undefined && pourRect.top <= navBottom && pourRect.bottom > navBottom;
      const overInside =
        insideRect !== undefined &&
        insideRect.top <= navBottom &&
        insideRect.bottom > navBottom;
      const overRange =
        rangeRect !== undefined && rangeRect.top <= navBottom && rangeRect.bottom > navBottom;
      const overTable =
        tableRect !== undefined && tableRect.top <= navBottom && tableRect.bottom > navBottom;
      const dark = overPour || overInside || overRange || overTable;
      setOverDark((value) => (value === dark ? value : dark));
    };

    const schedule = () => {
      if (raf === 0) raf = window.requestAnimationFrame(update);
    };

    const onResize = () => {
      measureChrome();
      setCompactViewport(window.innerWidth < 768);
      schedule();
    };

    measureChrome();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (raf !== 0) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const jumpToStep = useCallback((step: number) => {
    const insideNode = document.getElementById('inside');
    if (!insideNode) return;
    const vh = window.innerHeight;
    const top = insideNode.getBoundingClientRect().top + window.scrollY;
    const total = Math.max(1, insideNode.offsetHeight - vh);
    const target = top + clamp(step / 4, 0, 0.999) * total + 2;
    window.scrollTo({ top: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  return (
    <>
      <SiteNav
        scrolled={scrolled}
        dark={overDark}
        armed={navArmed || !introVisible}
        hasAmbientAudio={hasAmbientAudio}
      />

      <main ref={mainRef}>
        <FlavorsHero
          started={navArmed || !introVisible}
          sequence={sequence}
          active={active}
          onSelect={setActive}
          hasAmbientAudio={hasAmbientAudio}
        />
        <MilkPourTransition />
        <InsideSection
          step={inside.step}
          on={inside.on}
          storm={inside.storm}
          variant={variant}
          onJump={jumpToStep}
        />
        <ShopSection parked={shopParked} />
        <LineupShowcase />
        <PackBuilder />
        <B2BSection />
        <UgcShowcase />
        <FaqSection />
      </main>

      <SiteFooter />

      <BottleStage getImage={sequence.getImage} totalFrames={sequence.total} />

      <AiConcierge dark={overDark} />

      {introVisible ? (
        <IntroOverlay onFinish={finishIntro} onGone={dismissIntro} />
      ) : null}
    </>
  );
}

export default Experience;
