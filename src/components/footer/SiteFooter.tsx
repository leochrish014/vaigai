'use client';

/**
 * The editorial farm footer.
 *
 * A cream plate after the dark pack: the oversized lockup is the last word,
 * and everything an early-morning customer needs — the anchors, the two crate
 * windows, the licence and the phone — sits under it in columns.
 */

import { BrandEmblem } from '@/components/brand/BrandEmblem';
import { useExperience } from '@/components/ExperienceProvider';

const LINKS = ['#flavors', '#shop', '#inside', '#range', '#b2b', '#faq'] as const;

const PHONE = '+91 98765 43210';
const WHATSAPP = 'https://wa.me/919876543210?text=Hi%20Vaigai%20Milk%20Farm%2C%20I%20would%20like%20to%20order';

export function SiteFooter() {
  const { copy } = useExperience();

  return (
    <footer className="farm-foot" aria-labelledby="foot-title">
      <div className="farm-foot__top">
        <div className="farm-foot__brand">
          <p className="farm-foot__kicker">{copy.foot.kicker}</p>
          <BrandEmblem className="farm-foot__mark" />
          <h2 id="foot-title" className="farm-foot__lockup">
            <span>Vaigai</span>
            <span>Milk Farm</span>
          </h2>
          <p className="farm-foot__tagline">{copy.foot.tagline}</p>
        </div>

        <div className="farm-foot__cols">
          <div className="farm-foot__col">
            <p className="farm-foot__head">{copy.foot.explore}</p>
            <ul>
              {LINKS.map((href, index) => (
                <li key={href}>
                  <a href={href}>{copy.foot.links[index]}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="farm-foot__col">
            <p className="farm-foot__head">{copy.foot.delivered}</p>
            <p className="farm-foot__zones">{copy.zones.join(' · ')}</p>
            <dl className="farm-foot__timings">
              <div>
                <dt>{copy.foot.morning}</dt>
                <dd>5:00 – 7:00 AM</dd>
              </div>
              <div>
                <dt>{copy.foot.evening}</dt>
                <dd>4:00 – 6:00 PM</dd>
              </div>
              <div>
                <dt>{copy.foot.orderBy}</dt>
                <dd>{copy.foot.orderByValue}</dd>
              </div>
            </dl>
            <p className="farm-foot__sub">{copy.foot.sub}</p>
          </div>

          <div className="farm-foot__col">
            <p className="farm-foot__head">{copy.foot.promise}</p>
            <ul className="farm-foot__badges">
              {copy.foot.badges.map((badge) => (
                <li key={badge.strong}>
                  <strong>{badge.strong}</strong>
                  <span>{badge.span}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="farm-foot__col">
            <p className="farm-foot__head">{copy.foot.talk}</p>
            <ul className="farm-foot__contact">
              <li>
                <a href={`tel:${PHONE.replace(/[^\d+]/g, '')}`}>{PHONE}</a>
              </li>
              <li>
                <a href={WHATSAPP} target="_blank" rel="noreferrer">
                  {copy.foot.whatsapp}
                </a>
              </li>
              <li>
                <a href="mailto:hello@vaigaimilk.com">hello@vaigaimilk.com</a>
              </li>
              <li>
                <a href="/admin">Farm OS Admin →</a>
              </li>
            </ul>
            <p className="farm-foot__address">
              {copy.foot.address}
              <br />
              {copy.foot.addressLine2}
            </p>
          </div>
        </div>
      </div>

      <div className="farm-foot__base">
        <span>{copy.foot.rights}</span>
        <span>{copy.foot.place}</span>
        <span>{copy.foot.gst}</span>
      </div>
    </footer>
  );
}

export default SiteFooter;
