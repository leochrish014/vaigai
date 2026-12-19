'use client';

/**
 * useFrameSequence — plays a numbered PNG run as a scroll scrubber.
 *
 * Two numbers matter:
 *   requested — what the scrubber is asking for (moves on every scroll tick)
 *   frame     — what is on screen (only ever a decoded image)
 *
 * The hook never paints a frame the browser has not decoded yet. When the
 * scrubber outruns the loader, `frame` holds the nearest decoded frame instead
 * of blanking, and catches up on its own: that is the difference between a
 * scrubber and a flicker.
 *
 * The run is heavy (~32 KB a frame, 7.7 MB for all 240 as alpha WebP), so frames
 * load in a rolling window around the scrub position — not all at once — with a
 * small concurrency cap. Raise `windowSize` on desktop, keep it small on phones.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type UseFrameSequenceOptions = {
  /** `/frames/bottle-webp/frame_0001.webp` for index 0. Memoise it. */
  framePath: (index: number) => string;
  /** Frames in the run. */
  totalFrames: number;
  /** Parallellism while loading. 3–6 is right for decoding on the main thread. */
  concurrency?: number;
  /** How many frames either side of the scrub position to keep decoded. */
  windowSize?: number;
  /** Indices to fetch first (the poster, the last frame, a bookmarked stop). */
  priorityFrames?: readonly number[];
  /** Frame to open on. */
  initialFrame?: number;
  /** Skip prefetching (a hidden scrubber, reduced data). */
  enabled?: boolean;
};

export type FrameSequence = {
  /** Index on screen: always decoded, always within range. */
  frame: number;
  /** Index the scrubber asked for; may run ahead of `frame` while loading. */
  requested: number;
  /** Ask for a frame. Clamped to `0 … totalFrames - 1`. */
  setFrame: (index: number) => void;
  /** Step by ±1 without calling `setFrame` on a stale value. */
  step: (delta: number) => void;
  /** True once the first frame can be painted. */
  ready: boolean;
  /** True while the window around `requested` is still filling. */
  loading: boolean;
  /** Decoded frames. */
  loaded: number;
  total: number;
  /** `loaded / total`, 0…1. */
  progress: number;
  /** Source of the frame on screen. */
  src: string;
  /** A single image can be used as a canvas poster / background. */
  poster: string;
  /** Rings true when the window is full; handy for a "scrub me" hint. */
  complete: boolean;
  /**
   * The decoded bitmap for an index, or null while it is still loading (or was
   * evicted). A canvas needs the Image itself, not its URL.
   */
  getImage: (index: number) => HTMLImageElement | null;
  /** Bumps on every decode and eviction, so a canvas knows to repaint. */
  revision: number;
};

type DecodeStatus = 'loading' | 'decoded' | 'error';

type DecodeEntry = {
  readonly image: HTMLImageElement;
  status: DecodeStatus;
};

const DEFAULT_CONCURRENCY = 4;
const DEFAULT_WINDOW = 18;

function clampIndex(index: number, total: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.min(total - 1, Math.max(0, Math.trunc(index)));
}

export function useFrameSequence({
  framePath,
  totalFrames,
  concurrency = DEFAULT_CONCURRENCY,
  windowSize = DEFAULT_WINDOW,
  priorityFrames,
  initialFrame = 0,
  enabled = true,
}: UseFrameSequenceOptions): FrameSequence {
  const total = Math.max(1, Math.trunc(totalFrames));
  const cap = Math.max(1, Math.trunc(concurrency));
  const windowSpan = Math.max(1, Math.trunc(windowSize));

  const first = clampIndex(initialFrame, total);
  const [requested, setRequested] = useState(first);
  const [frame, setFrameState] = useState(first);
  const [loaded, setLoaded] = useState(0);
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);

  /** Where the scrubber is right now, readable from the loader without renders. */
  const targetRef = useRef(first);
  /** What is painted, so a re-run can keep the picture on screen. */
  const frameRef = useRef(first);
  /** index -> decoded (or failed) image, kept across renders. */
  const entriesRef = useRef<Map<number, DecodeEntry>>(new Map());
  /** Bumped on unmount or when the run changes; in-flight decodes check it. */
  const generationRef = useRef(0);
  const inflightRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const pumpingRef = useRef(false);

  const priorityKey = (priorityFrames ?? []).join(',');

  const src = useMemo(() => framePath(frame), [framePath, frame]);
  const poster = useMemo(() => framePath(clampIndex(priorityFrames?.[0] ?? 0, total)), [
    framePath,
    priorityFrames,
    total,
  ]);

  /** Nearest index that is decoded and not an error; null when nothing is yet. */
  const nearestDecoded = useCallback((index: number): number | null => {
    const entries = entriesRef.current;
    const isGood = (i: number) => entries.get(i)?.status === 'decoded';
    if (isGood(index)) return index;
    for (let step = 1; step < total; step += 1) {
      const below = index - step;
      const above = index + step;
      if (below >= 0 && isGood(below)) return below;
      if (above < total && isGood(above)) return above;
      if (below < 0 && above >= total) break;
    }
    return null;
  }, [total]);

  /** Repaint only when the shown frame can actually change. */
  const paint = useCallback(() => {
    const best = nearestDecoded(targetRef.current);
    if (best === null || best === frameRef.current) return;
    frameRef.current = best;
    setFrameState(best);
  }, [nearestDecoded]);

  /** Decoded frames right now, for `loaded` (which falls as old frames drop). */
  const countDecoded = useCallback((): number => {
    let n = 0;
    for (const entry of entriesRef.current.values()) if (entry.status === 'decoded') n += 1;
    return n;
  }, []);

  /**
   * 240 frames at 600 x 960 decode to ~550 MB, so the run is kept as a window:
   * anything far from the scrub position releases its bitmap. The painted frame
   * and the priority frames are never dropped.
   */
  const evict = useCallback(() => {
    const entries = entriesRef.current;
    const target = targetRef.current;
    const keep = new Set<number>([frameRef.current, ...(priorityFrames ?? []).map((i) => clampIndex(i, total))]);
    const reach = windowSpan * 3;
    let dropped = 0;
    for (const [index, entry] of entries) {
      if (keep.has(index) || Math.abs(index - target) <= reach) continue;
      entry.status = 'error'; // never painted again
      entry.image.src = '';
      entries.delete(index);
      dropped += 1;
    }
    if (dropped > 0) setRevision((v) => v + 1);
  }, [priorityFrames, total, windowSpan]);

  /** Next index to fetch: priority first, then outward from the scrub position. */
  const nextIndex = useCallback((): { index: number; distance: number } | null => {
    const entries = entriesRef.current;
    const target = targetRef.current;
    const priority = (priorityFrames ?? [])
      .map((i) => clampIndex(i, total))
      .filter((i) => !entries.has(i));
    for (const index of priority) return { index, distance: 0 };

    let best: { index: number; distance: number } | null = null;
    const low = Math.max(0, target - windowSpan);
    const high = Math.min(total - 1, target + windowSpan);
    for (let index = low; index <= high; index += 1) {
      if (entries.has(index)) continue;
      const distance = Math.abs(index - target);
      if (best === null || distance < best.distance) best = { index, distance };
    }
    return best;
  }, [priorityFrames, total, windowSpan]);

  const pumpRef = useRef<() => void>(() => {});

  const pump = useCallback(() => {
    if (!enabled) return;
    if (pumpingRef.current) return;
    pumpingRef.current = true;
    const generation = generationRef.current;

    const fill = () => {
      if (generation !== generationRef.current) {
        pumpingRef.current = false;
        return;
      }
      evict();
      while (inflightRef.current < cap) {
        const slot = nextIndex();
        if (slot === null) break;
        const { index } = slot;
        if (entriesRef.current.has(index)) continue;

        // Reserve the slot before the network so two pumps cannot take it.
        entriesRef.current.set(index, { image: new Image(), status: 'loading' });
        const entry = entriesRef.current.get(index);
        if (!entry) break;
        inflightRef.current += 1;

        const image = entry.image;
        image.decoding = 'async';
        if ('fetchPriority' in image) {
          (image as HTMLImageElement & { fetchPriority: string }).fetchPriority =
            Math.abs(index - targetRef.current) <= 2 ? 'high' : 'low';
        }

        const settle = (failed: boolean) => {
          if (generation !== generationRef.current) return;
          const current = entriesRef.current.get(index);
          if (current) current.status = failed ? 'error' : 'decoded';
          inflightRef.current -= 1;
          const decoded = countDecoded();
          const nearTarget = Math.abs(index - targetRef.current) <= 1;
          // Batch React state updates so decoding 240 frames never floods
          // the component tree with per-frame re-renders.
          if (decoded <= 6 || decoded % 8 === 0 || inflightRef.current === 0 || nearTarget) {
            setLoaded(decoded);
            setRevision((v) => v + 1);
          }
          paint();
          fill();
        };

        image.src = framePath(index);
        // decode() resolves only when the bitmap is ready to paint; fall back to
        // onload for browsers that cannot decode off-thread.
        if (typeof image.decode === 'function') {
          image
            .decode()
            .then(() => settle(false))
            .catch(() => settle(true));
        } else {
          image.onload = () => settle(false);
          image.onerror = () => settle(true);
        }
      }

      pumpingRef.current = false;
      setLoading(inflightRef.current > 0 || nextIndex() !== null);
    };

    fill();
  }, [cap, countDecoded, enabled, evict, framePath, nextIndex, paint]);

  pumpRef.current = pump;

  const request = useCallback(
    (index: number) => {
      const next = clampIndex(index, total);
      targetRef.current = next;
      setRequested(next);
      paint();
      // A new position widens what matters: nudge the loader straight away.
      pumpRef.current();
    },
    [paint, total],
  );

  const step = useCallback(
    (delta: number) => {
      request(targetRef.current + delta);
    },
    [request],
  );

  // Start (and restart) the run when the sequence changes.
  useEffect(() => {
    generationRef.current += 1;
    entriesRef.current = new Map();
    inflightRef.current = 0;
    frameRef.current = clampIndex(initialFrame, total);
    targetRef.current = frameRef.current;
    setFrameState(frameRef.current);
    setRequested(frameRef.current);
    setLoaded(0);
    setLoading(enabled);
    if (enabled) pumpRef.current();

    return () => {
      generationRef.current += 1;
      const entries = entriesRef.current;
      for (const entry of entries.values()) {
        entry.image.onload = null;
        entry.image.onerror = null;
        entry.image.src = '';
      }
      entries.clear();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
    // `initialFrame`, `total` and the path identity define a run; the rest only
    // tunes loading and must not reset the picture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framePath, total, enabled, priorityKey]);

  // A slowed scrub: the loader follows the target, not every wheel tick.
  useEffect(() => {
    if (!enabled) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => pumpRef.current(), 60);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [requested, enabled]);

  const getImage = useCallback(
    (index: number): HTMLImageElement | null => {
      const entry = entriesRef.current.get(clampIndex(index, total));
      return entry && entry.status === 'decoded' ? entry.image : null;
    },
    [total],
  );

  return {
    frame,
    requested,
    setFrame: request,
    step,
    ready: loaded > 0,
    loading,
    loaded,
    total,
    progress: loaded / total,
    src,
    poster,
    complete: loaded >= total,
    getImage,
    revision,
  };
}

export default useFrameSequence;
