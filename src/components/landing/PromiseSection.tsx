'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const WHATSAPP_URL =
  'https://wa.me/919876543210?text=Hi%20Vaigai%20Milk%20Farm%2C%20I%20would%20like%20to%20start%20morning%20delivery';

export function PromiseSection() {
  const { copy, cartCount, addToCart, openCart } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoArmed, setVideoArmed] = useState(false);
  const t = copy.landing.promise;

  // Arm the below-the-fold lineup video lazily near the viewport so initial
  // page load / reload never competes with Hero & Intro range requests.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVideoArmed(true);
            videoRef.current?.play().catch(() => {});
          } else {
            videoRef.current?.pause();
          }
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-promise-copy]',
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
          '[data-promise-media]',
          { y: 18, opacity: 0.92, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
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
          '[data-promise-cta]',
          { y: 14, opacity: 0.92, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '[data-promise-cta]',
              start: 'top 94%',
              once: true,
            },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  const handleStartOrder = () => {
    if (cartCount === 0) {
      addToCart('a2-milk', 1);
    }
    openCart();
  };

  return (
    <section
      id="promise"
      ref={sectionRef}
      aria-labelledby="promise-heading"
      className="border-t border-[var(--line)] bg-[var(--surface)]/55 py-24 text-[var(--ink)] sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        {/* Split 2-column Quality Promise */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: bold editorial statement + 3 trust metrics */}
          <div data-promise-copy className="lg:col-span-6">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] text-[var(--gold)] uppercase">
              {t.eyebrow}
            </p>

            <h2
              id="promise-heading"
              className="mt-4 font-[family-name:var(--font-serif)] text-[clamp(2.1rem,4vw,3.35rem)] font-medium leading-[1.08] tracking-[-0.02em]"
            >
              {t.title}
            </h2>

            <p className="mt-6 max-w-xl text-[15px] leading-[1.75] text-[var(--muted)]">
              {t.body}
            </p>

            {/* 3 short trust metrics */}
            <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--line)] pt-8 sm:grid-cols-3 sm:gap-5">
              {t.metrics.map((metric) => (
                <div key={metric.value} className="flex flex-col gap-1.5">
                  <dt className="font-[family-name:var(--font-serif)] text-[1.25rem] font-medium leading-snug text-[var(--ink)]">
                    {metric.value}
                  </dt>
                  <dd className="m-0 text-[13px] leading-relaxed text-[var(--muted)]">
                    {metric.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right: clean framed minimal video loop */}
          <div data-promise-media className="lg:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[#0f2b1d]">
              <video
                ref={videoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster="/assets/images/dairy.webp"
                src={videoArmed ? '/media/vaigai-showcase.mp4' : undefined}
                aria-label={t.videoAria}
                className="h-full w-full object-cover [backface-visibility:hidden] [transform:translate3d(0,0,0)]"
              />
            </div>
          </div>
        </div>

        {/* Bottom clean CTA strip leading to order / enquiry flow */}
        <div
          data-promise-cta
          className="mt-20 rounded-2xl border border-[#c89b3c]/25 bg-[#0f2b1d] px-7 py-10 text-[#faf9f6] sm:px-10 sm:py-12 lg:mt-28 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-14 lg:py-14"
        >
          <div className="max-w-xl">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] text-[#e6cf98] uppercase">
              {t.ctaBandEyebrow}
            </p>
            <h3 className="mt-3 font-[family-name:var(--font-serif)] text-[clamp(1.75rem,3.2vw,2.6rem)] font-medium leading-[1.12] tracking-[-0.015em] text-[#faf9f6]">
              {t.ctaBandTitle}
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[#faf9f6]/80">
              {t.ctaBandSub}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 lg:mt-0 lg:shrink-0">
            <button
              type="button"
              onClick={handleStartOrder}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#faf9f6] px-7 py-3.5 text-[13px] font-semibold tracking-[0.04em] text-[#0f2b1d] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>{t.ctaPrimary}</span>
              <span aria-hidden="true">→</span>
            </button>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#c89b3c]/55 px-6 py-3.5 text-[13px] font-medium tracking-[0.02em] text-[#faf9f6] no-underline transition-colors duration-200 hover:border-[#c89b3c] hover:bg-white/10"
            >
              <span>{t.ctaSecondary}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PromiseSection;
