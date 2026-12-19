'use client';

/**
 * Section 2 — "Farm Story / Morning Harvest", pinned for 500vh.
 *
 * Step 0 showcases the crystal-clear sunrise farm harvest video (`vaigai-farm.mp4`),
 * Steps 1 & 2 weave in the Madurai dairy & glass-crate photography from `vaigai-milk`,
 * and Step 3 highlights the active variant. Giant blocking headings are replaced with
 * sleek, smaller-font scroll-linked kinetic marquee typography so the video breathes.
 */

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { VaigaiVariant } from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy, type Copy, type Lang } from '@/lib/i18n';
import { themedColours } from '@/lib/colour';
import { prefersReducedMotion } from '@/lib/motion';

export type InsideSectionProps = {
  /** 0 … 3. */
  step: number;
  /** The pinned layer is on screen. */
  on: boolean;
  /** End-of-section transition state. */
  storm: boolean;
  variant: VaigaiVariant;
  onJump: (step: number) => void;
};

type StepCopy = {
  mark: string;
  title: string;
  body: string;
  meta: string;
  icon: 'harvest' | 'lab' | 'bottle' | 'flavour';
  photo?: string;
};

function stepsFor(variant: VaigaiVariant, copy: Copy, lang: Lang): StepCopy[] {
  const product = variantCopy(variant, lang);
  return [
    {
      mark: '01',
      title: copy.inside.step1.title,
      body: copy.inside.step1.body,
      meta: copy.inside.step1.meta,
      icon: 'harvest',
    },
    {
      mark: '02',
      title: copy.inside.step2.title,
      body: copy.inside.step2.body,
      meta: copy.inside.step2.meta(variant.specs.fat, variant.specs.snf),
      icon: 'lab',
      photo: '/assets/images/dairy.webp',
    },
    {
      mark: '03',
      title: copy.inside.step3.title,
      body: copy.inside.step3.body,
      meta: copy.inside.step3.meta,
      icon: 'bottle',
      photo: '/assets/images/crate.webp',
    },
    {
      mark: '04',
      title: product.name,
      body: product.description,
      meta: `${variant.unit} · ${product.notes.join(' · ')}`,
      icon: 'flavour',
    },
  ];
}

export function InsideSection({ step, on, storm, variant, onJump }: InsideSectionProps) {
  const { copy: ui, lang, theme } = useExperience();
  const steps = stepsFor(variant, ui, lang);
  const stage = steps[Math.min(steps.length - 1, Math.max(0, step))] ?? steps[0]!;
  const product = variantCopy(variant, lang);
  const palette = themedColours(variant.colours, theme);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [inView, setInView] = useState(false);

  // Arm metadata lazily near the viewport and track live visibility so the
  // farm video pauses immediately whenever `#inside` leaves the screen.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setArmed(true);
            setInView(true);
          } else {
            setInView(false);
          }
        }
      },
      { rootMargin: '120px 0px', threshold: 0 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let retryTimer = 0;
    let shouldPlay = false;

    const clearRetry = () => {
      if (!retryTimer) return;
      window.clearTimeout(retryTimer);
      retryTimer = 0;
    };

    const attemptPlay = () => {
      if (!shouldPlay || !video.getAttribute('src') || document.hidden) return;
      video.muted = true;
      video.loop = true;
      // Native 1x keeps the 24 fps farm footage smooth; fractional rates judder.
      if (video.playbackRate !== 1) video.playbackRate = 1;
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => {
          if (!shouldPlay || retryTimer) return;
          retryTimer = window.setTimeout(() => {
            retryTimer = 0;
            if (shouldPlay && video.paused) attemptPlay();
          }, 320);
        });
      }
    };

    const sync = () => {
      // Keep Morning Harvest (01) farm footage steady while `#inside` is in view
      // so step transitions never blink or hitch; still pauses off-viewport/hidden.
      shouldPlay = armed && inView && !document.hidden && !prefersReducedMotion();
      if (shouldPlay) {
        if (!video.getAttribute('src')) return;
        video.preload = 'metadata';
        video.loop = true;
        if (video.paused) attemptPlay();
      } else {
        clearRetry();
        if (!video.paused) video.pause();
      }
    };

    const onEnded = () => {
      if (!shouldPlay || !video.getAttribute('src') || document.hidden) return;
      try {
        video.currentTime = 0;
      } catch {
        /* Ignore seek before metadata ready. */
      }
      attemptPlay();
    };

    sync();
    document.addEventListener('visibilitychange', sync);
    video.addEventListener('loadeddata', sync);
    video.addEventListener('canplay', sync);
    video.addEventListener('ended', onEnded);
    return () => {
      shouldPlay = false;
      clearRetry();
      document.removeEventListener('visibilitychange', sync);
      video.removeEventListener('loadeddata', sync);
      video.removeEventListener('canplay', sync);
      video.removeEventListener('ended', onEnded);
      if (!video.paused) video.pause();
    };
  }, [armed, inView]);

  const style = {
    '--inside-accent': palette.accent,
    '--inside-on-accent': palette.onAccent,
    '--inside-seal': palette.seal,
    '--inside-on-seal': palette.onSeal,
    '--inside-ink': palette.ink,
    '--inside-ground': palette.ground,
  } as CSSProperties;

  return (
    <section
      id="inside"
      ref={sectionRef}
      className="inside"
      style={style}
      data-on={on ? 'true' : undefined}
      data-step={step}
      data-storm={storm ? 'true' : undefined}
      aria-labelledby="inside-title"
    >
      {/* Continuous sticky viewport stage: eliminates empty `#0f2b1d` teal gaps on
          entry (00:34), step transitions, Step 04, and exit (00:37–00:38) while
          leaving `#stage` (z-index 2) unobstructed between backdrop (1) and UI (3). */}
      <div className="inside-sticky-stage">
        <div className="inside-media" data-on="true" aria-hidden="true">
          <img
            src="/assets/images/farm.webp"
            alt=""
            className="inside-poster-base"
            decoding="async"
          />
          <video
            ref={videoRef}
            className="inside-video"
            src={armed ? '/videos/vaigai-farm.mp4' : undefined}
            poster="/assets/images/farm.webp"
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            data-on="true"
            onError={() => {}}
          />
          <span className="inside-scrim" />
        </div>

        {/* Dedicated eager photo layers for Step 02 (Lab) & Step 03 (Glass Bottled Daily).
            Step 01 and Step 04 share the steady Morning Harvest (01) full-bleed farm
            backdrop so no duplicate product jar/bottle photo sits behind `#stage`. */}
        <div
          className="inside-photo-backdrop"
          data-step-photo="lab"
          data-on={step === 1 ? 'true' : undefined}
          aria-hidden="true"
        >
          <img src="/assets/images/dairy.webp" alt="" decoding="async" />
        </div>
        <div
          className="inside-photo-backdrop"
          data-step-photo="bottle"
          data-on={step === 2 ? 'true' : undefined}
          aria-hidden="true"
        >
          <img src="/assets/images/crate.webp" alt="" decoding="async" />
        </div>

        <span className="inside-ghost" data-on="true" aria-hidden="true">
          {stage.mark}
        </span>

        <div className="inside-layer" data-on="true" data-step={step}>
        {/* Sleek scroll-linked kinetic ribbon at the top edge so the sunrise video stays unobstructed */}
        <div className="inside-marquee" aria-hidden="true">
          <div className="inside-marquee__track">
            {[...ui.inside.marquee, ...ui.inside.marquee].map((token, idx) => (
              <span key={`${token}-${idx}`}>
                {token}
                <i aria-hidden="true">·</i>
              </span>
            ))}
          </div>
        </div>

        {/* Stable container (no key remount) prevents fade-reset flash on step change */}
        <div className="inside-copy">
          <p className="inside-eyebrow">
            <span aria-hidden="true">{ui.inside.eyebrow}</span>
            <span className="inside-readout">
              {stage.mark} / 04 · {product.shortName}
            </span>
          </p>
          <h2 className="inside-title" id="inside-title">
            {stage.title}
          </h2>
          <p className="inside-body">{stage.body}</p>
          <p className="inside-meta">{stage.meta}</p>
        </div>

        <ol className="inside-nav" aria-label={ui.inside.steps}>
          {steps.map((item, index) => (
            <li key={item.mark}>
              <button
                type="button"
                className="inside-icon"
                data-current={index === step ? 'true' : undefined}
                aria-current={index === step ? 'step' : undefined}
                aria-label={`${ui.inside.step} ${item.mark}: ${item.title}`}
                onClick={() => onJump(index)}
              >
                <StepIcon icon={item.icon} />
                <span>{item.mark}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="inside-accents" aria-hidden="true">
          <div className="label-flip" data-on={step === 1 ? 'true' : undefined}>
            <div className="label-flip__inner">
              <div className="label-flip__face label-flip__front">
                <p className="label-flip__kicker">{ui.inside.labTested}</p>
                <p className="label-flip__big">A2</p>
                <p className="label-flip__note">{ui.inside.labNote}</p>
              </div>
              <div className="label-flip__face label-flip__back">
                <p className="label-flip__kicker">{ui.inside.per100}</p>
                <dl>
                  <div>
                    <dt>{ui.inside.fat}</dt>
                    <dd>3.5 g</dd>
                  </div>
                  <div>
                    <dt>{ui.inside.snf}</dt>
                    <dd>8.5 g</dd>
                  </div>
                  <div>
                    <dt>{ui.inside.protein}</dt>
                    <dd>3.2 g</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <div className="inside-coldchain" data-on={step === 2 ? 'true' : undefined}>
            <p className="label-flip__kicker">{ui.inside.coldChain}</p>
            <p className="inside-coldchain__temp">4°C</p>
            <p className="label-flip__note">{ui.inside.coldNote}</p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

function StepIcon({ icon }: { icon: 'harvest' | 'lab' | 'bottle' | 'flavour' }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (icon === 'harvest') {
    return (
      <svg {...common}>
        <path d="M12 21V9" />
        <path d="M12 12c-3.2 0-5.5-1.6-6-4.5 3.2-.4 5.4 1.2 6 4.5Z" />
        <path d="M12 9c3.2 0 5.5-1.6 6-4.5C14.8 4.1 12.6 5.7 12 9Z" />
        <path d="M5 21h14" />
      </svg>
    );
  }
  if (icon === 'lab') {
    return (
      <svg {...common}>
        <path d="M9 3h6" />
        <path d="M10 3v6L5.5 17.5A2 2 0 0 0 7.3 20h9.4a2 2 0 0 0 1.8-2.5L14 9V3" />
        <path d="M7.5 14h9" />
      </svg>
    );
  }
  if (icon === 'bottle') {
    return (
      <svg {...common}>
        <path d="M10 2h4v3.2l1.6 2.4A4 4 0 0 1 16.3 10v9.5a2 2 0 0 1-2 2H9.7a2 2 0 0 1-2-2V10a4 4 0 0 1 .7-2.4L10 5.2V2Z" />
        <path d="M8 13h8" />
        <path d="M8 17h8" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3c1.8 3.3 3.4 5.7 3.4 8.2A3.4 3.4 0 0 1 12 14.6a3.4 3.4 0 0 1-3.4-3.4C8.6 8.7 10.2 6.3 12 3Z" />
      <path d="M12 14.6V21" />
      <path d="M9.5 18.5 12 21l2.5-2.5" />
    </svg>
  );
}

export default InsideSection;
