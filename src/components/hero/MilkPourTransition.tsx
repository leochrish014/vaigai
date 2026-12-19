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

import { useEffect, useId, useRef } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useExperience } from '@/components/ExperienceProvider';
import { themedColours } from '@/lib/colour';
import { variantCopy } from '@/lib/i18n';
import type { VaigaiVariantId } from '@/data/vaigaiVariants';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type PourTint = {
  readonly stop0: string;
  readonly stop1: string;
  readonly stop2: string;
  readonly stop3: string;
  readonly surface: string;
  readonly pearl: string;
  readonly glow: string;
  readonly tiltMid: number;
};

const POUR_TINTS: Record<VaigaiVariantId, PourTint> = {
  'a2-milk': {
    stop0: '#ffffff',
    stop1: '#fffdf7',
    stop2: '#f4ead4',
    stop3: '#ded0b2',
    surface: '#fffdf9',
    pearl: '#fffdf8',
    glow: '#e6c478',
    tiltMid: 22,
  },
  'badam-milk': {
    stop0: '#fff5d6',
    stop1: '#f5d27a',
    stop2: '#dfa43d',
    stop3: '#b97b1c',
    surface: '#fce8ad',
    pearl: '#fae29e',
    glow: '#e0a53c',
    tiltMid: 22,
  },
  'rose-milk': {
    stop0: '#ffebf0',
    stop1: '#f8b7c8',
    stop2: '#e17a99',
    stop3: '#b94d70',
    surface: '#ffd7e2',
    pearl: '#ffc9d8',
    glow: '#df7897',
    tiltMid: 22,
  },
  'farm-curd': {
    stop0: '#fffdf8',
    stop1: '#f7f0e2',
    stop2: '#e7d9bf',
    stop3: '#ccb999',
    surface: '#fbf6ec',
    pearl: '#f8f1e4',
    glow: '#c89b3c',
    tiltMid: 12,
  },
  'cow-ghee': {
    stop0: '#fff4c2',
    stop1: '#f4c84c',
    stop2: '#d5931c',
    stop3: '#9e6208',
    surface: '#ffe694',
    pearl: '#ffdf7e',
    glow: '#d89c28',
    tiltMid: 18,
  },
  'fresh-butter': {
    stop0: '#fff9df',
    stop1: '#f8e29a',
    stop2: '#e4be58',
    stop3: '#bd922a',
    surface: '#fdf0be',
    pearl: '#faeaad',
    glow: '#d8b454',
    tiltMid: 14,
  },
  'fresh-carton': {
    stop0: '#ffffff',
    stop1: '#fffdf7',
    stop2: '#f4ead4',
    stop3: '#ded0b2',
    surface: '#fffdf9',
    pearl: '#fffdf8',
    glow: '#c89b3c',
    tiltMid: 20,
  },
};

type SplashPearl = {
  readonly speedX: number;
  readonly liftY: number;
  readonly radius: number;
  readonly delay: number;
};

const SPLASH_PEARLS: readonly SplashPearl[] = [
  { speedX: -32, liftY: 32, radius: 2.5, delay: 0.0 },
  { speedX: -18, liftY: 42, radius: 3.0, delay: 0.05 },
  { speedX: 14, liftY: 34, radius: 2.3, delay: 0.04 },
  { speedX: 28, liftY: 44, radius: 2.9, delay: 0.07 },
  { speedX: -38, liftY: 20, radius: 1.9, delay: 0.12 },
  { speedX: 38, liftY: 22, radius: 1.9, delay: 0.13 },
];

export function MilkPourTransition() {
  const { variant, theme, lang } = useExperience();
  const palette = themedColours(variant.colours, theme);
  const tint = POUR_TINTS[variant.id] ?? POUR_TINTS['a2-milk'];
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tintRef = useRef<PourTint>(tint);

  useEffect(() => {
    tintRef.current = tint;
  }, [tint]);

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
        if (progress < 0.24) return;

        const burst = Math.min(1, Math.max(0, (progress - 0.24) / 0.68));
        const originX = 224;
        const originY = 272 - burst * 54;
        const pearlColor = tintRef.current.pearl;

        for (const pearl of SPLASH_PEARLS) {
          const local = Math.min(1, Math.max(0, (burst - pearl.delay) / (1 - pearl.delay)));
          if (local <= 0.01) continue;

          const easeOut = 1 - Math.pow(1 - local, 2);
          const arcY = 4 * local * (1 - local);
          const x = originX + pearl.speedX * easeOut;
          const y = originY - pearl.liftY * arcY + local * 6;
          const alpha = Math.sin(local * Math.PI) * 0.92;
          const r = pearl.radius * (0.72 + 0.32 * Math.sin(local * Math.PI));

          if (alpha <= 0.02 || r <= 0.4) continue;

          ctx2d.save();
          ctx2d.globalAlpha = alpha;
          ctx2d.fillStyle = 'rgba(4, 15, 9, 0.4)';
          ctx2d.beginPath();
          ctx2d.arc(x, y + 2, r * 1.15, 0, Math.PI * 2);
          ctx2d.fill();

          ctx2d.fillStyle = pearlColor;
          ctx2d.beginPath();
          ctx2d.arc(x, y, r, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }
      };

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const chamber = root.querySelector('.milk-pour__chamber');
        const product = root.querySelector('.milk-pour__product');
        const stream = root.querySelector('.milk-pour__stream');
        const specular = root.querySelector('.milk-pour__specular');
        const fill = root.querySelector('.milk-pour__fill');
        const surface = root.querySelector('.milk-pour__surface');
        const ripple1 = root.querySelector('.milk-pour__ripple--1');
        const ripple2 = root.querySelector('.milk-pour__ripple--2');
        const labels = root.querySelectorAll('.milk-pour__caption');

        const midTilt = tintRef.current.tiltMid;

        // Clean Apple-minimal GPU-only depth settle on entry (no opacity-0 flash).
        if (chamber) {
          gsap.fromTo(
            chamber,
            { y: 14, scale: 0.985, opacity: 0.94, force3D: true },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              ease: 'power3.out',
              immediateRender: false,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: root,
                start: 'top 92%',
                once: true,
              },
            },
          );
        }

        gsap.set(product, { rotation: -6, y: -4, x: 0, force3D: true });
        gsap.set([stream, specular], { svgOrigin: '198 112', scaleY: 0.14, opacity: 0.25, force3D: true });
        gsap.set(fill, { svgOrigin: '224 290', scaleY: 0.2, force3D: true });
        gsap.set(surface, { svgOrigin: '224 274', y: 0, scaleX: 0.94, opacity: 0.96, force3D: true });
        gsap.set([ripple1, ripple2], { svgOrigin: '224 274', scaleX: 0.35, scaleY: 0.4, opacity: 0, force3D: true });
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

        tl.to(product, { rotation: midTilt, y: 4, x: 6, duration: 0.34, ease: 'power2.inOut' }, 0.02)
          .to(stream, { scaleY: 1, opacity: 0.98, duration: 0.34, ease: 'power2.out' }, 0.08)
          .to(specular, { scaleY: 1, opacity: 0.9, duration: 0.34, ease: 'power2.out' }, 0.1)
          .to(fill, { scaleY: 0.9, duration: 0.66, ease: 'power1.inOut' }, 0.18)
          .to(surface, { y: -62, scaleX: 1.03, opacity: 1, duration: 0.66, ease: 'power1.inOut' }, 0.18)
          .to(
            ripple1,
            {
              keyframes: [
                { y: -22, scaleX: 0.86, scaleY: 0.88, opacity: 0.9, duration: 0.2 },
                { y: -48, scaleX: 1.36, scaleY: 1.1, opacity: 0, duration: 0.28 },
              ],
            },
            0.3,
          )
          .to(
            ripple2,
            {
              keyframes: [
                { y: -38, scaleX: 0.8, scaleY: 0.82, opacity: 0.84, duration: 0.18 },
                { y: -60, scaleX: 1.3, scaleY: 1.06, opacity: 0, duration: 0.24 },
              ],
            },
            0.48,
          )
          .to(labels, { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' }, 0.16)
          .to(product, { rotation: 4, y: 0, x: 0, duration: 0.22, ease: 'power2.out' }, 0.78);
      });

      return () => {
        if (ctx2d) ctx2d.clearRect(0, 0, width, height);
      };
    },
    { scope: rootRef, dependencies: [variant.id], revertOnUpdate: true },
  );

  const style = {
    '--pour-ground': palette.ground,
    '--pour-accent': palette.accent,
  } as CSSProperties;

  const productCopy = variantCopy(variant, lang);
  const leftKicker = lang === 'ta' ? '04:10 AM · 4°C குளிர்விப்பு' : '04:10 AM · CHILLED TO 4°C';
  const rightKicker =
    lang === 'ta'
      ? `${productCopy.shortName} · மதுரை`
      : `${productCopy.name.toUpperCase()} · MADURAI`;

  return (
    <div id="milk-pour" ref={rootRef} className="milk-pour" style={style} aria-hidden="true">
      <div className="milk-pour__chamber">
        <div className="milk-pour__inner">
          <p className="milk-pour__caption milk-pour__caption--left">
            <i />
            <span>{leftKicker}</span>
          </p>

          <div className="milk-pour__stage" data-variant={variant.id}>
            {/* Real studio SKU product visual (bottle / clay pot / bilona jar) */}
            <div className="milk-pour__product" data-motif={variant.motif}>
              <img
                src={variant.cutoutImage}
                alt=""
                width={variant.cutoutWidth}
                height={variant.cutoutHeight}
                decoding="async"
                style={{ filter: variant.cardFilter }}
              />
            </div>

            <svg
              className="milk-pour__svg"
              viewBox="0 0 380 330"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id={`mp-milk-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={tint.stop0} />
                  <stop offset="36%" stopColor={tint.stop1} />
                  <stop offset="76%" stopColor={tint.stop2} />
                  <stop offset="100%" stopColor={tint.stop3} />
                </linearGradient>

                <linearGradient id={`mp-glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                  <stop offset="28%" stopColor="#ffffff" stopOpacity="0.08" />
                  <stop offset="76%" stopColor="#cfe3d6" stopOpacity="0.11" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.26" />
                </linearGradient>

                <linearGradient id={`mp-sheen-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="72%" stopColor={tint.stop0} stopOpacity="0.62" />
                  <stop offset="100%" stopColor={tint.stop0} stopOpacity="0" />
                </linearGradient>

                <radialGradient id={`mp-studio-glow-${uid}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={tint.glow} stopOpacity="0.22" />
                  <stop offset="52%" stopColor="#2c754d" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0f2b1d" stopOpacity="0" />
                </radialGradient>

                <clipPath id={`mp-glass-clip-${uid}`}>
                  <path d="M174 194 L183 282 Q185 292 224 292 Q263 292 265 282 L274 194 Z" />
                </clipPath>
              </defs>

              <ellipse cx="196" cy="182" rx="138" ry="118" fill={`url(#mp-studio-glow-${uid})`} />

              <ellipse cx="224" cy="300" rx="68" ry="11" fill="rgba(2, 10, 6, 0.62)" />
              <ellipse
                cx="224"
                cy="299"
                rx="52"
                ry="6.5"
                fill="none"
                stroke="rgba(216, 187, 124, 0.34)"
                strokeWidth="1"
              />

              <path
                className="milk-pour__stream"
                d="M192 110 C208 118, 218 144, 219 182 C220 212, 220 242, 220 272 L229 272 C230 240, 230 210, 229 178 C227 136, 216 112, 200 105 Z"
                fill={`url(#mp-milk-${uid})`}
                stroke="rgba(255, 255, 255, 0.42)"
                strokeWidth="0.8"
              />

              <path
                className="milk-pour__specular"
                d="M197 112 C210 120, 220 146, 222 182 C223 210, 223 238, 223 264 L226 264 C226 238, 226 210, 225 181 C223 142, 213 118, 200 110 Z"
                fill={`url(#mp-sheen-${uid})`}
              />

              <g className="milk-pour__glass">
                <path
                  d="M170 190 L180 284 Q182 296 224 296 Q266 296 268 284 L278 190 Z"
                  fill={`url(#mp-glass-${uid})`}
                />

                <g clipPath={`url(#mp-glass-clip-${uid})`}>
                  <rect
                    className="milk-pour__fill"
                    x="168"
                    y="200"
                    width="112"
                    height="94"
                    fill={`url(#mp-milk-${uid})`}
                  />
                  <ellipse
                    className="milk-pour__surface"
                    cx="224"
                    cy="274"
                    rx="50"
                    ry="9"
                    fill={tint.surface}
                    stroke="rgba(216, 180, 98, 0.35)"
                    strokeWidth="1"
                  />
                </g>

                <ellipse
                  className="milk-pour__ripple milk-pour__ripple--1"
                  cx="224"
                  cy="274"
                  rx="28"
                  ry="6.5"
                  stroke={tint.surface}
                  strokeWidth="2"
                  fill="rgba(255, 255, 255, 0.14)"
                />
                <ellipse
                  className="milk-pour__ripple milk-pour__ripple--2"
                  cx="224"
                  cy="274"
                  rx="40"
                  ry="8.5"
                  stroke={tint.pearl}
                  strokeWidth="1.3"
                  fill="none"
                />

                <path
                  d="M170 190 L180 284 Q182 296 224 296 Q266 296 268 284 L278 190"
                  fill="none"
                  stroke="rgba(247, 243, 232, 0.56)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse
                  cx="224"
                  cy="190"
                  rx="54"
                  ry="9"
                  fill="none"
                  stroke="rgba(226, 190, 110, 0.78)"
                  strokeWidth="1.5"
                />
                <path
                  d="M183 206 L189 278"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  opacity="0.58"
                />
                <path
                  d="M264 208 L259 276"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.32"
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
