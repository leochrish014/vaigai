'use client';

/**
 * Grounded Hero → Sculpted Pour Chamber → Morning Harvest liquid transition.
 *
 * Framed inside a deep forest-emerald studio chamber so luminous farm-fresh
 * milk has crisp contrast in BOTH Bright and Dark modes — bridging the Hero
 * ground seamlessly into Morning Harvest with zero white scroll flash.
 *
 * Driven by `useGSAP()` from `@gsap/react` + ScrollTrigger (`scrub: 0.65`,
 * GPU-only `force3D` transforms & opacity) with automatic context & canvas cleanup.
 */

import { useId, useRef } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';
import { themedColours } from '@/lib/colour';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type SplashPearl = {
  readonly speedX: number;
  readonly liftY: number;
  readonly radius: number;
  readonly delay: number;
};

const SPLASH_PEARLS: readonly SplashPearl[] = [
  { speedX: -36, liftY: 38, radius: 2.8, delay: 0.0 },
  { speedX: -23, liftY: 48, radius: 3.4, delay: 0.05 },
  { speedX: -12, liftY: 34, radius: 2.3, delay: 0.1 },
  { speedX: 12, liftY: 36, radius: 2.4, delay: 0.04 },
  { speedX: 24, liftY: 50, radius: 3.3, delay: 0.07 },
  { speedX: 37, liftY: 36, radius: 2.7, delay: 0.02 },
  { speedX: -44, liftY: 24, radius: 2.0, delay: 0.12 },
  { speedX: 45, liftY: 25, radius: 2.0, delay: 0.13 },
];

export function MilkPourTransition() {
  const { variant, theme, lang } = useExperience();
  const palette = themedColours(variant.colours, theme);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root) return;

      const width = 380;
      const height = 330;
      let ctx2d: CanvasRenderingContext2D | null = null;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx2d = canvas.getContext('2d');
        if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const paintSplash = (progress: number) => {
        if (!ctx2d) return;
        ctx2d.clearRect(0, 0, width, height);
        if (progress < 0.22) return;

        const burst = Math.min(1, Math.max(0, (progress - 0.22) / 0.7));
        const originX = 216;
        const originY = 272 - burst * 56;

        for (const pearl of SPLASH_PEARLS) {
          const local = Math.min(1, Math.max(0, (burst - pearl.delay) / (1 - pearl.delay)));
          if (local <= 0.01) continue;

          const easeOut = 1 - Math.pow(1 - local, 2);
          const arcY = 4 * local * (1 - local);
          const x = originX + pearl.speedX * easeOut;
          const y = originY - pearl.liftY * arcY + local * 6;
          const alpha = Math.sin(local * Math.PI) * 0.96;
          const r = pearl.radius * (0.72 + 0.34 * Math.sin(local * Math.PI));

          if (alpha <= 0.02 || r <= 0.4) continue;

          ctx2d.save();
          ctx2d.globalAlpha = alpha;
          ctx2d.fillStyle = 'rgba(4, 15, 9, 0.44)';
          ctx2d.beginPath();
          ctx2d.arc(x, y + 2, r * 1.18, 0, Math.PI * 2);
          ctx2d.fill();

          ctx2d.fillStyle = '#fffdf8';
          ctx2d.beginPath();
          ctx2d.arc(x, y, r, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }
      };

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const chamber = root.querySelector('.milk-pour__chamber');
        const bottle = root.querySelector('.milk-pour__vessel');
        const stream = root.querySelector('.milk-pour__stream');
        const specular = root.querySelector('.milk-pour__specular');
        const crown = root.querySelector('.milk-pour__crown');
        const bead1 = root.querySelector('.milk-pour__bead--1');
        const bead2 = root.querySelector('.milk-pour__bead--2');
        const fill = root.querySelector('.milk-pour__fill');
        const surface = root.querySelector('.milk-pour__surface');
        const ripple1 = root.querySelector('.milk-pour__ripple--1');
        const ripple2 = root.querySelector('.milk-pour__ripple--2');
        const labels = root.querySelectorAll('.milk-pour__caption');

        gsap.set(chamber, { y: 0, scale: 1, force3D: true });
        gsap.set(bottle, { svgOrigin: '160 76', rotation: -10, y: -2, force3D: true });
        gsap.set([stream, specular], { svgOrigin: '166 72', scaleY: 0.18, opacity: 0.35, force3D: true });
        gsap.set(crown, { svgOrigin: '216 268', scaleX: 0.4, scaleY: 0.25, opacity: 0, force3D: true });
        gsap.set([bead1, bead2], { svgOrigin: '214 114', y: 0, opacity: 0, scale: 0.72, force3D: true });
        gsap.set(fill, { svgOrigin: '216 290', scaleY: 0.22, force3D: true });
        gsap.set(surface, { svgOrigin: '216 274', y: 0, scaleX: 0.94, opacity: 0.96, force3D: true });
        gsap.set([ripple1, ripple2], { svgOrigin: '216 274', scaleX: 0.35, scaleY: 0.4, opacity: 0, force3D: true });
        gsap.set(labels, { opacity: 0.85, y: 0, force3D: true });

        const tl = gsap.timeline({
          defaults: { ease: 'none', force3D: true },
          scrollTrigger: {
            trigger: root,
            start: 'top 92%',
            end: 'bottom 22%',
            scrub: 0.55,
            onUpdate: (self) => paintSplash(self.progress),
          },
        });

        tl.to(bottle, { rotation: 15, y: 4, duration: 0.34, ease: 'power2.inOut' }, 0.02)
          .to(stream, { scaleY: 1, opacity: 1, duration: 0.34, ease: 'power2.out' }, 0.06)
          .to(specular, { scaleY: 1, opacity: 0.96, duration: 0.34, ease: 'power2.out' }, 0.08)
          .to(
            bead1,
            {
              keyframes: [
                { y: 18, opacity: 1, scale: 1.02, duration: 0.14 },
                { y: 120, opacity: 1, scale: 0.96, duration: 0.26 },
                { y: 144, opacity: 0, scale: 1.24, duration: 0.08 },
              ],
            },
            0.2,
          )
          .to(
            bead2,
            {
              keyframes: [
                { y: 16, opacity: 0.96, scale: 0.92, duration: 0.14 },
                { y: 110, opacity: 0.96, scale: 0.92, duration: 0.24 },
                { y: 132, opacity: 0, scale: 1.2, duration: 0.08 },
              ],
            },
            0.42,
          )
          .to(fill, { scaleY: 0.9, duration: 0.68, ease: 'power1.inOut' }, 0.18)
          .to(surface, { y: -62, scaleX: 1.03, opacity: 1, duration: 0.68, ease: 'power1.inOut' }, 0.18)
          .to(
            crown,
            {
              keyframes: [
                { y: -18, scaleX: 0.96, scaleY: 0.95, opacity: 0.92, duration: 0.22 },
                { y: -56, scaleX: 1.12, scaleY: 0.85, opacity: 0.8, duration: 0.32 },
                { y: -64, scaleX: 1.2, scaleY: 0.4, opacity: 0, duration: 0.18 },
              ],
            },
            0.24,
          )
          .to(
            ripple1,
            {
              keyframes: [
                { y: -22, scaleX: 0.86, scaleY: 0.88, opacity: 0.94, duration: 0.2 },
                { y: -48, scaleX: 1.38, scaleY: 1.12, opacity: 0, duration: 0.28 },
              ],
            },
            0.3,
          )
          .to(
            ripple2,
            {
              keyframes: [
                { y: -38, scaleX: 0.8, scaleY: 0.82, opacity: 0.88, duration: 0.18 },
                { y: -60, scaleX: 1.32, scaleY: 1.08, opacity: 0, duration: 0.24 },
              ],
            },
            0.48,
          )
          .to(labels, { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' }, 0.16)
          .to(bottle, { rotation: 6, y: 0, duration: 0.22, ease: 'power2.out' }, 0.78);
      });

      return () => {
        if (ctx2d) ctx2d.clearRect(0, 0, width, height);
      };
    },
    { scope: rootRef },
  );

  const style = {
    '--pour-ground': palette.ground,
    '--pour-accent': palette.accent,
  } as CSSProperties;

  const leftKicker = lang === 'ta' ? '04:10 AM · 4°C குளிர்விப்பு' : '04:10 AM · CHILLED TO 4°C';
  const rightKicker =
    lang === 'ta' ? 'பாட்டிலிலிருந்து கிளாஸுக்கு · மதுரை' : 'BOTTLE TO GLASS · MADURAI';

  return (
    <div id="milk-pour" ref={rootRef} className="milk-pour" style={style} aria-hidden="true">
      <div className="milk-pour__chamber">
        <div className="milk-pour__inner">
          <p className="milk-pour__caption milk-pour__caption--left">
            <i />
            <span>{leftKicker}</span>
          </p>

          <div className="milk-pour__stage">
            <svg
              className="milk-pour__svg"
              viewBox="0 0 380 330"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id={`mp-milk-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="36%" stopColor="#fffdf7" />
                  <stop offset="76%" stopColor="#f6ebd3" />
                  <stop offset="100%" stopColor="#dfd1b2" />
                </linearGradient>

                <linearGradient id={`mp-glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                  <stop offset="28%" stopColor="#ffffff" stopOpacity="0.09" />
                  <stop offset="76%" stopColor="#cfe3d6" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.28" />
                </linearGradient>

                <linearGradient id={`mp-sheen-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="72%" stopColor="#ffffff" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>

                <radialGradient id={`mp-studio-glow-${uid}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e6c478" stopOpacity="0.24" />
                  <stop offset="52%" stopColor="#2c754d" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#0f2b1d" stopOpacity="0" />
                </radialGradient>

                <clipPath id={`mp-glass-clip-${uid}`}>
                  <path d="M166 194 L175 282 Q177 292 216 292 Q255 292 257 282 L266 194 Z" />
                </clipPath>

                <filter id={`mp-shadow-${uid}`} x="-25%" y="-15%" width="150%" height="145%">
                  <feDropShadow
                    dx="0"
                    dy="5"
                    stdDeviation="5"
                    floodColor="#031109"
                    floodOpacity="0.52"
                  />
                </filter>
              </defs>

              <ellipse cx="196" cy="178" rx="138" ry="120" fill={`url(#mp-studio-glow-${uid})`} />

              <ellipse cx="216" cy="300" rx="68" ry="11" fill="rgba(2, 10, 6, 0.64)" />
              <ellipse
                cx="216"
                cy="299"
                rx="52"
                ry="6.5"
                fill="none"
                stroke="rgba(216, 187, 124, 0.34)"
                strokeWidth="1"
              />

              <g className="milk-pour__vessel" filter={`url(#mp-shadow-${uid})`}>
                <g transform="translate(160 76) rotate(56)">
                  <path
                    d="M-12 -4 L12 -4 L11 19 C11 28 27 34 27 52 L27 116 C27 125 20 130 12 130 L-12 130 C-20 130 -27 125 -27 116 L-27 52 C-27 34 -11 28 -11 19 Z"
                    fill={`url(#mp-glass-${uid})`}
                    stroke="rgba(247, 243, 232, 0.56)"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M-9 0 L9 0 L9 20 C9 29 22 36 22 53 L22 112 C22 119 17 124 10 124 L-10 124 C-17 124 -22 119 -22 112 L-22 53 C-22 36 -9 29 -9 20 Z"
                    fill={`url(#mp-milk-${uid})`}
                  />
                  <rect x="-23.5" y="62" width="47" height="25" rx="2" fill="#0d2619" />
                  <rect x="-23.5" y="62" width="47" height="2.4" fill="#d8b462" />
                  <rect x="-23.5" y="84.6" width="47" height="2.4" fill="#d8b462" />
                  <path
                    d="M0 68.5 C0 68.5 -4.4 73.8 -4.4 76.6 a4.4 4.4 0 0 0 8.8 0 C4.4 73.8 0 68.5 0 68.5 Z"
                    fill="#fffdf8"
                  />
                  <rect
                    x="-14"
                    y="-6"
                    width="28"
                    height="6.5"
                    rx="3.2"
                    fill="#ffffff"
                    fillOpacity="0.62"
                    stroke="rgba(247, 243, 232, 0.65)"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M-15 50 L-15 112"
                    stroke="#ffffff"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                </g>
              </g>

              <path
                className="milk-pour__stream"
                d="M158 70 C186 74, 204 104, 209 152 C212 190, 211 232, 211 272 L222 272 C223 230, 224 188, 221 147 C217 94, 197 66, 169 63 Z"
                fill={`url(#mp-milk-${uid})`}
                stroke="rgba(255, 255, 255, 0.55)"
                strokeWidth="0.9"
                filter={`url(#mp-shadow-${uid})`}
              />

              <path
                className="milk-pour__specular"
                d="M166 70 C189 76, 207 106, 212 152 C214 188, 214 228, 214 264 L217.5 264 C218 228, 218 188, 215.5 151 C211 103, 193 73, 170 68 Z"
                fill={`url(#mp-sheen-${uid})`}
              />

              <g className="milk-pour__bead milk-pour__bead--1" filter={`url(#mp-shadow-${uid})`}>
                <path
                  d="M216 106 C216 106, 208.5 117, 208.5 122 C208.5 126.2, 211.8 129.5, 216 129.5 C220.2 129.5, 223.5 126.2, 223.5 122 C223.5 117, 216 106, 216 106 Z"
                  fill="#ffffff"
                />
              </g>
              <g className="milk-pour__bead milk-pour__bead--2" filter={`url(#mp-shadow-${uid})`}>
                <path
                  d="M216 114 C216 114, 210 123, 210 127 C210 130.5, 212.7 133, 216 133 C219.3 133, 222 130.5, 222 127 C222 123, 216 114, 216 114 Z"
                  fill="#fffdf8"
                />
              </g>

              <g className="milk-pour__glass">
                <path
                  d="M162 190 L172 284 Q174 296 216 296 Q258 296 260 284 L270 190 Z"
                  fill={`url(#mp-glass-${uid})`}
                />

                <g clipPath={`url(#mp-glass-clip-${uid})`}>
                  <rect
                    className="milk-pour__fill"
                    x="160"
                    y="200"
                    width="112"
                    height="94"
                    fill={`url(#mp-milk-${uid})`}
                  />
                  <ellipse
                    className="milk-pour__surface"
                    cx="216"
                    cy="274"
                    rx="50"
                    ry="9"
                    fill="#ffffff"
                    stroke="rgba(216, 180, 98, 0.35)"
                    strokeWidth="1"
                  />
                </g>

                <path
                  className="milk-pour__crown"
                  d="M196 274 Q202 256 209 266 Q216 250 223 266 Q230 256 236 274"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="rgba(255, 253, 248, 0.24)"
                />

                <ellipse
                  className="milk-pour__ripple milk-pour__ripple--1"
                  cx="216"
                  cy="274"
                  rx="28"
                  ry="6.5"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  fill="rgba(255, 255, 255, 0.18)"
                />
                <ellipse
                  className="milk-pour__ripple milk-pour__ripple--2"
                  cx="216"
                  cy="274"
                  rx="40"
                  ry="8.5"
                  stroke="rgba(255, 250, 238, 0.88)"
                  strokeWidth="1.4"
                  fill="none"
                />

                <path
                  d="M162 190 L172 284 Q174 296 216 296 Q258 296 260 284 L270 190"
                  fill="none"
                  stroke="rgba(247, 243, 232, 0.56)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse
                  cx="216"
                  cy="190"
                  rx="54"
                  ry="9"
                  fill="none"
                  stroke="rgba(226, 190, 110, 0.78)"
                  strokeWidth="1.5"
                />
                <path
                  d="M175 206 L181 278"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.62"
                />
                <path
                  d="M256 208 L251 276"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.34"
                />
              </g>
            </svg>

            <canvas ref={canvasRef} className="milk-pour__canvas" />
          </div>

          <p className="milk-pour__caption milk-pour__caption--right">
            <span>{rightKicker}</span>
            <i />
          </p>
        </div>
      </div>
    </div>
  );
}

export default MilkPourTransition;
