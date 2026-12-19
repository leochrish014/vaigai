'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from 'framer-motion';
import {
  vaigaiSliderData,
  type SliderIngredient,
  type SliderVariant,
} from './vaigaiSliderData';

const EASE: [number, number, number, number] = [0.22, 0.8, 0.2, 1];

const productVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 56, scale: 0.94 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -56, scale: 0.97 }),
};

type FloatingIngredientProps = {
  item: SliderIngredient;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  reduce: boolean;
};

function FloatingIngredient({ item, sx, sy, reduce }: FloatingIngredientProps) {
  const x = useTransform(sx, (v) => v * item.depth);
  const y = useTransform(sy, (v) => v * item.depth);

  return (
    <motion.div
      className="vp-ing"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        width: `${item.size}%`,
        rotate: item.rotate,
        translate: '-50% -50%',
      }}
      initial={reduce ? false : { opacity: 0, scale: 0.72 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.72 }}
      transition={{
        duration: reduce ? 0 : 0.5,
        delay: reduce ? 0 : item.delay ?? 0,
        ease: EASE,
      }}
    >
      <motion.div style={{ x, y }}>
        <img
          className={reduce ? undefined : 'vp-float'}
          src={item.src}
          alt={item.alt}
          draggable={false}
          decoding="async"
          style={{ animationDelay: `${(item.delay ?? 0) + 0.4}s` }}
        />
      </motion.div>
    </motion.div>
  );
}

export type VaigaiProductSliderProps = {
  variants?: readonly SliderVariant[];
  initialIndex?: number;
  className?: string;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  onVariantChange?: (variant: SliderVariant, index: number) => void;
  ariaLabel?: string;
};

export function VaigaiProductSlider({
  variants = vaigaiSliderData,
  initialIndex = 0,
  className,
  autoPlay = false,
  autoPlayInterval = 6500,
  onVariantChange,
  ariaLabel = 'Vaigai Milk product range',
}: VaigaiProductSliderProps) {
  const reduce = useReducedMotion() ?? false;
  const total = variants.length;
  const safeInitial = total ? Math.min(Math.max(initialIndex, 0), total - 1) : 0;
  const [index, setIndex] = useState(safeInitial);
  const [direction, setDirection] = useState(1);
  const [hovering, setHovering] = useState(false);
  const [hidden, setHidden] = useState(false);
  const uid = useId().replace(/:/g, '');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const variant = variants[index] ?? variants[0];

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 70, damping: 18, mass: 0.7 });
  const sy = useSpring(py, { stiffness: 70, damping: 18, mass: 0.7 });

  const select = useCallback(
    (next: number) => {
      if (next === index) return;
      setDirection(next > index ? 1 : -1);
      setIndex(next);
    },
    [index],
  );

  const step = useCallback(
    (delta: number) => {
      setDirection(delta);
      setIndex((current) => (current + delta + total) % total);
    },
    [total],
  );

  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    let next = position;
    if (event.key === 'ArrowRight') next = (position + 1) % total;
    else if (event.key === 'ArrowLeft') next = (position - 1 + total) % total;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = total - 1;
    else return;

    event.preventDefault();
    if (next !== position) setDirection(next > position ? 1 : -1);
    setIndex(next);
    tabRefs.current[next]?.focus();
  };

  const handlePointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reduce || event.pointerType === 'touch') return;
      const rect = event.currentTarget.getBoundingClientRect();
      px.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
      py.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
    },
    [reduce, px, py],
  );

  const resetPointer = useCallback(() => {
    px.set(0);
    py.set(0);
  }, [px, py]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!autoPlay || reduce || hovering || hidden || total < 2) return;
    const id = window.setInterval(() => {
      setDirection(1);
      setIndex((current) => (current + 1) % total);
    }, autoPlayInterval);
    return () => window.clearInterval(id);
  }, [autoPlay, reduce, hovering, hidden, total, autoPlayInterval]);

  useEffect(() => {
    if (variant) onVariantChange?.(variant, index);
  }, [variant, index, onVariantChange]);

  if (!variant) return null;

  const behind = variant.ingredients.filter((item) => item.behind);
  const front = variant.ingredients.filter((item) => !item.behind);
  const tone = variant.tone;
  const vars = {
    '--vp-bg': tone.bg,
    '--vp-surface': tone.surface,
    '--vp-ink': tone.ink,
    '--vp-muted': tone.muted,
    '--vp-accent': tone.accent,
    '--vp-line': tone.line,
  } as CSSProperties;

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'never'}>
      <motion.section
        className={['vp-slider', className].filter(Boolean).join(' ')}
        style={vars}
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        animate={{ backgroundColor: tone.bg, color: tone.ink }}
        transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <style>{SLIDER_CSS}</style>

        <div className="vp-grid">
          <div className="vp-copy">
            <p className="vp-eyebrow">
              <span>{variant.kicker}</span>
              <span className="vp-count">
                {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
            </p>

            <motion.div
              key={variant.id}
              className="vp-copyblock"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
            >
              <h2 className="vp-title">{variant.name}</h2>
              <p className="vp-lead">{variant.tagline}</p>
              <p className="vp-note">{variant.note}</p>
              <p className="vp-meta">
                <span className="vp-price">{variant.price}</span>
                <span className="vp-unit">{variant.unit}</span>
                {variant.priceNote ? <span className="vp-pricenote">{variant.priceNote}</span> : null}
              </p>
              {variant.temporary ? (
                <p className="vp-temp">Temporary artwork and price, not in the live list yet.</p>
              ) : null}
            </motion.div>

            <div className="vp-controls">
              <div className="vp-tabs" role="tablist" aria-label="Choose a product">
                {variants.map((item, i) => (
                  <button
                    key={item.id}
                    ref={(node) => {
                      tabRefs.current[i] = node;
                    }}
                    type="button"
                    role="tab"
                    id={`${uid}-tab-${item.id}`}
                    className="vp-tab"
                    aria-selected={i === index}
                    aria-controls={`${uid}-panel`}
                    tabIndex={i === index ? 0 : -1}
                    onClick={() => select(i)}
                    onKeyDown={(event) => handleTabKey(event, i)}
                  >
                    {item.tab}
                  </button>
                ))}
              </div>
              <div className="vp-arrows">
                <button
                  type="button"
                  className="vp-arrow"
                  aria-label="Previous product"
                  onClick={() => step(-1)}
                >
                  &#8592;
                </button>
                <button
                  type="button"
                  className="vp-arrow"
                  aria-label="Next product"
                  onClick={() => step(1)}
                >
                  &#8594;
                </button>
              </div>
            </div>
          </div>

          <div
            className="vp-stage"
            id={`${uid}-panel`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${variant.id}`}
            onPointerMove={handlePointer}
            onPointerLeave={resetPointer}
          >
            <div className="vp-halo" aria-hidden="true" />

            <div className="vp-ing-wrap" aria-hidden="true">
              <AnimatePresence initial={false}>
                {behind.map((item) => (
                  <FloatingIngredient
                    key={`${variant.id}-${item.id}`}
                    item={item}
                    sx={sx}
                    sy={sy}
                    reduce={reduce}
                  />
                ))}
              </AnimatePresence>
            </div>

            <AnimatePresence initial={false}>
              <motion.img
                key={variant.id}
                className="vp-product"
                src={variant.product.src}
                alt={variant.product.alt}
                custom={direction}
                variants={productVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
                draggable={false}
              />
            </AnimatePresence>

            <div className="vp-ing-wrap" aria-hidden="true">
              <AnimatePresence initial={false}>
                {front.map((item) => (
                  <FloatingIngredient
                    key={`${variant.id}-${item.id}`}
                    item={item}
                    sx={sx}
                    sy={sy}
                    reduce={reduce}
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <p className="vp-live" aria-live="polite">
          {variant.name}, {variant.price} per {variant.unit}
        </p>
      </motion.section>
    </MotionConfig>
  );
}

const SLIDER_CSS = `
.vp-slider{
  position:relative;overflow:hidden;isolation:isolate;border-radius:24px;
  color:var(--vp-ink);
  font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
}
.vp-grid{
  display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);
  gap:clamp(20px,4vw,64px);align-items:center;
  max-width:1280px;margin:0 auto;padding:clamp(24px,4.5vw,64px);
}
.vp-copy{display:flex;flex-direction:column;gap:clamp(14px,2vw,24px);max-width:46ch;min-width:0;position:relative;z-index:2}
.vp-copyblock{display:flex;flex-direction:column;gap:clamp(10px,1.4vw,16px)}
.vp-eyebrow{
  display:flex;align-items:center;gap:10px;margin:0;
  font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--vp-muted);
}
.vp-eyebrow::before{content:"";width:28px;height:1px;background:var(--vp-accent);flex:none}
.vp-count{margin-left:auto;letter-spacing:.12em;font-variant-numeric:tabular-nums;color:var(--vp-muted)}
.vp-title{
  margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;
  font-size:clamp(32px,4.6vw,60px);line-height:1.02;letter-spacing:-.025em;
  text-wrap:balance;
}
.vp-lead{margin:0;font-size:clamp(15px,1.3vw,19px);line-height:1.55;color:var(--vp-muted);max-width:42ch}
.vp-note{margin:0;font-size:14px;line-height:1.6;color:var(--vp-muted);opacity:.92;max-width:40ch}
.vp-meta{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:2px 0 0}
.vp-price{font-size:clamp(20px,2vw,26px);font-weight:600;letter-spacing:-.01em}
.vp-unit{font-size:13px;color:var(--vp-muted);letter-spacing:.03em}
.vp-pricenote{font-size:12px;color:var(--vp-muted);border-left:1px solid var(--vp-line);padding-left:12px}
.vp-temp{margin:0;font-size:12px;line-height:1.5;color:var(--vp-muted);opacity:.8}
.vp-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:clamp(4px,1vw,10px)}
.vp-tabs{display:flex;flex-wrap:wrap;gap:6px}
.vp-tab{
  min-height:44px;padding:0 15px;border-radius:999px;border:1px solid var(--vp-line);
  background:transparent;color:var(--vp-muted);
  font-family:inherit;font-size:12px;font-weight:500;line-height:1;letter-spacing:.05em;
  cursor:pointer;transition:background .25s,color .25s,border-color .25s,transform .2s;
}
.vp-tab:hover{color:var(--vp-ink);border-color:var(--vp-ink)}
.vp-tab:focus-visible{outline:2px solid var(--vp-accent);outline-offset:2px}
.vp-tab[aria-selected="true"]{background:var(--vp-ink);border-color:var(--vp-ink);color:var(--vp-bg)}
.vp-arrows{display:flex;gap:6px;margin-left:auto}
.vp-arrow{
  width:44px;height:44px;border-radius:50%;border:1px solid var(--vp-line);
  background:transparent;color:var(--vp-ink);font-family:inherit;font-size:15px;
  cursor:pointer;transition:border-color .2s,transform .2s;
}
.vp-arrow:hover{border-color:var(--vp-ink);transform:translateY(-1px)}
.vp-arrow:focus-visible{outline:2px solid var(--vp-accent);outline-offset:2px}
.vp-stage{
  position:relative;width:100%;height:clamp(340px,58vh,620px);min-width:0;
  touch-action:pan-y;
}
.vp-halo{
  position:absolute;inset:3%;border-radius:50%;pointer-events:none;
  background:radial-gradient(closest-side,var(--vp-surface) 0%,transparent 72%);
}
.vp-product{
  position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 48%;
  filter:drop-shadow(0 24px 28px rgba(40,24,10,.18));will-change:transform;
}
.vp-ing-wrap{position:absolute;inset:0;pointer-events:none}
.vp-ing{position:absolute;display:block;filter:drop-shadow(0 8px 10px rgba(40,24,10,.14));will-change:transform}
.vp-ing img{display:block;width:100%;height:auto;user-select:none}
.vp-float{animation:vp-float 6s ease-in-out infinite}
@keyframes vp-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-9px) rotate(2deg)}}
.vp-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media(max-width:900px){
  .vp-grid{grid-template-columns:1fr;gap:18px}
  .vp-stage{order:-1;height:clamp(300px,44vh,440px);max-width:520px;justify-self:center}
  .vp-title{font-size:clamp(30px,7vw,44px)}
  .vp-arrows{margin-left:0}
}
@media(prefers-reduced-motion:reduce){
  .vp-float{animation:none!important}
  .vp-slider *,.vp-slider *::before,.vp-slider *::after{
    transition-duration:.001ms!important;animation-duration:.001ms!important;animation-iteration-count:1!important;
  }
}
`;

export default VaigaiProductSlider;
