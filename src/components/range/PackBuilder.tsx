'use client';

/**
 * Section 4 — build a pack.
 *
 * D2C: three bottles from any of the five, with the ₹30 set saving.
 * B2C: three cafe crates, six bottles in each, at the wholesale rate.
 * The pack is its own little selection, not a mirror of the basket: three slots
 * tinted by the flavour last touched, and five selector thumbnails that carry a
 * tick when they are in the pack (or the basket count when they are already
 * bought). The CTA puts every slot in the basket at once — three bottles lift
 * out and land on the nav chip — then opens the drawer.
 */

import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ALL_VARIANTS,
  B2C_CASE_SIZE,
  PACK_SAVING,
  PACK_SIZE,
  VAIGAI_VARIANTS,
  casePrice,
  formatINR,
  priceFor,
  unitsFor,
  type VaigaiVariant,
} from '@/data/vaigaiVariants';
import { useExperience, type Flight } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';
import { themedColours, withAlpha } from '@/lib/colour';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type Slot = VaigaiVariant | null;

export function PackBuilder() {
  const { cart, channel, addToCart, flyPack, openCart, copy, lang, theme } = useExperience();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [slots, setSlots] = useState<Slot[]>(() => [
    VAIGAI_VARIANTS[0] ?? null,
    VAIGAI_VARIANTS[1] ?? null,
    VAIGAI_VARIANTS[2] ?? null,
  ]);
  const [picked, setPicked] = useState(0);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cursor = useRef(0);

  const inPack = useMemo(() => new Set(slots.flatMap((slot) => (slot ? [slot.id] : []))), [slots]);
  const accentVariant = slots[0] ?? VAIGAI_VARIANTS[picked] ?? VAIGAI_VARIANTS[0]!;
  const accentPalette = themedColours(accentVariant.colours, theme);
  const accent = accentPalette.accent;

  const retail = channel === 'd2c';
  const unitQty = unitsFor(channel);
  const bottles = slots.filter((slot): slot is VaigaiVariant => slot !== null);
  const units = bottles.length * unitQty;
  const subtotal = bottles.reduce((sum, variant) => sum + priceFor(variant, channel) * unitQty, 0);
  const full = bottles.length === PACK_SIZE;
  const saving = retail && full ? PACK_SAVING : 0;
  const payable = Math.max(0, subtotal - saving);

  const toggle = (variant: VaigaiVariant, index: number) => {
    setPicked(index);
    const at = slots.findIndex((slot) => slot?.id === variant.id);
    if (at >= 0) {
      const next = [...slots];
      next[at] = null;
      setSlots(next);
      cursor.current = at;
      return;
    }
    const empty = slots.findIndex((slot) => slot === null);
    const target = empty >= 0 ? empty : cursor.current % PACK_SIZE;
    const next = [...slots];
    next[target] = variant;
    setSlots(next);
    cursor.current = (target + 1) % PACK_SIZE;
  };

  const addPack = () => {
    if (!full) return;
    const flights: Flight[] = [];
    slots.forEach((variant, index) => {
      if (!variant) return;
      const rect = slotRefs.current[index]?.getBoundingClientRect();
      if (rect) flights.push({ from: rect, variant });
      addToCart(variant.id, unitQty);
    });
    flyPack(flights);
    window.setTimeout(openCart, 460);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.pack-slot, .pack-summary');
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { y: 14, scale: 0.992, force3D: true },
          {
            y: 0,
            scale: 1,
            duration: 0.55,
            stagger: 0.05,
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

  const style = {
    '--pack-accent': accent,
    '--pack-on-accent': accentPalette.onAccent,
    '--pack-accent-soft': withAlpha(accent, 0.32),
    '--pack-accent-glow': withAlpha(accent, theme === 'dark' ? 0.22 : 0.16),
  } as CSSProperties;

  return (
    <section
      id="range"
      ref={sectionRef}
      className="pack"
      style={style}
      data-channel={channel}
      aria-labelledby="pack-title"
    >
      <span className="pack-glow" aria-hidden="true" />

      <header className="pack-head">
        <p className="pack-eyebrow">
          <span>04</span> {retail ? copy.pack.eyebrowD2c : copy.pack.eyebrowB2c}
        </p>
        <h2 id="pack-title" className="pack-title">
          {retail ? (
            <>
              {copy.pack.titleD2cA} <span className="pack-three">[3]</span> {copy.pack.titleD2cB}
            </>
          ) : (
            <>
              {copy.pack.titleB2cA} <span className="pack-three">[3]</span> {copy.pack.titleB2cB}
            </>
          )}
          <em>
            {retail ? (
              <>
                <span className="pack-amp">&amp;</span> {copy.pack.saving}{' '}
                {formatINR(PACK_SAVING)}
              </>
            ) : (
              <>{copy.pack.crateNote(B2C_CASE_SIZE)}</>
            )}
          </em>
        </h2>
        <p className="pack-lead">
          {retail ? copy.pack.leadD2c : copy.pack.leadB2c(B2C_CASE_SIZE)}
        </p>
      </header>

      <div className="pack-board">
        <div
          className="pack-slots"
          aria-label={retail ? copy.pack.slotsD2c : copy.pack.slotsB2c}
        >
          {slots.map((variant, index) => {
            const product = variant ? variantCopy(variant, lang) : null;
            const palette = variant ? themedColours(variant.colours, theme) : null;
            return (
            <div
              className="pack-slot"
              key={index}
              data-filled={variant ? 'true' : undefined}
              style={
                variant
                  ? ({
                      '--slot-accent': palette?.accent,
                      '--slot-seal': palette?.seal,
                      '--slot-on-seal': palette?.onSeal,
                    } as CSSProperties)
                  : undefined
              }
              ref={(node) => {
                slotRefs.current[index] = node;
              }}
            >
              {variant ? (
                <>
                  <img
                    src={variant.cutoutImage}
                    alt=""
                    width={variant.cutoutWidth}
                    height={variant.cutoutHeight}
                    loading="lazy"
                    style={{ filter: variant.cardFilter }}
                  />
                  <span className="pack-slot__seal">{variant.badge}</span>
                  <span className="pack-slot__name">
                    {product?.shortName}
                    <em>
                      {retail
                        ? variant.unit
                        : `${B2C_CASE_SIZE} ${copy.common.bottles}`}
                    </em>
                  </span>
                  <button
                    type="button"
                    className="pack-slot__remove"
                    aria-label={copy.pack.removeFromPack(product?.name ?? '')}
                    onClick={() => toggle(variant, index)}
                  >
                    ×
                  </button>
                </>
              ) : (
                <span className="pack-slot__empty" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
            </div>
            );
          })}
        </div>

        <div className="pack-summary">
          <p className="pack-summary__count">
            <strong>
              {bottles.length}/{PACK_SIZE}
            </strong>
            <span>
              {bottles.length === 0
                ? retail
                  ? copy.pack.pickThreeD2c
                  : copy.pack.pickThreeB2c
                : full
                  ? retail
                    ? copy.pack.filledD2c
                    : copy.pack.filledB2c(units)
                  : copy.pack.moreToFill(PACK_SIZE - bottles.length)}
            </span>
          </p>
          <dl className="pack-totals">
            <div>
              <dt>
                {retail
                  ? copy.pack.bottles
                  : copy.pack.bottlesPerCrate(B2C_CASE_SIZE)}
              </dt>
              <dd>{formatINR(subtotal)}</dd>
            </div>
            {retail ? (
              <div data-saving={saving > 0 ? 'true' : undefined}>
                <dt>{copy.pack.savingLabel}</dt>
                <dd>{saving > 0 ? `− ${formatINR(saving)}` : '—'}</dd>
              </div>
            ) : (
              <div>
                <dt>{copy.pack.cafeRate}</dt>
                <dd>{copy.pack.applied}</dd>
              </div>
            )}
            <div className="pack-totals__total">
              <dt>{copy.pack.packTotal}</dt>
              <dd>{formatINR(payable)}</dd>
            </div>
          </dl>
          <p className="pack-summary__note">
            {retail ? copy.pack.noteD2c : copy.pack.noteB2c}
          </p>

          <button type="button" className="pack-cta" disabled={!full} onClick={addPack}>
            {retail ? copy.pack.ctaD2c : copy.pack.ctaB2c}
            <span aria-hidden="true">· {formatINR(payable)}</span>
          </button>
        </div>
      </div>

      <div className="pack-thumbs" aria-label={copy.pack.thumbs}>
        {ALL_VARIANTS.map((variant, index) => {
          const product = variantCopy(variant, lang);
          const palette = themedColours(variant.colours, theme);
          const chosen = inPack.has(variant.id);
          const inBasket = cart[variant.id] ?? 0;
          return (
            <button
              type="button"
              className="pack-thumb"
              key={variant.id}
              data-on={chosen ? 'true' : undefined}
              data-picked={index === picked ? 'true' : undefined}
              aria-pressed={chosen}
              aria-label={`${chosen ? copy.pack.thumbRemove(product.name) : copy.pack.thumbAdd(product.name)}, ${formatINR(
                priceFor(variant, channel),
              )}`}
              onClick={() => toggle(variant, index)}
              style={
                {
                  '--thumb-accent': palette.accent,
                  '--thumb-on-accent': palette.onAccent,
                  '--thumb-seal': palette.seal,
                  '--thumb-on-seal': palette.onSeal,
                } as CSSProperties
              }
            >
              <span className="pack-thumb__ring" aria-hidden="true">
                {chosen ? '✓' : inBasket > 0 ? inBasket : '+'}
              </span>
              <img
                src={variant.cutoutImage}
                alt=""
                width={variant.cutoutWidth}
                height={variant.cutoutHeight}
                loading="lazy"
                style={{ filter: variant.cardFilter }}
              />
              <span className="pack-thumb__name">
                {product.shortName}
                <em>
                  {retail
                    ? formatINR(variant.price)
                    : `${formatINR(casePrice(variant))} / ${copy.pack.value}`}
                </em>
              </span>
            </button>
          );
        })}
      </div>

      <p className="pack-foot">
        {retail ? copy.pack.footD2c : copy.pack.footB2c(B2C_CASE_SIZE)}
      </p>
    </section>
  );
}

export default PackBuilder;
