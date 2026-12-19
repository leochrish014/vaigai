'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function ProcessSection() {
  const { copy } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);
  const t = copy.landing.process;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-process-head]',
          { y: 16, opacity: 0.9, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 90%',
              once: true,
            },
          },
        );

        gsap.fromTo(
          '[data-process-step]',
          { y: 18, opacity: 0.9, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '[data-process-grid]',
              start: 'top 92%',
              once: true,
            },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
      className="bg-[var(--paper)] py-24 text-[var(--ink)] sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <header
          data-process-head
          className="flex flex-col gap-6 pb-14 lg:flex-row lg:items-end lg:justify-between lg:pb-20"
        >
          <div className="max-w-xl">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] text-[var(--gold)] uppercase">
              {t.eyebrow}
            </p>
            <h2
              id="process-heading"
              className="mt-4 font-[family-name:var(--font-serif)] text-[clamp(2.1rem,4.2vw,3.5rem)] font-medium leading-[1.08] tracking-[-0.02em]"
            >
              {t.title}
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-[var(--muted)] lg:text-right">
            {t.lead}
          </p>
        </header>

        {/* Horizontal 3-column minimal editorial grid with hairline dividers */}
        <ol
          data-process-grid
          className="grid list-none grid-cols-1 border-t border-[var(--line)] p-0 md:grid-cols-3"
        >
          {t.steps.map((step, index) => (
            <li
              key={step.number}
              data-process-step
              className={`flex flex-col justify-between py-10 md:py-12 ${
                index > 0
                  ? 'border-t border-[var(--line)] md:border-l md:border-t-0 md:pl-10 lg:pl-12'
                  : ''
              } ${index < t.steps.length - 1 ? 'md:pr-10 lg:pr-12' : ''}`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-[family-name:var(--font-mono)] text-[13px] font-medium tracking-[0.14em] text-[var(--accent)]">
                    {step.number}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.14em] text-[var(--muted)] uppercase">
                    {step.time}
                  </span>
                </div>

                <h3 className="mt-8 font-[family-name:var(--font-serif)] text-[clamp(1.5rem,2.2vw,1.9rem)] font-medium leading-snug tracking-[-0.01em] text-[var(--ink)]">
                  {step.title}
                </h3>

                <p className="mt-4 text-[14.5px] leading-[1.7] text-[var(--muted)]">
                  {step.body}
                </p>
              </div>

              <div
                aria-hidden="true"
                className="mt-10 h-px w-10 bg-[var(--line-strong)]"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default ProcessSection;
