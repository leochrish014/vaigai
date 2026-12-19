'use client';

/**
 * The Liquid Glass nav: emblem & wordmark, section anchors, sales channel
 * switch (D2C/B2C), ambient audio toggle, language (`EN | தமிழ்`) & theme
 * (`Bright | Dark`) voices, basket chip, and mobile sheet.
 */

import { useEffect, useState } from 'react';
import { DELIVERY_SLOTS, SALES_CHANNELS, type SalesChannel } from '@/data/vaigaiVariants';
import { BrandEmblem } from '@/components/brand/BrandEmblem';
import { CartDrawer } from '@/components/nav/CartDrawer';
import { AmbientAudioToggle } from '@/components/landing/AmbientAudioToggle';
import { useExperience } from '@/components/ExperienceProvider';

export type SiteNavProps = {
  scrolled: boolean;
  /** The dark hero or dark pack builder is under the nav. */
  dark?: boolean;
  /** The nav is ready to display. */
  armed: boolean;
  /** Whether `/public/audio/vaigai-ambient.mp3` exists on disk. */
  hasAmbientAudio?: boolean;
};

/** 5 restrained core links for the Apple/Zoho-minimal desktop top bar. */
const DESKTOP_LINKS = [
  { href: '#flavors', labelIndex: 0 },
  { href: '#inside', labelIndex: 2 },
  { href: '#shop', labelIndex: 1 },
  { href: '#range', labelIndex: 4 },
  { href: '#b2b', labelIndex: 5 },
] as const;

const LINKS = ['#flavors', '#shop', '#inside', '#lineup', '#range', '#b2b', '#faq'] as const;

const morning = DELIVERY_SLOTS[0];

export function SiteNav({
  scrolled,
  dark = false,
  armed,
  hasAmbientAudio = false,
}: SiteNavProps) {
  const {
    cartCount,
    cartVersion,
    cartOpen,
    openCart,
    channel,
    setChannel,
    copy,
    lang,
    setLang,
    theme,
    setTheme,
  } = useExperience();
  const [menuOpen, setMenuOpen] = useState(false);
  const [current, setCurrent] = useState<string>(LINKS[0].slice(1));

  useEffect(() => {
    const nodes = LINKS.map((href) => document.getElementById(href.slice(1))).filter(
      (node): node is HTMLElement => Boolean(node),
    );
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        }
      },
      { rootMargin: '-42% 0px -50% 0px', threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 1120) setMenuOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const openBasket = () => {
    setMenuOpen(false);
    openCart();
  };

  const navLabels = copy.nav.links;

  return (
    <>
      <header
        className="site-nav"
        data-scrolled={scrolled ? 'true' : undefined}
        data-tone={dark ? 'dark' : undefined}
        data-armed={armed ? 'true' : undefined}
      >
        <a className="nav-mark" href="#flavors" aria-label={copy.nav.brandAria}>
          <BrandEmblem className="nav-emblem" />
          <span className="nav-mark__word">
            <strong>VAIGAI</strong>
            <em>MILK FARM</em>
          </span>
        </a>

        <div className="nav-centre">
          <nav className="nav-links" aria-label={copy.nav.sections}>
            {DESKTOP_LINKS.map(({ href, labelIndex }) => (
              <a
                key={href}
                href={href}
                aria-current={current === href.slice(1) ? 'true' : undefined}
              >
                {navLabels[labelIndex]}
              </a>
            ))}
          </nav>
        </div>

        <div className="nav-actions">
          <div className="nav-voices">
            <LangSwitch lang={lang} setLang={setLang} copy={copy} />
            <ThemeSwitch theme={theme} setTheme={setTheme} copy={copy} />
          </div>

          <button
            type="button"
            className="cart-badge"
            aria-expanded={cartOpen}
            aria-controls="basket"
            aria-label={copy.nav.basketAria(cartCount)}
            onClick={openBasket}
          >
            <BasketIcon />
            <span className="cart-badge__label">{copy.nav.basket}</span>
            <span className="cart-badge__count" key={cartVersion} aria-live="polite">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className="nav-menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? copy.nav.menuClose : copy.nav.menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        className="nav-sheet-scrim"
        data-open={menuOpen ? 'true' : undefined}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="site-menu"
        className="nav-sheet"
        data-open={menuOpen ? 'true' : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-menu-title"
        aria-hidden={menuOpen ? undefined : 'true'}
      >
        <div className="nav-sheet__head">
          <p className="nav-sheet__kicker" id="site-menu-title">
            <BrandEmblem className="nav-sheet__mark" />
            {copy.nav.brand}
          </p>
          <button
            type="button"
            className="cart-drawer__close"
            onClick={() => setMenuOpen(false)}
            aria-label={copy.nav.closeMenu}
          >
            ×
          </button>
        </div>

        <nav className="nav-sheet__links" aria-label={copy.nav.menuSections}>
          {LINKS.map((href, index) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              <span aria-hidden="true">0{index + 1}</span>
              {navLabels[index]}
            </a>
          ))}
        </nav>

        <div className="nav-sheet__channel">
          <p className="nav-sheet__label">{copy.nav.orderingAs}</p>
          <ChannelSwitch channel={channel} setChannel={setChannel} copy={copy} full />
          <p className="nav-sheet__hint">
            {channel === 'b2c' ? copy.nav.wholesaleHint : copy.nav.retailHint}
          </p>
        </div>

        <div className="nav-sheet__voices">
          <div>
            <p className="nav-sheet__label">{copy.meta.language}</p>
            <LangSwitch lang={lang} setLang={setLang} copy={copy} full />
          </div>
          <div>
            <p className="nav-sheet__label">{copy.meta.theme}</p>
            <ThemeSwitch theme={theme} setTheme={setTheme} copy={copy} full />
          </div>
          <div>
            <p className="nav-sheet__label">{lang === 'ta' ? 'அமைதி ஒலி' : 'Ambient Audio'}</p>
            <AmbientAudioToggle hasAudioFile={hasAmbientAudio} full />
          </div>
        </div>

        <div className="nav-sheet__foot">
          <p className="nav-sheet__slot">
            <span className="nav-slot__dot" aria-hidden="true" />
            {copy.nav.morningCrate} · {morning.window}
          </p>
          <button type="button" className="nav-sheet__basket" onClick={openBasket}>
            <BasketIcon />
            {copy.nav.basket}
            <span>{cartCount}</span>
          </button>
          <a className="nav-sheet__call" href="tel:+919876543210">
            {copy.nav.callFarm} · +91 98765 43210
          </a>
        </div>
      </aside>

      <CartDrawer />
    </>
  );
}

function ChannelSwitch({
  channel,
  setChannel,
  copy,
  full = false,
}: {
  channel: SalesChannel;
  setChannel: (channel: SalesChannel) => void;
  copy: ReturnType<typeof useExperience>['copy'];
  full?: boolean;
}) {
  return (
    <div
      className="nav-channel"
      data-full={full ? 'true' : undefined}
      role="group"
      aria-label={copy.nav.salesChannel}
    >
      {SALES_CHANNELS.map((item) => (
        <button
          type="button"
          key={item.id}
          data-on={channel === item.id ? 'true' : undefined}
          aria-pressed={channel === item.id}
          onClick={() => setChannel(item.id)}
          title={`${copy.channels[item.id].title} — ${copy.channels[item.id].note}`}
        >
          <strong>{item.label}</strong>
          {full ? <em>{copy.channels[item.id].title}</em> : null}
        </button>
      ))}
    </div>
  );
}

function LangSwitch({
  lang,
  setLang,
  copy,
  full = false,
}: {
  lang: 'en' | 'ta';
  setLang: (lang: 'en' | 'ta') => void;
  copy: ReturnType<typeof useExperience>['copy'];
  full?: boolean;
}) {
  return (
    <div
      className="nav-voice"
      data-full={full ? 'true' : undefined}
      role="group"
      aria-label={copy.meta.language}
    >
      <button
        type="button"
        lang="en"
        data-on={lang === 'en' ? 'true' : undefined}
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
      >
        EN
      </button>
      <span aria-hidden="true" className="nav-voice__rule" />
      <button
        type="button"
        lang="ta"
        data-on={lang === 'ta' ? 'true' : undefined}
        aria-pressed={lang === 'ta'}
        onClick={() => setLang('ta')}
      >
        தமிழ்
      </button>
    </div>
  );
}

function ThemeSwitch({
  theme,
  setTheme,
  copy,
  full = false,
}: {
  theme: 'bright' | 'dark';
  setTheme: (theme: 'bright' | 'dark') => void;
  copy: ReturnType<typeof useExperience>['copy'];
  full?: boolean;
}) {
  return (
    <div
      className="nav-voice"
      data-full={full ? 'true' : undefined}
      role="group"
      aria-label={copy.meta.theme}
    >
      <button
        type="button"
        data-on={theme === 'bright' ? 'true' : undefined}
        aria-pressed={theme === 'bright'}
        onClick={() => setTheme('bright')}
      >
        {copy.meta.bright}
      </button>
      <span aria-hidden="true" className="nav-voice__rule" />
      <button
        type="button"
        data-on={theme === 'dark' ? 'true' : undefined}
        aria-pressed={theme === 'dark'}
        onClick={() => setTheme('dark')}
      >
        {copy.meta.dark}
      </button>
    </div>
  );
}

function BasketIcon() {
  return (
    <svg className="cart-badge__icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M3.2 7.4h13.6l-1.1 8.1a1.6 1.6 0 0 1-1.6 1.4H5.9a1.6 1.6 0 0 1-1.6-1.4L3.2 7.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M7 7.4 10 3l3 4.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default SiteNav;
