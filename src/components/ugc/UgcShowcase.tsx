'use client';

/**
 * Section 6 — "Madurai morning proof".
 *
 * Distinct asymmetric editorial split (contrasting cleanly with the widescreen
 * studio range film in `#lineup`): left column pairs calm sunrise route metrics
 * with direct ordering CTA; right column frames the unscripted 05:30 AM film
 * via the lazy, viewport-aware `CineFilm` engine (`preload="metadata"`).
 */

import { useState } from 'react';
import { CineFilm } from '@/components/showcase/CineFilm';
import { useExperience } from '@/components/ExperienceProvider';

export function UgcShowcase() {
  const { copy, lang } = useExperience();
  const [playing, setPlaying] = useState(false);

  const metrics =
    lang === 'ta'
      ? [
          { value: '04:10', label: 'காலை அறுவடை' },
          { value: '4°C', label: 'குளிர் முத்திரை' },
          { value: '05:30', label: 'மதுரை வாசலில்' },
        ]
      : [
          { value: '04:10', label: 'AM Harvest' },
          { value: '4°C', label: 'Cold Seal' },
          { value: '05:30', label: 'AM Doorstep' },
        ];

  return (
    <section id="table" className="ugc ugc--editorial" aria-labelledby="ugc-title">
      <div className="ugc-split">
        <div className="ugc-editorial-copy">
          <p className="ugc-eyebrow">
            <span className="ugc-rec" aria-hidden="true" />
            {copy.ugc.eyebrow}
            <i aria-hidden="true">·</i>
            <span className="ugc-eyebrow__meta">{copy.ugc.kicker}</span>
          </p>

          <h2 id="ugc-title" className="ugc-title">
            {copy.ugc.titleA}
            <em>{copy.ugc.titleB}</em>
          </h2>

          <p className="ugc-lead">{copy.ugc.lead}</p>

          <dl className="ugc-proof-grid">
            {metrics.map((item) => (
              <div key={item.value} className="ugc-proof-item">
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>

          <a className="ugc-cta" href="#shop">
            {copy.ugc.cta}
            <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="ugc-stage">
          <figure className="ugc-frame" data-on={playing ? 'true' : undefined}>
            <CineFilm
              src="/videos/vaigai-ugc-slowmo.mp4"
              poster="/assets/images/ugc-poster.webp"
              maxLoops={2}
              className="ugc-video"
              onPlayingChange={setPlaying}
            />
            <span className="ugc-grade" aria-hidden="true" />
          </figure>
        </div>
      </div>
    </section>
  );
}

export default UgcShowcase;
