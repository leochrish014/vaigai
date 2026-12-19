'use client';

/**
 * Section 1 — the flavour carousel.
 *
 * The bottles themselves are painted by the one fixed canvas
 * (`components/stage/BottleStage`, z-index 2). Everything the visitor touches
 * sits above it (z-index 60): the title, the next button, the autoplay toggle.
 * The counter, the rings and the drifting ingredients sit below it (z-index 1),
 * so the bottles pass over them like scenery.
 *
 * The section never gets a transform, filter or `will-change`, so the fixed
 * canvas stays fixed to the viewport instead of being trapped in a stacking
 * context.
 */

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { SplashBurst } from './SplashBurst';
import { AmbientAudioToggle } from '@/components/landing/AmbientAudioToggle';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import {
  B2C_CASE_SIZE,
  DELIVERY_SLOTS,
  SALES_CHANNELS,
  VAIGAI_VARIANTS,
  casePrice,
  formatINR,
  priceFor,
} from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';
import { themedColours } from '@/lib/colour';
import type { FrameSequence } from '@/hooks/useFrameSequence';
import { AUTOPLAY_MS, SWEEP_MS, clamp, prefersReducedMotion, sweepEase } from '@/lib/motion';
import { counterLabel, hitTest, layoutArc } from '@/lib/heroArc';
import { writeStage } from '@/lib/stageBus';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const TOTAL = VAIGAI_VARIANTS.length;

/**
 * Ingredient flecks drifting in the flavour's aura. The shapes and colours are
 * per-motif in CSS — almond slivers and saffron threads for badam, petals for
 * rose, soft curd/ghee motes — so each flavour's air has its own texture.
 * Fixed positions keep server and client markup identical.
 */
const AURA_MOTES = [
  { x: '14%', y: '30%', s: 0.9, d: '-1.4s' },
  { x: '24%', y: '66%', s: 0.6, d: '-4.1s' },
  { x: '33%', y: '22%', s: 0.7, d: '-7.3s' },
  { x: '41%', y: '78%', s: 0.8, d: '-2.6s' },
  { x: '52%', y: '34%', s: 0.55, d: '-5.8s' },
  { x: '61%', y: '70%', s: 0.95, d: '-8.2s' },
  { x: '69%', y: '26%', s: 0.7, d: '-3.3s' },
  { x: '78%', y: '58%', s: 0.85, d: '-6.5s' },
  { x: '86%', y: '38%', s: 0.6, d: '-9.1s' },
  { x: '47%', y: '58%', s: 0.5, d: '-0.7s' },
] as const;

export type FlavorsHeroProps = {
  /** True once the intro has handed over; starts the 1700ms arc sweep. */
  started: boolean;
  sequence: FrameSequence;
  active: number;
  onSelect: (index: number) => void;
  /** Whether `/public/audio/vaigai-ambient.mp3` exists on disk. */
  hasAmbientAudio?: boolean;
};

export function FlavorsHero({
  started,
  sequence,
  active,
  onSelect,
  hasAmbientAudio = false,
}: FlavorsHeroProps) {
  const { channel, setChannel, copy, lang, theme } = useExperience();
  const sectionRef = useRef<HTMLElement | null>(null);

  const activeRef = useRef(active);
  const frameRef = useRef(0);

  const [autoplay, setAutoplay] = useState(true);
  /** Assume the hero is visible for the first paint; the observer corrects it. */
  const [inView, setInView] = useState(true);

  const [revealKey, setRevealKey] = useState(0);
  /** Autoplay gets a quiet burst; a deliberate pick gets the full splash. */
  const [burstSoft, setBurstSoft] = useState(false);

  const variant = VAIGAI_VARIANTS[active] ?? VAIGAI_VARIANTS[0]!;
  const titleCopy = variantCopy(variant, lang);
  const nextVariant = VAIGAI_VARIANTS[(active + 1) % TOTAL] ?? variant;
  const palette = themedColours(variant.colours, theme);

  const { frame, setFrame: setSequenceFrame, loaded } = sequence;

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    frameRef.current = frame;
    // The canvas reads these instead of re-rendering with the page.
    writeStage({ heroFrame: frame, heroActive: active });
  }, [frame, active]);

  /* ------------------------------------------------------------ selection */

  const goTo = useCallback(
    (index: number, reason: 'user' | 'auto' = 'user') => {
      const next = ((index % TOTAL) + TOTAL) % TOTAL;
      const previous = activeRef.current;
      if (next === previous) return;

      setRevealKey((key) => key + 1);
      setBurstSoft(reason === 'auto');
      onSelect(next);
      if (reason === 'user') setAutoplay(false);
    },
    [onSelect],
  );

  /* --------------------------------------------------------------- sweep */

  useEffect(() => {
    if (!started) return;
    if (prefersReducedMotion()) {
      writeStage({ heroSweep: 1 });
      return;
    }
    // The sweep is canvas-only, so it is written straight to the stage bus on
    // each frame instead of re-rendering the hero 60 times during the intro.
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = clamp((now - start) / SWEEP_MS);
      writeStage({ heroSweep: sweepEase(progress) });
      if (progress < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [started]);

  /* ---------------------------------------- organic masked reveal & depth */

  useGSAP(
    () => {
      if (!started) return;
      const section = sectionRef.current;
      const shell = document.querySelector<HTMLElement>('.hero-stage-shell');
      const stage = document.getElementById('stage');
      if (!section || !shell || !stage) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. Clean Apple-minimal GPU-only depth settle (transform/opacity only —
        // zero clipPath flash or white-wash blanking on first paint).
        if (window.scrollY < window.innerHeight * 0.6) {
          gsap.fromTo(
            shell,
            {
              y: 22,
              scale: 0.96,
              opacity: 0.9,
              force3D: true,
            },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.85,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          );
        }

        // 2. Scroll-linked GPU depth settle strictly within `#flavors`; resets cleanly on leave
        // so `#inside` inherits an unobstructed canvas.
        gsap.fromTo(
          stage,
          { y: 0, scale: 1, force3D: true },
          {
            y: -14,
            scale: 0.97,
            ease: 'none',
            force3D: true,
            immediateRender: false,
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.45,
              onLeave: () => gsap.set(stage, { clearProps: 'transform' }),
              onLeaveBack: () => gsap.set(stage, { clearProps: 'transform' }),
            },
          },
        );
      });
    },
    { dependencies: [started], revertOnUpdate: true },
  );

  /* ------------------------------------------------------------- autoplay */

  useEffect(() => {
    if (!autoplay || !started || !inView) return;
    const timer = window.setInterval(() => goTo(activeRef.current + 1, 'auto'), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplay, started, inView, goTo]);

  /* ------------------------------------------------------------- viewport */

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting && entry.intersectionRatio > 0.35);
      },
      { threshold: [0, 0.35, 0.7] },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  /* ---------------------------------------------------------------- keys */

  useEffect(() => {
    if (!started || !inView) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(activeRef.current + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(activeRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, inView, started]);

  /* -------------------------------------------------------------- pointer */

  const dragRef = useRef({
    on: false,
    id: -1,
    x: 0,
    y: 0,
    frame: 0,
    step: 0,
    moved: 0,
  });

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, [role="button"]')) return;

      const node = event.currentTarget;
      node.setPointerCapture(event.pointerId);
      dragRef.current = {
        on: true,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        frame: frameRef.current,
        step: 0,
        moved: 0,
      };
      setAutoplay(false);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag.on || event.pointerId !== drag.id) return;

      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));

      // 1px of travel turns the turntable by 0.9 of a frame.
      setSequenceFrame(drag.frame - dx * 0.9);

      // …and every 130px of travel walks the arc to the next bottle.
      const step = Math.round(-dx / 130);
      if (step !== drag.step) {
        goTo(activeRef.current + (step - drag.step));
        drag.step = step;
      }
    },
    [goTo, setSequenceFrame],
  );

  const endDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag.on || event.pointerId !== drag.id) return;
      drag.on = false;

      if (drag.moved < 8) {
        // A tap: which bottle is under the finger?
        const layout = layoutArc({
          width: window.innerWidth,
          height: window.innerHeight,
          active: activeRef.current,
          frame: frameRef.current,
          totalFrames: variant.frameSequence.totalFrames,
          sweep: 1,
        });
        const hit = hitTest(layout, event.clientX, event.clientY);
        if (hit) goTo(hit.slot.variantIndex);
      }
    },
    [goTo, variant.frameSequence.totalFrames],
  );

  /* ----------------------------------------------------------------- paint */

  const style = {
    '--flav': palette.accent,
    '--flav-ground': palette.ground,
    '--flav-surface': palette.surface,
    '--flav-ink': palette.ink,
    '--flav-muted': palette.muted,
    '--flav-accent': palette.accent,
    '--flav-on-accent': palette.onAccent,
    '--flav-seal': palette.seal,
    '--flav-on-seal': palette.onSeal,
    '--flav-ingredient': palette.ingredient,
  } as CSSProperties;

  const words = titleCopy.name.split(' ');
  /* Tamil cannot be split into code points: "பால்" is a consonant, a vowel
     sign and a virama that must shape as one unit. In Tamil the word is the
     unit that animates; in English the letters still do. */
  const perLetter = lang !== 'ta';
  let letter = 0;

  return (
    <section
      id="flavors"
      ref={sectionRef}
      className="flavors"
      style={style}
      data-variant={variant.id}
      data-channel={channel}
      data-away={started && !inView ? 'true' : undefined}
      aria-roledescription="carousel"
      aria-label={copy.hero.label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* Below the canvas: feathered radial aura, rings, ingredients, counter (z-index 1). */}
      <span className="flav-aura" data-motif={variant.motif} data-variant={variant.id} aria-hidden="true">
        {AURA_MOTES.map((mote, index) => (
          <i
            key={`${variant.motif}-${index}`}
            style={
              {
                '--ax': mote.x,
                '--ay': mote.y,
                '--as': mote.s,
                '--ad': mote.d,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <div className="rings" aria-hidden="true" />
      <div className="hero-motif-burst" data-motif={variant.motif} aria-hidden="true" />
      <div className="ingredients" key={`${variant.id}-notes`} aria-hidden="true">
        {titleCopy.notes.map((note) => (
          <span key={note}>{note}</span>
        ))}
      </div>
      <div className="hero-counter" aria-hidden="true">
        <span className="count" key={`${variant.id}-${revealKey}`}>
          {counterLabel(active)}
        </span>
      </div>

      {/* Subtle Bright/Dark feathered top & bottom scrim above canvas (z 20),
          strictly below `.hero-ui` (z 40), so typography never masks out while
          keeping the centre bottle crystal clear. */}
      <span className="hero-copy-scrim" aria-hidden="true" />

      {/* Above the canvas (z-index 40). */}
      <div className="hero-ui">
        <div className="hero-head">
          <p className="hero-eyebrow">
            <span className="hero-badge" key={`${variant.id}-badge`}>
              {variant.badge}
            </span>
            <span>{channel === 'b2c' ? copy.hero.cafeRate : copy.hero.homeDaily}</span>
            <span className="hero-eyebrow__meta">
              <span aria-hidden="true">·</span>
              <span>{copy.hero.madurai}</span>
              <span aria-hidden="true">·</span>
              <span>{copy.hero.since}</span>
            </span>
          </p>
          <h1 className="hero-title is-in" aria-label={titleCopy.name}>
            {words.map((word, wordIndex) => (
              <Fragment key={`${variant.id}-w${wordIndex}`}>
                {wordIndex > 0 ? ' ' : null}
                <span className="word">
                  {perLetter ? (
                    [...word].map((character, characterIndex) => {
                      const index = letter;
                      letter += 1;
                      return (
                        <span
                          className="ltr"
                          key={`${variant.id}-${wordIndex}-${characterIndex}`}
                          style={{ '--i': index } as CSSProperties}
                          aria-hidden="true"
                        >
                          {character}
                        </span>
                      );
                    })
                  ) : (
                    <span
                      className="ltr"
                      style={{ '--i': wordIndex } as CSSProperties}
                      aria-hidden="true"
                    >
                      {word}
                    </span>
                  )}
                </span>
              </Fragment>
            ))}
          </h1>
        </div>

        <div className="hero-foot">
          <div className="hero-meta" key={`${variant.id}-meta`}>
            <p className="hero-tagline">{titleCopy.tagline}</p>
            <p className="hero-price">
              {formatINR(priceFor(variant, channel))}{' '}
              <span>
                {variant.unit}
                {channel === 'b2c'
                  ? ` · ${formatINR(casePrice(variant))} / ${B2C_CASE_SIZE} ${copy.hero.crateNote}`
                  : ''}
              </span>
            </p>
          </div>

          <div className="hero-controls">
            <div className="hero-utility" aria-label={copy.nav.salesChannel}>
              <span className="hero-utility__slot">
                <span className="nav-slot__dot" aria-hidden="true" />
                <strong>{DELIVERY_SLOTS[0].short}</strong>
              </span>
              <div className="hero-utility__channel" role="group" aria-label={copy.nav.salesChannel}>
                {SALES_CHANNELS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-on={channel === item.id ? 'true' : undefined}
                    aria-pressed={channel === item.id}
                    onClick={() => setChannel(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <AmbientAudioToggle hasAudioFile={hasAmbientAudio} />
            </div>
            <button
              type="button"
              className="hero-auto"
              aria-pressed={autoplay}
              onClick={() => setAutoplay((on) => !on)}
            >
              {copy.hero.autoplay}
            </button>
            <button
              type="button"
              className="hero-next"
              aria-label={`${copy.hero.nextFlavour}: ${variantCopy(nextVariant, lang).name}`}
              onClick={() => goTo(active + 1)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>

      {/* Play the milk splash only on deliberate flavour picks — never flash on passive autoplay. */}
      {!burstSoft && revealKey > 0 ? (
        <SplashBurst
          trigger={revealKey}
          playing={started}
          className="hero-splash"
          motif={variant.motif}
        />
      ) : null}

      <p className="sr-only" aria-live="polite">
        {`${counterLabel(active)} of ${counterLabel(TOTAL - 1)}: ${titleCopy.name}, ${
          variant.unit
        }, ${formatINR(priceFor(variant, channel))}. ${loaded} ${copy.hero.framesReady}.`}
      </p>
    </section>
  );
}

export default FlavorsHero;
