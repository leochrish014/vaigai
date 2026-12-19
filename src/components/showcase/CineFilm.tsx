'use client';

/**
 * One cinematic clip, loaded and played smoothly with strict `preload="metadata"`,
 * viewport-aware play/pause, and capped loop playback (zero background polling).
 */

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

export type CineFilmProps = {
  src: string;
  poster?: string;
  /** CSS class for the <video> (the frame owns positioning). */
  className?: string;
  /** Playback rate. Default 1 keeps hardware decode smooth. */
  rate?: number;
  /** Cap consecutive loops per viewport visit so long visits never peg CPU/GPU. */
  maxLoops?: number;
  /** Fired when real playback starts or stops so the frame can brighten its grade. */
  onPlayingChange?: (playing: boolean) => void;
  /** Optional normalised playback progress [0..1] for syncing editorial captions. */
  onTimeProgress?: (progress: number) => void;
};

export function CineFilm({
  src,
  poster,
  className = 'cine-video',
  rate = 1,
  maxLoops = 2,
  onPlayingChange,
  onTimeProgress,
}: CineFilmProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playingRef = useRef(false);
  const notifyRef = useRef(onPlayingChange);
  const progressRef = useRef(onTimeProgress);

  useEffect(() => {
    notifyRef.current = onPlayingChange;
  }, [onPlayingChange]);

  useEffect(() => {
    progressRef.current = onTimeProgress;
  }, [onTimeProgress]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (prefersReducedMotion()) return;

    video.muted = true;
    video.defaultMuted = true;
    video.loop = false;
    video.playsInline = true;
    video.preload = 'metadata';

    let disposed = false;
    let armed = false;
    let running = false;
    let loopsCompleted = 0;
    let retryTimer = 0;

    const cap = Number.isFinite(maxLoops) && maxLoops > 0 ? Math.trunc(maxLoops) : 2;

    const notify = (playing: boolean) => {
      if (playingRef.current === playing) return;
      playingRef.current = playing;
      video.dataset.playing = playing ? 'true' : 'false';
      notifyRef.current?.(playing);
    };

    const clearRetry = () => {
      if (!retryTimer) return;
      window.clearTimeout(retryTimer);
      retryTimer = 0;
    };

    const applyRate = () => {
      const next = Number.isFinite(rate) && rate > 0 ? rate : 1;
      if (video.playbackRate !== next) video.playbackRate = next;
    };

    const arm = () => {
      if (disposed || armed) return;
      armed = true;
      video.preload = 'metadata';
      if (!video.getAttribute('src')) {
        video.src = src;
      }
    };

    const attemptPlay = () => {
      if (disposed || !running || document.hidden || loopsCompleted >= cap) return;
      video.muted = true;
      applyRate();
      if (video.ended) {
        try {
          video.currentTime = 0;
        } catch {
          /* Ignore seek before metadata ready. */
        }
      }
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => {
          if (disposed || !running || retryTimer) return;
          retryTimer = window.setTimeout(() => {
            retryTimer = 0;
            if (!disposed && running && video.paused && loopsCompleted < cap) {
              attemptPlay();
            }
          }, 300);
        });
      }
    };

    const start = () => {
      if (disposed || document.hidden) return;
      arm();
      running = true;
      if (loopsCompleted < cap && (video.paused || video.ended)) {
        attemptPlay();
      }
    };

    const stop = (resetLoops = false) => {
      running = false;
      clearRetry();
      if (!video.paused) video.pause();
      if (resetLoops) loopsCompleted = 0;
      notify(false);
    };

    const armObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          arm();
          armObserver.disconnect();
        }
      },
      { rootMargin: '50% 0px', threshold: 0 },
    );
    armObserver.observe(video);

    const runObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.05) start();
          else if (!entry.isIntersecting) stop(true);
        }
      },
      { threshold: [0, 0.05, 0.25] },
    );
    runObserver.observe(video);

    const onVisibility = () => {
      if (document.hidden) {
        stop(false);
        return;
      }
      const rect = video.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < window.innerHeight;
      if (visible) start();
      else stop(false);
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onPlaying = () => {
      if (running && !document.hidden) notify(true);
    };
    const onPause = () => {
      if (video.paused && !running) notify(false);
    };
    const onEnded = () => {
      if (!running || disposed || document.hidden) return;
      loopsCompleted += 1;
      if (loopsCompleted >= cap) {
        running = false;
        notify(false);
        return;
      }
      try {
        video.currentTime = 0;
      } catch {
        /* Ignore seek errors. */
      }
      attemptPlay();
    };
    const onReady = () => {
      if (!running || disposed || document.hidden || loopsCompleted >= cap) return;
      if (video.paused) attemptPlay();
    };
    const onTimeUpdate = () => {
      if (!running || disposed || !progressRef.current) return;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        progressRef.current(Math.min(0.9999, Math.max(0, video.currentTime / video.duration)));
      }
    };

    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('canplay', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('timeupdate', onTimeUpdate);

    return () => {
      disposed = true;
      clearRetry();
      armObserver.disconnect();
      runObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('timeupdate', onTimeUpdate);
      running = false;
      if (!video.paused) video.pause();
      if (playingRef.current) {
        playingRef.current = false;
        video.dataset.playing = 'false';
        notifyRef.current?.(false);
      }
    };
  }, [src, rate, maxLoops]);

  return (
    <>
      {poster ? (
        <img
          src={poster}
          alt=""
          className="cine-poster-fallback"
          aria-hidden="true"
          decoding="async"
        />
      ) : null}
      <video
        ref={videoRef}
        className={className}
        poster={poster}
        autoPlay
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
      />
    </>
  );
}

export default CineFilm;
