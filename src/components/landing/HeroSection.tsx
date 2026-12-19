'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';

gsap.registerPlugin(useGSAP);

export function HeroSection() {
  const { copy } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);
  const t = copy.landing.hero;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out', force3D: true } });
        tl.fromTo(
          '[data-hero-item]',
          { y: 16, opacity: 0.9 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
        ).fromTo(
          '[data-hero-scroll]',
          { opacity: 0.75, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            clearProps: 'transform,opacity',
          },
          '-=0.3',
        );
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-[#0f2b1d] text-[#faf9f6]"
    >
      {/* Full-bleed looping muted harvest video + sunrise still poster */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster="/assets/images/dairy.webp"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center [backface-visibility:hidden] [transform:translate3d(0,0,0)]"
      >
        <source src="/media/vaigai-harvest.mp4" type="video/mp4" />
      </video>

      {/* Warm deep-emerald editorial scrim (zero blue) for high-contrast readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(15, 43, 29, 0.62) 0%, rgba(15, 43, 29, 0.28) 44%, rgba(15, 43, 29, 0.82) 100%)',
        }}
      />

      {/* Editorial hero copy block */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 pb-16 pt-32 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        <div className="max-w-2xl">
          <p
            data-hero-item
            className="mb-5 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] text-[#e6cf98] uppercase sm:text-[12px]"
          >
            {t.eyebrow}
          </p>

          <h1
            id="hero-heading"
            data-hero-item
            className="font-[family-name:var(--font-serif)] text-[clamp(2.75rem,6.4vw,5.25rem)] font-medium leading-[1.02] tracking-[-0.02em] text-[#faf9f6]"
          >
            <span className="block">{t.titleLine1}</span>
            <span className="block italic text-[#f1e1b6]">{t.titleLine2}</span>
          </h1>

          <p
            data-hero-item
            className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#faf9f6]/90 sm:text-[17px]"
          >
            {t.subtitle}
          </p>

          <div data-hero-item className="mt-9 flex flex-wrap items-center gap-5 sm:gap-7">
            <a
              href="#products"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#faf9f6] px-7 py-3.5 text-[13px] font-semibold tracking-[0.04em] text-[#0f2b1d] no-underline transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>{t.primaryCta}</span>
              <span aria-hidden="true">→</span>
            </a>

            <a
              href="#process"
              className="inline-flex items-center gap-2 border-b border-[#c89b3c]/75 pb-1 text-[13px] font-medium tracking-[0.02em] text-[#faf9f6]/90 no-underline transition-colors duration-200 hover:border-[#c89b3c] hover:text-[#faf9f6]"
            >
              <span>{t.secondaryCta}</span>
            </a>
          </div>
        </div>

        {/* Subtle bottom scroll indicator */}
        <div
          data-hero-scroll
          className="mt-14 flex items-center justify-between border-t border-white/15 pt-5 text-[11px] tracking-[0.2em] text-[#faf9f6]/78 uppercase sm:mt-16"
        >
          <span className="font-[family-name:var(--font-mono)]">5:30 AM · MADURAI</span>
          <a
            href="#process"
            className="inline-flex items-center gap-2.5 no-underline transition-opacity hover:opacity-100"
          >
            <span className="font-[family-name:var(--font-mono)]">{t.scrollHint}</span>
            <span aria-hidden="true" className="inline-block h-4 w-px bg-[#c89b3c]/80" />
          </a>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
