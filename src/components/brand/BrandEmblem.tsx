/**
 * The Vaigai bottle emblem, as vector.
 *
 * Two green leaves rise into a V behind a glass bottle standing on a field:
 * the same mark printed on the bottle in the photography, so the bar and the
 * product read as one brand. Gradient ids are per-instance (`useId`) because
 * the mark appears in the nav, the mobile sheet and the footer on one page.
 */

import { useId } from 'react';

export type BrandEmblemProps = {
  className?: string;
  /** Draw the grass plate under the bottle. Off for tiny lockups. */
  field?: boolean;
};

export function BrandEmblem({ className, field = true }: BrandEmblemProps) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');
  const left = `vl-${uid}`;
  const right = `vr-${uid}`;
  const glass = `vg-${uid}`;
  const grass = `vh-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 64 62"
      role="img"
      aria-label="Vaigai Milk Farm bottle mark"
      focusable="false"
    >
      <defs>
        <linearGradient id={left} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c3f58a" />
          <stop offset=".5" stopColor="#3cb54a" />
          <stop offset="1" stopColor="#1b8a3c" />
        </linearGradient>
        <linearGradient id={right} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34b85a" />
          <stop offset=".55" stopColor="#0e6b3a" />
          <stop offset="1" stopColor="#073a22" />
        </linearGradient>
        <linearGradient id={glass} x1="0" x2="1">
          <stop offset="0" stopColor="#cfe3da" />
          <stop offset=".3" stopColor="#ffffff" />
          <stop offset=".75" stopColor="#f1f8f4" />
          <stop offset="1" stopColor="#a9c8ba" />
        </linearGradient>
        <linearGradient id={grass} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7bdc6e" />
          <stop offset="1" stopColor="#1b8a3c" />
        </linearGradient>
      </defs>

      <path d="M3 10C19 6 33 18 33 52C12 49 1 30 3 10Z" fill={`url(#${left})`} />
      <path d="M61 10C45 6 31 18 31 52C52 49 63 30 61 10Z" fill={`url(#${right})`} />
      <path
        d="M6 13C19 14 28 24 30 44"
        stroke="#ffffff"
        strokeOpacity=".5"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      <rect x="28" y="8" width="8" height="5.5" rx="1.6" fill="#0e6b3a" />
      <rect x="28" y="8" width="8" height="1.6" rx=".8" fill="#ffffff" opacity=".35" />
      <path
        d="M28.6 13.5H35.4V19C35.4 21.2 41.5 22.2 41.5 29V50C41.5 52.5 39.8 54 37.5 54H26.5C24.2 54 22.5 52.5 22.5 50V29C22.5 22.2 28.6 21.2 28.6 19Z"
        fill={`url(#${glass})`}
        stroke="#0a4d2b"
        strokeOpacity=".3"
        strokeWidth=".6"
      />
      <rect x="22.5" y="33" width="19" height="11" fill="#1d8a45" />
      <path
        d="M32 35.2C32 35.2 29.5 38.2 29.5 39.8a2.5 2.5 0 0 0 5 0C34.5 38.2 32 35.2 32 35.2Z"
        fill="#ffffff"
      />
      <path d="M25.4 26V49" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity=".7" />

      {field ? (
        <>
          <path d="M0 52C12 46 22 50 32 52C44 54 54 48 64 51V62H0Z" fill={`url(#${grass})`} />
          <path
            d="M0 57C14 53 26 57 38 56C48 55 56 53 64 55V62H0Z"
            fill="#0e6b3a"
            opacity=".9"
          />
        </>
      ) : null}
    </svg>
  );
}

export function ConciergeEmblem({ className }: { className?: string }) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');
  const ring = `cr-${uid}`;
  const leaf = `cl-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Vaigai AI Concierge mark"
      focusable="false"
    >
      <defs>
        <linearGradient id={ring} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6df87" />
          <stop offset="0.5" stopColor="#e3b341" />
          <stop offset="1" stopColor="#9d7315" />
        </linearGradient>
        <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c3f58a" />
          <stop offset="1" stopColor="#1b8a3c" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="#0d2a1c" stroke={`url(#${ring})`} strokeWidth="2.2" />
      <circle
        cx="32"
        cy="32"
        r="24"
        fill="none"
        stroke="#e3b341"
        strokeOpacity="0.34"
        strokeWidth="1"
        strokeDasharray="6 4"
      />
      <path d="M14 19C24 16 32 24 32 46C19 44 12 31 14 19Z" fill={`url(#${leaf})`} />
      <path d="M50 19C40 16 32 24 32 46C45 44 52 31 50 19Z" fill="#2f8f4e" />
      <path
        d="M32 21C32 21 26.5 29.5 26.5 34.5a5.5 5.5 0 0 0 11 0C37.5 29.5 32 21 32 21Z"
        fill="#faf9f5"
      />
      <path
        d="M47 13l1.6 3.8L52.4 18.4l-3.8 1.6L47 23.8l-1.6-3.8-3.8-1.6 3.8-1.6Z"
        fill={`url(#${ring})`}
      />
    </svg>
  );
}

export default BrandEmblem;
