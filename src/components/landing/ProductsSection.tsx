'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ALL_VARIANTS,
  B2C_CASE_SIZE,
  SALES_CHANNELS,
  casePrice,
  formatINR,
  priceFor,
  unitsFor,
  type VaigaiVariant,
  type VaigaiVariantId,
} from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SIGNATURE_IDS: readonly VaigaiVariantId[] = [
  'a2-milk',
  'cow-ghee',
  'fresh-butter',
  'farm-curd',
];

export function ProductsSection() {
  const {
    copy,
    lang,
    channel,
    setChannel,
    cart,
    addToCart,
    setQuantity,
    flyToCart,
    openCart,
  } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);
  const [showAll, setShowAll] = useState(false);
  const t = copy.landing.products;

  const signatureProducts: VaigaiVariant[] = SIGNATURE_IDS.map((id) =>
    ALL_VARIANTS.find((v) => v.id === id),
  ).filter((v): v is VaigaiVariant => Boolean(v));

  const extraProducts: VaigaiVariant[] = ALL_VARIANTS.filter(
    (v) => !SIGNATURE_IDS.includes(v.id),
  );

  const visibleProducts = showAll
    ? [...signatureProducts, ...extraProducts]
    : signatureProducts;

  const step = unitsFor(channel);
  const retail = channel === 'd2c';

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-products-head]',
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
          '[data-product-card]',
          { y: 18, opacity: 0.9, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            immediateRender: false,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '[data-products-grid]',
              start: 'top 92%',
              once: true,
            },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  const handleAdd = (product: VaigaiVariant, cardEl: HTMLElement | null) => {
    const well = cardEl?.querySelector<HTMLElement>('[data-product-visual]');
    const rect = well?.getBoundingClientRect();
    if (rect) flyToCart(rect, product);
    addToCart(product.id, step);
  };

  const handleRemove = (product: VaigaiVariant) => {
    const current = cart[product.id] ?? 0;
    setQuantity(product.id, Math.max(0, current - step));
  };

  return (
    <section
      id="products"
      ref={sectionRef}
      aria-labelledby="products-heading"
      className="border-t border-[var(--line)] bg-[var(--paper)] py-24 text-[var(--ink)] sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        {/* Header with D2C / B2C channel switch */}
        <header
          data-products-head
          className="flex flex-col gap-6 pb-14 lg:flex-row lg:items-end lg:justify-between lg:pb-16"
        >
          <div className="max-w-xl">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] text-[var(--gold)] uppercase">
              {t.eyebrow}
            </p>
            <h2
              id="products-heading"
              className="mt-4 font-[family-name:var(--font-serif)] text-[clamp(2.1rem,4.2vw,3.5rem)] font-medium leading-[1.08] tracking-[-0.02em]"
            >
              {t.title}
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--muted)]">
              {t.lead}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div
              role="group"
              aria-label={copy.nav.salesChannel}
              className="inline-flex items-center rounded-full border border-[var(--line-strong)] bg-[var(--surface)] p-1 text-[12px] font-medium"
            >
              {SALES_CHANNELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={channel === item.id}
                  onClick={() => setChannel(item.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-colors ${
                    channel === item.id
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label} · {copy.channels[item.id].title}
                </button>
              ))}
            </div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.06em] text-[var(--muted)]">
              {channel === 'b2c' ? t.b2cNote : t.d2cNote}
            </p>
          </div>
        </header>

        {/* Clean editorial product grid with preserved - 1 + cart stepper */}
        <div
          data-products-grid
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7"
        >
          {visibleProducts.map((product) => {
            const text = variantCopy(product, lang);
            const units = cart[product.id] ?? 0;
            const displayCount = retail ? units : Math.floor(units / B2C_CASE_SIZE);
            const displayPrice = retail ? priceFor(product, 'd2c') : casePrice(product);
            const displayUnit = retail
              ? product.unit
              : `${B2C_CASE_SIZE} × ${product.unit}`;
            const isFullBleedPhoto = false;

            return (
              <article
                key={product.id}
                data-product-card
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] transition-transform duration-300 ease-out will-change-transform hover:-translate-y-1"
              >
                {/* Clean neutral visual frame */}
                <div
                  data-product-visual
                  className="relative aspect-square w-full overflow-hidden bg-[var(--surface-alt)]/75"
                >
                  <img
                    src={product.cutoutImage}
                    alt={`${text.name}, ${product.unit}`}
                    width={product.cutoutWidth}
                    height={product.cutoutHeight}
                    loading="lazy"
                    className={`h-full w-full transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.03] ${
                      isFullBleedPhoto ? 'object-cover' : 'object-contain p-7'
                    }`}
                  />
                </div>

                {/* Editorial metadata + preserved non-jumping - 1 + stepper */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-[family-name:var(--font-serif)] text-[1.45rem] font-medium leading-tight tracking-[-0.01em] text-[var(--ink)]">
                      {text.name}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
                      {text.tagline}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                    <div className="flex flex-col">
                      <span className="font-[family-name:var(--font-mono)] text-[15px] font-medium text-[var(--ink)]">
                        {formatINR(displayPrice)}
                      </span>
                      <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--muted)]">
                        {displayUnit}
                      </span>
                    </div>

                    {units === 0 ? (
                      <button
                        type="button"
                        onClick={(event) =>
                          handleAdd(product, event.currentTarget.closest('article'))
                        }
                        aria-label={
                          retail
                            ? copy.shop.addToBasket(text.name)
                            : copy.shop.addCrateToBasket(B2C_CASE_SIZE, text.name)
                        }
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-transparent px-4 text-[12px] font-medium tracking-[0.04em] text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                      >
                        <span>{t.orderCta}</span>
                        <span aria-hidden="true">+</span>
                      </button>
                    ) : (
                      <div
                        className="inline-flex h-10 items-center gap-1 rounded-full border border-[#c89b3c]/70 bg-[#0f2b1d] p-1 text-[#faf9f6]"
                        role="group"
                        aria-label={text.name}
                      >
                        <button
                          type="button"
                          onClick={() => handleRemove(product)}
                          aria-label={
                            retail
                              ? copy.shop.removeOne(text.name, product.unit)
                              : copy.shop.removeCrate(text.name)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-[15px] leading-none text-[#faf9f6] transition-colors hover:bg-white/20"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={openCart}
                          aria-label={t.viewBasket}
                          className="min-w-7 cursor-pointer px-1 text-center font-[family-name:var(--font-mono)] text-[13px] font-semibold text-[#faf9f6]"
                        >
                          {displayCount}
                        </button>
                        <button
                          type="button"
                          onClick={(event) =>
                            handleAdd(product, event.currentTarget.closest('article'))
                          }
                          aria-label={
                            retail
                              ? copy.shop.addOneMore(text.name)
                              : copy.shop.addCrate(text.name)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#c89b3c] text-[15px] font-semibold leading-none text-[#0f2b1d] transition-colors hover:bg-[#d8af56]"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Clean toggle to reveal the full 8-product farm catalog (Badam, Rose, Butter, Carton) */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-7">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-2 border-b border-[var(--line-strong)] pb-1 font-[family-name:var(--font-mono)] text-[12px] tracking-[0.1em] text-[var(--ink)] uppercase transition-colors hover:border-[var(--gold)]"
          >
            <span>
              {showAll
                ? lang === 'ta'
                  ? 'முக்கிய 4 பொருட்கள் மட்டும்'
                  : 'Show Signature 4'
                : lang === 'ta'
                  ? `மேலும் ${extraProducts.length} பண்ணை பொருட்கள் (பாதாம், ரோஸ், வெண்ணெய்)`
                  : `View all ${ALL_VARIANTS.length} farm essentials (+ Badam, Rose, Butter, Carton)`}
            </span>
          </button>

          <a
            href="#range"
            className="font-[family-name:var(--font-mono)] text-[12px] tracking-[0.1em] text-[var(--accent)] uppercase no-underline hover:underline"
          >
            {lang === 'ta' ? '3-பேக் உருவாக்கு (₹30 சேமிப்பு) →' : 'Build a 3-Pack (Save ₹30) →'}
          </a>
        </div>
      </div>
    </section>
  );
}

export default ProductsSection;
