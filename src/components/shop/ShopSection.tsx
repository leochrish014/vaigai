'use client';

/**
 * Section 3 — the farm shop ("Grab a Bottle").
 *
 * Senior-grade isolated Spotlight Card grid (React Bits / 21st.dev style):
 * - Every card is a strictly isolated stacking & clipping container
 *   (`overflow: hidden`, `isolation: isolate`, strict `z-index`), so no product
 *   cutout can ever bleed or collide across neighboring cards.
 * - Hover applies a smooth rAF-coalesced cursor spotlight, crisp border glow,
 *   and calm 3D micro-lift (`translate3d(0, -4px, 0)`) — zero wild tilt or
 *   horizontal product drift.
 * - Product `<img>` elements remain 100% opaque, sharp, and centered inside
 *   their card bounds, paired with a non-jumping `− 1 +` quantity stepper.
 */

import { useCallback, useEffect, useRef } from 'react';
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ALL_VARIANTS,
  B2C_CASE_SIZE,
  VAIGAI_VARIANTS,
  casePrice,
  formatINR,
  priceFor,
  type VaigaiVariant,
} from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';
import { themedColours } from '@/lib/colour';
import { prefersReducedMotion } from '@/lib/motion';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type ShopSectionProps = {
  /** Retained for section state compatibility. */
  parked: boolean;
};

type SpotlightTracker = {
  node: HTMLLIElement | null;
  rect: DOMRect | null;
  clientX: number;
  clientY: number;
  raf: number;
};

export function ShopSection({ parked: _parked }: ShopSectionProps) {
  const { active, setActive, addToCart, setQuantity, cart, flyToCart, channel, copy, lang, theme } =
    useExperience();
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackerRef = useRef<SpotlightTracker>({
    node: null,
    rect: null,
    clientX: 0,
    clientY: 0,
    raf: 0,
  });

  const step = channel === 'b2c' ? B2C_CASE_SIZE : 1;

  // Single GPU-only scroll settle with automatic useGSAP cleanup and zero opacity wash.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.shop-card');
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

  useEffect(
    () => () => {
      if (trackerRef.current.raf !== 0) {
        window.cancelAnimationFrame(trackerRef.current.raf);
      }
    },
    [],
  );

  const add = (variant: VaigaiVariant, card: HTMLElement | null) => {
    const well = card?.querySelector('.card-well');
    const rect = well?.getBoundingClientRect();
    if (rect) flyToCart(rect, variant);
    addToCart(variant.id, step);
  };

  const remove = (variant: VaigaiVariant) => {
    const units = cart[variant.id] ?? 0;
    setQuantity(variant.id, Math.max(0, units - step));
  };

  const paintSpotlight = useCallback(() => {
    const tracker = trackerRef.current;
    tracker.raf = 0;
    const { node, rect, clientX, clientY } = tracker;
    if (!node || !rect || rect.width <= 0 || rect.height <= 0) return;

    const x = Math.min(rect.width, Math.max(0, clientX - rect.left));
    const y = Math.min(rect.height, Math.max(0, clientY - rect.top));
    const nx = (x / rect.width - 0.5) * 2;
    const ny = (y / rect.height - 0.5) * 2;
    node.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
    node.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
    node.style.setProperty('--tilt-x', `${(-ny * 2.8).toFixed(2)}deg`);
    node.style.setProperty('--tilt-y', `${(nx * 2.8).toFixed(2)}deg`);
  }, []);

  const onCardEnter = useCallback((event: ReactPointerEvent<HTMLLIElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const node = event.currentTarget;
    node.dataset.hover = 'true';
    trackerRef.current.node = node;
    trackerRef.current.rect = node.getBoundingClientRect();
  }, []);

  const onCardMove = useCallback(
    (event: ReactPointerEvent<HTMLLIElement>) => {
      if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const tracker = trackerRef.current;
      const node = event.currentTarget;
      if (tracker.node !== node || !tracker.rect) {
        node.dataset.hover = 'true';
        tracker.node = node;
        tracker.rect = node.getBoundingClientRect();
      }
      tracker.clientX = event.clientX;
      tracker.clientY = event.clientY;
      if (tracker.raf === 0) {
        tracker.raf = window.requestAnimationFrame(paintSpotlight);
      }
    },
    [paintSpotlight],
  );

  const onCardLeave = useCallback((event: ReactPointerEvent<HTMLLIElement>) => {
    const tracker = trackerRef.current;
    const node = event.currentTarget;
    if (tracker.node === node) {
      if (tracker.raf !== 0) {
        window.cancelAnimationFrame(tracker.raf);
        tracker.raf = 0;
      }
      tracker.node = null;
      tracker.rect = null;
    }
    node.style.setProperty('--tilt-x', '0deg');
    node.style.setProperty('--tilt-y', '0deg');
    delete node.dataset.hover;
  }, []);

  return (
    <section
      id="shop"
      ref={sectionRef}
      className="shop"
      data-in="true"
      data-channel={channel}
      aria-labelledby="shop-title"
    >
      <header className="shop-head">
        <p className="shop-eyebrow">
          <span>03</span> {copy.shop.eyebrowTop}
        </p>
        <h2 id="shop-title" className="shop-title">
          <span className="shop-line" style={{ '--i': 0 } as CSSProperties}>
            {copy.shop.titleA}
          </span>
          <span className="shop-line" style={{ '--i': 1 } as CSSProperties}>
            {copy.shop.titleB}
          </span>
        </h2>
        <p className="shop-lead">
          {channel === 'b2c' ? copy.shop.leadB2c(B2C_CASE_SIZE) : copy.shop.leadD2c}
        </p>
      </header>

      <ul className="shop-grid">
        {ALL_VARIANTS.map((variant, index) => {
          const product = variantCopy(variant, lang);
          const palette = themedColours(variant.colours, theme);
          const heroIndex = VAIGAI_VARIANTS.findIndex((item) => item.id === variant.id);
          const isActive = heroIndex >= 0 && heroIndex === active;
          const units = cart[variant.id] ?? 0;
          const shownQty = channel === 'b2c' ? Math.round(units / B2C_CASE_SIZE) : units;
          return (
            <li
              className="shop-card"
              key={variant.id}
              data-variant={variant.id}
              data-active={isActive ? 'true' : undefined}
              onPointerEnter={onCardEnter}
              onPointerMove={onCardMove}
              onPointerLeave={onCardLeave}
              style={
                {
                  '--card-accent': palette.accent,
                  '--card-on-accent': palette.onAccent,
                  '--card-ingredient': palette.ingredient,
                  '--card-surface': palette.surface,
                  '--card-ground': palette.ground,
                  '--card-ink': palette.ink,
                  '--card-muted': palette.muted,
                  '--card-seal': palette.seal,
                  '--card-on-seal': palette.onSeal,
                } as CSSProperties
              }
            >
              <span className="card-spotlight" aria-hidden="true" />
              <span className="card-sheen" aria-hidden="true" />
              <span className="card-aura" aria-hidden="true" />

              <div className="card-top">
                <span className="card-badge">{variant.badge}</span>
                <span className="card-index">0{index + 1}</span>
              </div>

              <div className="card-well" data-stage-well={index}>
                <span className="card-plinth" aria-hidden="true" />
                <span className="card-bottle">
                  <img
                    src={variant.cutoutImage}
                    alt={copy.shop.imageAlt(product.name, variant.unit)}
                    width={variant.cutoutWidth}
                    height={variant.cutoutHeight}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    fetchPriority={index < 2 ? 'high' : 'auto'}
                    decoding="async"
                    style={{ filter: variant.cardFilter }}
                  />
                </span>
              </div>

              <div className="card-body">
                <h3 className="card-name">
                  {product.name}
                  <em lang={lang === 'ta' ? 'en' : 'ta'}>
                    {lang === 'ta' ? variant.name : variant.nameTa}
                  </em>
                </h3>
                <p className="card-note">{product.tagline}</p>
              </div>

              <div className="card-foot" data-filled={units > 0 ? 'true' : undefined}>
                <p className="card-price">
                  {formatINR(channel === 'b2c' ? casePrice(variant) : priceFor(variant, channel))}
                  <span>
                    {channel === 'b2c'
                      ? `${B2C_CASE_SIZE} × ${variant.unit}`
                      : variant.unit}
                  </span>
                </p>

                <div
                  className="card-buy"
                  data-filled={units > 0 ? 'true' : undefined}
                  data-variant={variant.id}
                >
                  {units > 0 ? (
                    <>
                      <button
                        type="button"
                        className="card-buy__step"
                        aria-label={
                          channel === 'b2c'
                            ? copy.shop.removeCrate(product.name)
                            : copy.shop.removeOne(product.name, variant.unit)
                        }
                        onClick={() => remove(variant)}
                      >
                        <span aria-hidden="true">−</span>
                      </button>
                      <span className="card-buy__qty" aria-live="polite" aria-atomic="true">
                        <strong key={shownQty}>{shownQty}</strong>
                        <em>{channel === 'b2c' ? copy.shop.inCrate : copy.shop.inBasket}</em>
                      </span>
                      <button
                        type="button"
                        className="card-buy__step"
                        aria-label={
                          channel === 'b2c'
                            ? copy.shop.addCrate(product.name)
                            : copy.shop.addOneMore(product.name)
                        }
                        onClick={(event) => add(variant, event.currentTarget.closest('.shop-card'))}
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="card-buy__add"
                      aria-label={
                        channel === 'b2c'
                          ? copy.shop.addCrateToBasket(B2C_CASE_SIZE, product.name)
                          : copy.shop.addToBasket(product.name)
                      }
                      onClick={(event) => add(variant, event.currentTarget.closest('.shop-card'))}
                    >
                      <span>{copy.shop.add}</span>
                      <i aria-hidden="true">+</i>
                    </button>
                  )}
                </div>
              </div>

              {heroIndex >= 0 ? (
                <button
                  type="button"
                  className="card-pick"
                  aria-pressed={isActive}
                  aria-label={copy.shop.showInHero(product.name)}
                  onClick={() => setActive(heroIndex)}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default ShopSection;
