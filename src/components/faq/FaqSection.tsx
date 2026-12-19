'use client';

/**
 * The farm desk: six questions the phone actually gets.
 *
 * Lifted from the earlier static site, rewritten for the D2C/B2C split, and
 * built on native `<details>` so it costs no JavaScript and cannot compete with
 * the scroll choreography above it. The right column carries the delivery map
 * and the two ways to reach the farm.
 */

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const PHONE = '+91 98765 43210';
const WHATSAPP = 'https://wa.me/919876543210?text=Hi%20Vaigai%20Milk%20Farm%2C%20I%20have%20a%20question';

export function FaqSection() {
  const { copy } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.faq-card');
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { y: 12, scale: 0.992, force3D: true },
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

  return (
    <section id="faq" ref={sectionRef} className="faq" aria-labelledby="faq-title">
      <div className="faq-head">
        <p className="faq-eyebrow">{copy.faq.eyebrow}</p>
        <h2 id="faq-title" className="faq-title">
          <span>{copy.faq.titleA}</span>
          <span>{copy.faq.titleB}</span>
        </h2>
        <p className="faq-lead">{copy.faq.lead}</p>
      </div>

      <div className="faq-body">
        <div className="faq-list">
          {copy.faq.items.map((item, index) => (
            <details className="faq-item" name="vaigai-faq" key={item.q} open={index === 0}>
              <summary>
                <span className="faq-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="faq-q">{item.q}</span>
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <p className="faq-a">{item.a}</p>
            </details>
          ))}
        </div>

        <aside className="faq-aside" aria-label={copy.faq.aside}>
          <div className="faq-card">
            <p className="faq-card__head">{copy.faq.onRoute}</p>
            <ul className="faq-zones">
              {copy.zones.map((zone) => (
                <li key={zone}>{zone}</li>
              ))}
            </ul>
            <p className="faq-card__note">{copy.faq.routeNote}</p>
          </div>

          <div className="faq-card faq-card--quiet">
            <p className="faq-card__head">{copy.faq.makes}</p>
            <p className="faq-occasions">{copy.faq.occasions.join(' · ')}</p>
          </div>

          <div className="faq-card faq-card--talk">
            <p className="faq-card__head">{copy.faq.askPerson}</p>
            <a className="faq-call" href={`tel:${PHONE.replace(/[^\d+]/g, '')}`}>
              {PHONE}
            </a>
            <a className="faq-wa" href={WHATSAPP} target="_blank" rel="noreferrer">
              {copy.faq.whatsapp}
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default FaqSection;
