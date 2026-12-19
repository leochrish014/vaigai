'use client';

/**
 * The crisp milk splash between flavours.
 *
 * 18 stills are keyed from `raw-videos/video_1.mp4` into
 * `/frames/splash-raw/`, feathered so the alpha reads smoothly at full-bleed
 * size. The component plays them on a requestAnimationFrame clock (no React
 * render per frame) and is decorative only.
 *
 * Each variant motif presents the burst differently — a drop ripple for A2
 * milk, a warm almond-saffron glow for badam, a soft rose-petal tint for rose,
 * an earthen pot glow for curd, and a rich golden sheen for ghee — so the
 * splash always matches the active flavour instead of repeating identically.
 */

import { useEffect, useRef } from 'react';
import { SPLASH_SEQUENCE, splashPath } from '@/data/vaigaiVariants';
import type { MotifKind } from '@/data/vaigaiVariants';

const PLAY_MS = 620;
const HOLD_MS = 160;

export type SplashBurstProps = {
  /** Change this to replay; the active flavour index is enough. */
  trigger: string | number;
  /** Do not fire before the intro has handed over. */
  playing?: boolean;
  className?: string;
  /** The active variant's motif, used to tint and style the burst. */
  motif?: MotifKind;
  /** Autoplay swaps use a quieter burst than a deliberate selection. */
  soft?: boolean;
};

const MOTIF_TINT: Record<MotifKind, string> = {
  drop: '#2f6b4f',
  almond: '#d4881f',
  petal: '#b32543',
  curd: '#a95534',
  ghee: '#a86a12',
};

export function SplashBurst({
  trigger,
  playing = true,
  className = '',
  motif = 'drop',
  soft = false,
}: SplashBurstProps) {
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);

  useEffect(() => {
    if (playing) return;
    const host = hostRef.current;
    if (host) host.dataset.play = 'false';
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const host = hostRef.current;
    const image = imageRef.current;
    if (!host || !image) return;

    // Apply the variant-matched tint to the host so the burst reads as part of
    // the active flavour's identity, not a generic overlay.
    host.style.setProperty('--splash-tint', MOTIF_TINT[motif] ?? MOTIF_TINT.drop);

    // Warm the run in the background — the first few frames now, the rest when
    // the browser is idle — so the first flavour change is instant without
    // spending 2 MB against the hero's own paint.
    if (framesRef.current.length === 0) {
      const images = Array.from({ length: SPLASH_SEQUENCE.totalFrames }, () => {
        const preload = new Image();
        preload.decoding = 'async';
        return preload;
      });
      framesRef.current = images;

      const loadFrom = (from: number, to: number) => {
        for (let index = from; index < to; index += 1) {
          const preload = images[index];
          if (preload && !preload.src) preload.src = splashPath(index);
        }
      };

      const eager = Math.min(9, images.length);
      loadFrom(0, eager);
      if (eager < images.length) {
        if (window.requestIdleCallback) {
          window.requestIdleCallback(() => loadFrom(eager, images.length), { timeout: 2600 });
        } else {
          window.setTimeout(() => loadFrom(eager, images.length), 1800);
        }
      }
    }

    host.dataset.play = 'true';
    const started = performance.now();
    let raf = 0;
    let shown = -1;

    /** True once the still at `index` has finished decoding into pixels. */
    const ready = (index: number): boolean => {
      const frame = framesRef.current[index];
      return Boolean(frame && frame.complete && frame.naturalWidth > 0);
    };

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / PLAY_MS);
      const target = Math.min(
        SPLASH_SEQUENCE.totalFrames - 1,
        Math.floor(progress * SPLASH_SEQUENCE.totalFrames),
      );

      // Advance only to the newest still that has actually decoded. If the run
      // is a frame or two behind, hold the last painted frame instead of
      // swapping in a not-yet-ready tile — the one thing that makes a splash
      // read as a broken or blocky frame.
      let next = shown;
      for (let index = target; index >= Math.max(0, shown); index -= 1) {
        if (index === shown || ready(index)) {
          next = index;
          break;
        }
      }

      if (next !== shown) {
        shown = next;
        const frame = framesRef.current[next];
        image.src = frame && frame.src ? frame.src : splashPath(next);
      }

      if (progress < 1) raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    const hide = window.setTimeout(() => {
      if (host) host.dataset.play = 'false';
    }, PLAY_MS + HOLD_MS);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(hide);
    };
  }, [playing, trigger, motif]);

  return (
    <span
      ref={hostRef}
      className={`splash-burst ${soft ? 'is-soft' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
      data-play="false"
      data-motif={motif}
      aria-hidden="true"
      style={{ '--splash-tint': MOTIF_TINT[motif] ?? MOTIF_TINT.drop } as React.CSSProperties}
    >
      <img
        ref={imageRef}
        src={splashPath(0)}
        alt=""
        width={SPLASH_SEQUENCE.width}
        height={SPLASH_SEQUENCE.height}
        decoding="async"
        onError={(event) => {
          event.currentTarget.style.visibility = 'hidden';
        }}
      />
    </span>
  );
}

export default SplashBurst;
