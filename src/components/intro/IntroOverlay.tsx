'use client';

/**
 * Lightweight opening intro sequence on initial session load.
 *
 * Uses the optimized 1.3 MB `/videos/vaigai-intro.mp4` clip already inside
 * `public/videos/`, plays `autoPlay muted playsInline` (~3.2s total), provides
 * a minimal "Skip" button (plus Escape/Space/wheel/swipe exit), and fades
 * smoothly into the Hero without blocking or flashing.
 *
 * Session-gated via `sessionStorage` (`vaigai-intro-seen`) + the head boot
 * script in `app/layout.tsx` (`html[data-intro='skip']`) so returning visits
 * never flash or download the intro clip.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { hasSeenIntro, markIntroSeen } from '@/lib/intro';
import { useExperience } from '@/components/ExperienceProvider';

/** Crisp ~3.04s total cadence (<= 3.5s cap: 2.2s film + 0.38s stamp + 0.46s cross-fade). */
const HOLD_MS = 2200;
const STAMP_MS = 380;
const FADE_MS = 460;
const INTRO_SRC = '/videos/vaigai-intro-v2.mp4';

type Phase = 'video' | 'stamp' | 'done';

export type IntroOverlayProps = {
  /** Stamp has landed: the page is usable and the overlay may fade. */
  onFinish: () => void;
  /** The plate has faded: safe to unmount. */
  onGone?: () => void;
};

export function IntroOverlay({ onFinish, onGone }: IntroOverlayProps) {
  const { copy } = useExperience();
  const [phase, setPhase] = useState<Phase>('video');
  const [videoReady, setVideoReady] = useState(false);
  const finishedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lockRef = useRef<{ root: string; body: string } | null>(null);

  const seenOnMount = useRef<boolean | null>(null);
  if (seenOnMount.current === null) {
    seenOnMount.current = typeof window !== 'undefined' ? hasSeenIntro() : false;
  }

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase((current) => (current === 'video' ? 'stamp' : current));
  }, []);

  const dismissNow = useCallback(() => {
    finishedRef.current = true;
    setPhase('done');
  }, []);

  /** Restore scroll safely; idempotent. */
  const releaseScroll = useCallback(() => {
    const saved = lockRef.current;
    if (!saved) return;
    lockRef.current = null;
    document.body.classList.remove('intro-locked');
    document.documentElement.style.overflow = saved.root;
    document.body.style.overflow = saved.body;
  }, []);

  useEffect(() => {
    if (seenOnMount.current || prefersReducedMotion()) {
      document.documentElement.dataset.intro = 'skip';
      onFinish();
      onGone?.();
      return;
    }

    document.documentElement.dataset.intro = 'active';
    markIntroSeen();

    const root = document.documentElement;
    const body = document.body;
    lockRef.current = { root: root.style.overflow, body: body.style.overflow };

    body.classList.add('intro-locked');
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    let touchStartY = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === ' ') dismissNow();
    };
    const onWheel = () => dismissNow();
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY ?? touchStartY;
      if (Math.abs(y - touchStartY) > 28) dismissNow();
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true, once: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      releaseScroll();
    };
  }, [dismissNow, onFinish, onGone, releaseScroll]);

  /* Hard ceiling so slow connections never stall entry into the Hero. */
  useEffect(() => {
    if (seenOnMount.current || prefersReducedMotion()) return;
    const timer = window.setTimeout(finish, HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [finish]);

  /* Attach and play the lightweight clip strictly on first-visit active sessions. */
  useEffect(() => {
    if (seenOnMount.current || prefersReducedMotion()) return;
    const video = videoRef.current;
    if (!video) return;

    let retryTimer = 0;
    let disposed = false;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    if (!video.getAttribute('src')) {
      video.preload = 'metadata';
      video.src = INTRO_SRC;
    }

    const markReady = () => {
      if (!disposed) setVideoReady(true);
    };

    const attempt = () => {
      if (disposed) return;
      video.muted = true;
      const result = video.play();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          if (disposed || retryTimer) return;
          retryTimer = window.setTimeout(() => {
            retryTimer = 0;
            if (!disposed && video.paused && document.visibilityState === 'visible') attempt();
          }, 240);
        });
      }
    };

    attempt();
    video.addEventListener('playing', markReady);
    video.addEventListener('loadeddata', markReady);
    video.addEventListener('canplay', attempt);
    video.addEventListener('loadeddata', attempt);
    return () => {
      disposed = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      video.removeEventListener('playing', markReady);
      video.removeEventListener('loadeddata', markReady);
      video.removeEventListener('canplay', attempt);
      video.removeEventListener('loadeddata', attempt);
      video.pause();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'stamp') return;
    if (seenOnMount.current || prefersReducedMotion()) {
      setPhase('done');
      return;
    }
    const timer = window.setTimeout(() => setPhase('done'), STAMP_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    releaseScroll();
    // Release the emerald boot veil immediately so the cross-fade reveals the
    // settled Hero underneath with zero white/cream flash.
    delete document.documentElement.dataset.intro;
    const handOver = window.setTimeout(() => onFinish(), 24);
    const gone = window.setTimeout(() => {
      document.documentElement.dataset.intro = 'skip';
      onGone?.();
    }, FADE_MS);
    return () => {
      window.clearTimeout(handOver);
      window.clearTimeout(gone);
    };
  }, [phase, onFinish, onGone, releaseScroll]);

  return (
    <div
      className="intro"
      id="intro"
      data-phase={phase}
      data-ready={videoReady ? 'true' : undefined}
      role="dialog"
      aria-label="Vaigai Milk Farm opening film"
    >
      <video
        ref={videoRef}
        className="intro-video"
        autoPlay
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        onEnded={finish}
        onError={finish}
        aria-hidden="true"
      />

      <span className="intro-veil" aria-hidden="true" />

      <button type="button" className="intro-skip" onClick={dismissNow}>
        {copy.intro.skip}
      </button>

      <div className="intro-stamp" aria-live="polite">
        <span className="intro-rule" aria-hidden="true" />
        <p className="intro-word">{copy.intro.word}</p>
        <p className="intro-sub">{copy.intro.sub}</p>
        <span className="intro-rule" aria-hidden="true" />
      </div>

      <span className="intro-progress" aria-hidden="true">
        <i />
      </span>
    </div>
  );
}

export default IntroOverlay;
