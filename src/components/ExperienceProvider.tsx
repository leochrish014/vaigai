'use client';

/**
 * Page state shared by the four sections: which flavour is active, the basket,
 * whether the drawer is open, and the visitor's two choices of voice —
 * language (English / தமிழ்) and light (Bright / Dark).
 *
 * Prices are only ever displayed here — the order API re-prices every line from
 * `vaigaiVariants`.
 *
 * `flyToCart` / `flyPack` are the one bit of DOM behaviour in the provider: a
 * thumbnail of the bottle lifts out of the card (or pack slot) and lands on the
 * basket chip. They are skipped for reduced motion.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ALL_VARIANTS,
  B2C_CASE_SIZE,
  VAIGAI_VARIANTS,
  priceFor,
  type SalesChannel,
  type VaigaiVariant,
  type VaigaiVariantId,
} from '@/data/vaigaiVariants';
import { DICTIONARIES, type Copy, type Lang, type Theme } from '@/lib/i18n';
import { prefersReducedMotion } from '@/lib/motion';

export type Cart = Partial<Record<VaigaiVariantId, number>>;

/** One bottle on its way to the basket. */
export type Flight = { from: DOMRect; variant: VaigaiVariant };

export type ExperienceValue = {
  active: number;
  variant: VaigaiVariant;
  setActive: (index: number) => void;
  /** D2C home route or B2C cafe/hotel route. Every price read respects it. */
  channel: SalesChannel;
  setChannel: (channel: SalesChannel) => void;
  /** Every string the visitor reads, already resolved to their language. */
  copy: Copy;
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  cart: Cart;
  cartCount: number;
  cartTotal: number;
  addToCart: (id: VaigaiVariantId, quantity?: number) => void;
  setQuantity: (id: VaigaiVariantId, quantity: number) => void;
  clearCart: () => void;
  flyToCart: (from: DOMRect, variant: VaigaiVariant) => void;
  /** Several bottles at once, staggered — the pack CTA. */
  flyPack: (flights: Flight[]) => void;
  /** Bumps every time the basket grows: the nav pill replays its pop. */
  cartVersion: number;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const ExperienceContext = createContext<ExperienceValue | null>(null);

/** One line's ceiling: twenty crates, or twenty retail bottles. */
const MAX_LINE = 120;

/** Keys are namespaced so nothing else on vaigaimilk.com can collide. */
const LANG_KEY = 'vaigai-lang';
const THEME_KEY = 'vaigai-theme';

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [active, setActiveState] = useState(0);
  const [channel, setChannelState] = useState<SalesChannel>('d2c');
  const [lang, setLangState] = useState<Lang>('en');
  const [theme, setThemeState] = useState<Theme>('bright');
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [cartVersion, setCartVersion] = useState(0);
  const bumpTimer = useRef<number | null>(null);
  const lastCount = useRef(0);

  const setActive = useCallback((index: number) => {
    const next = ((index % VAIGAI_VARIANTS.length) + VAIGAI_VARIANTS.length) % VAIGAI_VARIANTS.length;
    setActiveState(next);
  }, []);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  /* ------------------------------------------------------ voice & light */

  /**
   * Adopt what the visitor chose last time. The `<script>` in `app/layout.tsx`
   * has already stamped the theme on `<html>` before the first paint, so this
   * only has to catch the React state up — no flash, no layout shift.
   */
  useEffect(() => {
    try {
      const storedLang = window.localStorage.getItem(LANG_KEY);
      if (storedLang === 'ta' || storedLang === 'en') setLangState(storedLang);
      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (storedTheme === 'dark' || storedTheme === 'bright') setThemeState(storedTheme);
    } catch {
      /* Private mode or a blocked store: the defaults stand. */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.lang = lang;
    root.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';

    // The browser chrome should follow the page, not stay cream over a dark one.
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#0c100d' : '#faf9f5';

    try {
      window.localStorage.setItem(THEME_KEY, theme);
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* Nothing to persist to; the session still switches. */
    }
  }, [theme, lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const setTheme = useCallback((next: Theme) => setThemeState(next), []);

  /* -------------------------------------------------------------- basket */

  const setQuantity = useCallback((id: VaigaiVariantId, quantity: number) => {
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[id];
      else next[id] = Math.min(MAX_LINE, Math.trunc(quantity));
      return next;
    });
  }, []);

  const addToCart = useCallback((id: VaigaiVariantId, quantity = 1) => {
    setCart((current) => ({
      ...current,
      [id]: Math.min(MAX_LINE, (current[id] ?? 0) + Math.trunc(quantity)),
    }));
  }, []);

  /**
   * D2C sells single bottles, B2C sells six-bottle crates. Switching to the
   * cafe route lifts any loose bottle up to a whole crate so the drawer never
   * shows "0 crates · 1 bottle" with a retail quantity inside wholesale math.
   */
  const setChannel = useCallback((next: SalesChannel) => {
    setChannelState(next);
    if (next !== 'b2c') return;
    setCart((current) => {
      const adjusted: Cart = {};
      (Object.entries(current) as [VaigaiVariantId, number][]).forEach(([id, quantity]) => {
        if (quantity <= 0) return;
        const crates = Math.max(1, Math.ceil(quantity / B2C_CASE_SIZE));
        adjusted[id] = Math.min(MAX_LINE, crates * B2C_CASE_SIZE);
      });
      return adjusted;
    });
  }, []);

  const clearCart = useCallback(() => setCart({}), []);

  /* ------------------------------------------------------------ fly-to-cart */

  const flight = useCallback((from: DOMRect, variant: VaigaiVariant, delay: number) => {
    const badge = document.querySelector<HTMLElement>('.cart-badge');
    if (!badge) return;
    const to = badge.getBoundingClientRect();

    const size = Math.min(150, Math.max(64, from.width * 0.5));
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size * 0.8;
    const endX = to.left + to.width / 2 - size / 2;
    const endY = to.top + to.height / 2 - size / 2;

    const image = document.createElement('img');
    image.src = variant.cutoutImage;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    image.className = 'fly-bottle';
    image.style.width = `${size}px`;
    image.style.height = `${size * 1.1}px`;
    image.style.objectFit = 'contain';
    image.style.left = `${startX}px`;
    image.style.top = `${startY}px`;
    image.style.filter = variant.cardFilter;
    document.body.appendChild(image);

    const animation = image.animate(
      [
        { transform: 'translate3d(0,0,0) scale(1)', opacity: 1, offset: 0 },
        {
          transform: `translate3d(${(endX - startX) * 0.55}px, ${(endY - startY) * 0.2 - 70}px, 0) scale(0.72)`,
          opacity: 0.95,
          offset: 0.55,
        },
        {
          transform: `translate3d(${endX - startX}px, ${endY - startY}px, 0) scale(0.12)`,
          opacity: 0.2,
          offset: 1,
        },
      ],
      { duration: 760, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' },
    );

    animation.finished
      .catch(() => {})
      .finally(() => {
        image.remove();
      });
  }, []);

  const bumpBadge = useCallback((delay: number) => {
    const badge = document.querySelector<HTMLElement>('.cart-badge');
    if (!badge) return;
    window.setTimeout(() => {
      badge.classList.remove('is-bumped');
      // Force the class back on so the bump can replay.
      void badge.offsetWidth;
      badge.classList.add('is-bumped');
      if (bumpTimer.current !== null) window.clearTimeout(bumpTimer.current);
      bumpTimer.current = window.setTimeout(() => badge.classList.remove('is-bumped'), 560);
    }, delay);
  }, []);

  const flyToCart = useCallback(
    (from: DOMRect, variant: VaigaiVariant) => {
      if (prefersReducedMotion() || typeof document === 'undefined') return;
      flight(from, variant, 0);
      bumpBadge(0);
    },
    [bumpBadge, flight],
  );

  const flyPack = useCallback(
    (flights: Flight[]) => {
      if (prefersReducedMotion() || typeof document === 'undefined') {
        bumpBadge(0);
        return;
      }
      flights.slice(0, 3).forEach((item, index) => {
        window.setTimeout(() => flight(item.from, item.variant, 0), index * 90);
        bumpBadge(index * 90);
      });
    },
    [bumpBadge, flight],
  );

  /* The pill pops whenever the basket grows, from any section. */
  const count = useMemo(
    () =>
      (Object.entries(cart) as [VaigaiVariantId, number][]).reduce(
        (sum, [, quantity]) => sum + quantity,
        0,
      ),
    [cart],
  );

  useEffect(() => {
    if (count > lastCount.current) setCartVersion((version) => version + 1);
    lastCount.current = count;
  }, [count]);

  useEffect(
    () => () => {
      if (bumpTimer.current !== null) window.clearTimeout(bumpTimer.current);
    },
    [],
  );

  const copy = DICTIONARIES[lang];

  const value = useMemo<ExperienceValue>(() => {
    const entries = Object.entries(cart) as [VaigaiVariantId, number][];
    const total = entries.reduce((sum, [id, quantity]) => {
      const product = ALL_VARIANTS.find((item) => item.id === id);
      return sum + (product ? priceFor(product, channel) * quantity : 0);
    }, 0);
    const variant = VAIGAI_VARIANTS[active] ?? VAIGAI_VARIANTS[0]!;
    return {
      active,
      variant,
      setActive,
      channel,
      setChannel,
      copy,
      lang,
      setLang,
      theme,
      setTheme,
      cart,
      cartCount: count,
      cartTotal: total,
      addToCart,
      setQuantity,
      clearCart,
      flyToCart,
      flyPack,
      cartVersion,
      cartOpen,
      openCart,
      closeCart,
    };
  }, [
    active,
    addToCart,
    cart,
    cartOpen,
    cartVersion,
    channel,
    clearCart,
    closeCart,
    copy,
    count,
    flyPack,
    flyToCart,
    lang,
    openCart,
    setActive,
    setChannel,
    setLang,
    setQuantity,
    setTheme,
    theme,
  ]);

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience(): ExperienceValue {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error('useExperience must be used inside ExperienceProvider');
  return value;
}
