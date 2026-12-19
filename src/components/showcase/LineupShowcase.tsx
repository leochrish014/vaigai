'use client';

/**
 * Section 3½ — Full-Size 5-Product Slow-Mo Range Film ("ONE MORNING. THE WHOLE RANGE.").
 *
 * Widescreen cinematic slow-motion plate (`rate={0.65}`, `preload="metadata"`,
 * viewport-aware play/pause via `CineFilm`) paired with a crisp 5-product
 * showcase dock cycling smoothly across all 5 core Vaigai products:
 * A2 Milk, Badam Milk, Rose Milk, Pot-Set Curd, and Bilona Cow Ghee.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { CineFilm } from '@/components/showcase/CineFilm';
import {
  B2C_CASE_SIZE,
  VAIGAI_VARIANTS,
  casePrice,
  formatINR,
  priceFor,
  unitsFor,
} from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const FILM = {
  src: '/videos/vaigai-lineup-5s.mp4',
  poster: '/assets/images/lineup-poster.webp',
} as const;

export function LineupShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { copy, lang, channel, cart, addToCart, flyToCart } = useExperience();
  const [playing, setPlaying] = useState(false);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const manualUntilRef = useRef(0);

  const handleProgress = useCallback((progress: number) => {
    if (Date.now() < manualUntilRef.current) return;
    const next = Math.min(
      VAIGAI_VARIANTS.length - 1,
      Math.max(0, Math.floor(progress * VAIGAI_VARIANTS.length)),
    );
    setSpotlightIndex((prev) => (prev === next ? prev : next));
  }, []);

  const pickProduct = (index: number) => {
    manualUntilRef.current = Date.now() + 6_000;
    setSpotlightIndex(index);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.lineup-dock__item');
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { y: 14, scale: 0.992, force3D: true },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            stagger: 0.04,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  useEffect(() => {
    const section = sectionRef.current;
    return () => {
      section?.querySelectorAll<HTMLVideoElement>('.lineup-video').forEach((video) => video.pause());
    };
  }, []);

  const step = unitsFor(channel);

  return (
    <section
      id="lineup"
      ref={sectionRef}
      className="lineup"
      data-in="true"
      aria-labelledby="lineup-title"
    >
      <header className="lineup-head">
        <div className="lineup-head__title">
          <p className="lineup-eyebrow">
            <span aria-hidden="true" className="lineup-eyebrow__play" />
            {copy.lineup.eyebrow}
            <i aria-hidden="true">·</i>
            <span className="lineup-eyebrow__meta">
              {lang === 'ta' ? '5 தயாரிப்புகள் · மெதுவான காட்சி' : '5 core products · slow-mo'}
            </span>
          </p>
          <h2 id="lineup-title" className="lineup-title">
            {copy.lineup.titleA}
            <em>{copy.lineup.titleB}</em>
          </h2>
        </div>
        <div className="lineup-head__note">
          <p className="lineup-lead">{copy.lineup.lead}</p>
        </div>
      </header>

      <div className="lineup-stage lineup-stage--full">
        <div className="lineup-frame lineup-frame--full" data-on={playing ? 'true' : undefined}>
          <CineFilm
            src={FILM.src}
            poster={FILM.poster}
            rate={0.75}
            maxLoops={2}
            className="lineup-video"
            onPlayingChange={setPlaying}
            onTimeProgress={handleProgress}
          />
          <span className="lineup-shade" aria-hidden="true" />
        </div>

        {/* 5-product slow-motion showcase dock */}
        <ul className="lineup-dock" aria-label={copy.lineup.chips}>
          {VAIGAI_VARIANTS.map((variant, index) => {
            const product = variantCopy(variant, lang);
            const active = index === spotlightIndex;
            const qty = cart[variant.id] ?? 0;
            const shownPrice =
              channel === 'b2c' ? casePrice(variant) : priceFor(variant, channel);
            return (
              <li
                key={variant.id}
                className="lineup-dock__item"
                data-active={active ? 'true' : undefined}
              >
                <button
                  type="button"
                  className="lineup-dock__pick"
                  aria-pressed={active}
                  onClick={() => pickProduct(index)}
                >
                  <span className="lineup-dock__thumb">
                    <img
                      src={variant.cutoutImage}
                      alt=""
                      width={variant.cutoutWidth}
                      height={variant.cutoutHeight}
                      loading="lazy"
                      decoding="async"
                      style={{ filter: variant.cardFilter }}
                    />
                  </span>
                  <span className="lineup-dock__info">
                    <span className="lineup-dock__num">0{index + 1}</span>
                    <strong>{product.shortName}</strong>
                    <em>
                      {formatINR(shownPrice)} ·{' '}
                      {channel === 'b2c' ? `${B2C_CASE_SIZE}×` : variant.unit}
                    </em>
                  </span>
                </button>
                <button
                  type="button"
                  className="lineup-dock__add"
                  aria-label={
                    channel === 'b2c'
                      ? copy.shop.addCrateToBasket(B2C_CASE_SIZE, product.name)
                      : copy.shop.addToBasket(product.name)
                  }
                  onClick={(event) => {
                    const thumb = event.currentTarget
                      .closest('.lineup-dock__item')
                      ?.querySelector('.lineup-dock__thumb');
                    const rect = thumb?.getBoundingClientRect();
                    if (rect) flyToCart(rect, variant);
                    addToCart(variant.id, step);
                  }}
                >
                  {qty > 0 ? (channel === 'b2c' ? `${Math.round(qty / B2C_CASE_SIZE)}✓` : `${qty}✓`) : '+'}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default LineupShowcase;
