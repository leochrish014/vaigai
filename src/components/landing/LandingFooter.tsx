'use client';

import { BrandEmblem } from '@/components/brand/BrandEmblem';
import { useExperience } from '@/components/ExperienceProvider';

const PHONE = '+91 98765 43210';
const WHATSAPP =
  'https://wa.me/919876543210?text=Hi%20Vaigai%20Milk%20Farm%2C%20I%20would%20like%20to%20order';

export function LandingFooter() {
  const { copy } = useExperience();
  const nav = copy.landing.nav;

  const links = [
    { href: '#top', label: copy.nav.links[0] },
    { href: '#process', label: nav.process },
    { href: '#products', label: nav.products },
    { href: '#promise', label: nav.promise },
  ];

  return (
    <footer
      id="contact"
      aria-labelledby="landing-footer-heading"
      className="border-t border-[var(--line)] bg-[var(--paper)] py-16 text-[var(--ink)] sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
          {/* Brand column */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-2.5">
              <BrandEmblem className="h-8 w-8 shrink-0" field={false} />
              <h2
                id="landing-footer-heading"
                className="font-[family-name:var(--font-sans)] text-[14px] font-semibold tracking-[0.16em] uppercase"
              >
                {copy.nav.brand}
              </h2>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[var(--muted)]">
              {copy.foot.tagline}
            </p>
            <p className="mt-4 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
              {copy.foot.kicker}
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-2">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] text-[var(--muted)] uppercase">
              {copy.foot.explore}
            </p>
            <ul className="mt-4 flex list-none flex-col gap-2.5 p-0 text-[14px]">
              {links.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-[var(--ink)]/80 no-underline transition-colors hover:text-[var(--ink)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Delivery windows */}
          <div className="md:col-span-3">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] text-[var(--muted)] uppercase">
              {copy.foot.delivered}
            </p>
            <p className="mt-4 text-[13.5px] leading-relaxed text-[var(--muted)]">
              {copy.zones.join(' · ')}
            </p>
            <dl className="mt-4 space-y-1.5 font-[family-name:var(--font-mono)] text-[12px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">{copy.foot.morning}</dt>
                <dd className="m-0 text-[var(--ink)]">5:00 – 7:00 AM</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">{copy.foot.evening}</dt>
                <dd className="m-0 text-[var(--ink)]">4:00 – 6:00 PM</dd>
              </div>
            </dl>
          </div>

          {/* Contact */}
          <div className="md:col-span-3">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] text-[var(--muted)] uppercase">
              {copy.foot.talk}
            </p>
            <ul className="mt-4 flex list-none flex-col gap-2.5 p-0 text-[14px]">
              <li>
                <a
                  href={`tel:${PHONE.replace(/[^\d+]/g, '')}`}
                  className="font-[family-name:var(--font-mono)] text-[13.5px] text-[var(--ink)] no-underline hover:underline"
                >
                  {PHONE}
                </a>
              </li>
              <li>
                <a
                  href={WHATSAPP}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--ink)]/85 no-underline hover:underline"
                >
                  {copy.foot.whatsapp}
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@vaigaimilk.com"
                  className="text-[var(--ink)]/85 no-underline hover:underline"
                >
                  hello@vaigaimilk.com
                </a>
              </li>
            </ul>
            <p className="mt-4 text-[13px] leading-relaxed text-[var(--muted)]">
              {copy.foot.address}
              <br />
              {copy.foot.addressLine2}
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-[var(--line)] pt-6 font-[family-name:var(--font-mono)] text-[11px] text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <span>{copy.foot.rights}</span>
          <span>
            {copy.foot.place} · {copy.foot.gst}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
