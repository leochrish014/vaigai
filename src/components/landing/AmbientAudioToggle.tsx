'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useExperience } from '@/components/ExperienceProvider';

const AUDIO_STORAGE_KEY = 'vaigai-ambient-audio';
const VOLUME_STORAGE_KEY = 'vaigai-ambient-volume';
const AUDIO_SRC = '/audio/vaigai-ambient.mp3';
const DEFAULT_VOLUME = 35;

export type AmbientAudioToggleProps = {
  /** Passed from Server Component so absent MP3 never triggers a 404 console error. */
  hasAudioFile?: boolean;
  /** Render full-width label in the mobile drawer. */
  full?: boolean;
};

type FallbackSynth = {
  ctx: AudioContext;
  master: GainNode;
  setVolume: (percent: number) => void;
  stop: () => void;
};

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function synthGainFor(percent: number): number {
  const ratio = clampPercent(percent) / 100;
  return Math.max(0.0001, ratio * 0.065);
}

function fileVolumeFor(percent: number): number {
  return (clampPercent(percent) / 100) * 0.55;
}

/**
 * Soft, warm acoustic chord pad used only when `/public/audio/vaigai-ambient.mp3`
 * is not yet placed in the repo. Starts exclusively on user click and fades
 * smoothly on mute/unmount.
 */
function createWarmAmbientPad(initialPercent: number): FallbackSynth | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, ctx.currentTime);
  filter.Q.setValueAtTime(0.7, ctx.currentTime);

  filter.connect(master);
  master.connect(ctx.destination);

  // Warm dawn fifth + major ninth harmonic bed (D3, A3, E4, F#4)
  const freqs = [146.83, 220.0, 329.63, 369.99];
  const oscillators = freqs.map((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(idx === 0 ? 0.36 : 0.16, ctx.currentTime);

    osc.connect(oscGain);
    oscGain.connect(filter);
    osc.start();
    return osc;
  });

  master.gain.exponentialRampToValueAtTime(synthGainFor(initialPercent), ctx.currentTime + 0.8);

  return {
    ctx,
    master,
    setVolume: (percent: number) => {
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(synthGainFor(percent), now, 0.06);
      } catch {
        /* Ignore closed context. */
      }
    },
    stop: () => {
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        window.setTimeout(() => {
          oscillators.forEach((osc) => {
            try {
              osc.stop();
              osc.disconnect();
            } catch {
              /* Already stopped. */
            }
          });
          ctx.close().catch(() => {});
        }, 280);
      } catch {
        ctx.close().catch(() => {});
      }
    },
  };
}

export function AmbientAudioToggle({ hasAudioFile = false, full = false }: AmbientAudioToggleProps) {
  const { lang } = useExperience();
  const popoverId = useId();
  // Always muted by default on mount until user clicks.
  const [playing, setPlaying] = useState(false);
  const [savedPref, setSavedPref] = useState<'on' | 'off'>('off');
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<FallbackSynth | null>(null);
  const volumeRef = useRef<number>(DEFAULT_VOLUME);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (stored === 'on') setSavedPref('on');
      const storedVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (storedVol !== null) {
        const parsed = Number.parseInt(storedVol, 10);
        if (Number.isFinite(parsed)) {
          const clamped = clampPercent(parsed);
          setVolume(clamped);
          volumeRef.current = clamped;
        }
      }
    } catch {
      /* Storage unavailable in private mode. */
    }
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [popoverOpen]);

  const stopAll = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (synthRef.current) {
      synthRef.current.stop();
      synthRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  const startPlayback = useCallback(
    async (targetPercent: number) => {
      const effectiveVol = targetPercent > 0 ? targetPercent : DEFAULT_VOLUME;
      if (targetPercent === 0) {
        setVolume(effectiveVol);
        volumeRef.current = effectiveVol;
      }

      if (hasAudioFile) {
        try {
          if (!audioRef.current) {
            const el = new Audio(AUDIO_SRC);
            el.loop = true;
            el.preload = 'none';
            audioRef.current = el;
          }
          audioRef.current.volume = fileVolumeFor(effectiveVol);
          await audioRef.current.play();
          setPlaying(true);
          return;
        } catch {
          /* Fall through cleanly to the gentle Web Audio pad. */
        }
      }

      if (!synthRef.current) {
        synthRef.current = createWarmAmbientPad(effectiveVol);
      } else {
        synthRef.current.setVolume(effectiveVol);
      }
      if (synthRef.current) {
        if (synthRef.current.ctx.state === 'suspended') {
          await synthRef.current.ctx.resume().catch(() => {});
        }
        setPlaying(true);
      }
    },
    [hasAudioFile],
  );

  const toggle = async () => {
    if (playing) {
      stopAll();
      setPlaying(false);
      setSavedPref('off');
      try {
        window.localStorage.setItem(AUDIO_STORAGE_KEY, 'off');
      } catch {
        /* Ignore storage errors. */
      }
      return;
    }

    await startPlayback(volumeRef.current);
    setSavedPref('on');
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, 'on');
    } catch {
      /* Ignore storage errors. */
    }
  };

  const handleVolumeChange = (nextRaw: number) => {
    const next = clampPercent(nextRaw);
    setVolume(next);
    volumeRef.current = next;

    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(next));
    } catch {
      /* Ignore storage errors. */
    }

    if (next === 0 && playing) {
      stopAll();
      setPlaying(false);
      setSavedPref('off');
      try {
        window.localStorage.setItem(AUDIO_STORAGE_KEY, 'off');
      } catch {
        /* Ignore storage errors. */
      }
      return;
    }

    if (audioRef.current) {
      audioRef.current.volume = fileVolumeFor(next);
    }
    if (synthRef.current) {
      synthRef.current.setVolume(next);
    }
  };

  const labelOn = lang === 'ta' ? 'ஒலி இயங்குகிறது' : 'Ambient On';
  const labelOff =
    savedPref === 'on'
      ? lang === 'ta'
        ? 'ஒலி தொடர்'
        : 'Resume Audio'
      : lang === 'ta'
        ? 'அமைதி ஒலி'
        : 'Ambient';
  const volumeAria = lang === 'ta' ? 'ஒலி அளவு கட்டுப்பாடு' : 'Ambient volume controls';
  const muteLabel = playing
    ? lang === 'ta'
      ? 'ஒலி நிறுத்து'
      : 'Mute'
    : lang === 'ta'
      ? 'ஒலி இயக்கு'
      : 'Unmute';

  return (
    <div ref={wrapRef} className="nav-audio-wrap" data-full={full ? 'true' : undefined}>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? labelOn : labelOff}
        title={playing ? labelOn : labelOff}
        data-playing={playing ? 'true' : undefined}
        data-full={full ? 'true' : undefined}
        className="nav-audio-toggle"
      >
        <span className="nav-audio-toggle__bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="nav-audio-toggle__label">{playing ? labelOn : labelOff}</span>
      </button>

      <button
        type="button"
        onClick={() => setPopoverOpen((open) => !open)}
        aria-expanded={popoverOpen}
        aria-controls={popoverId}
        aria-label={volumeAria}
        title={volumeAria}
        data-open={popoverOpen ? 'true' : undefined}
        className="nav-audio-caret"
      >
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
          <path
            d="M2.5 6.2h2.4l3.1-2.7v9L4.9 9.8H2.5V6.2Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {playing && volume > 0 ? (
            <path
              d="M10.5 5.4a3.4 3.4 0 0 1 0 5.2M12.4 3.8a5.6 5.6 0 0 1 0 8.4"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M10.8 6.2 14 9.8M14 6.2 10.8 9.8"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      {popoverOpen ? (
        <div
          id={popoverId}
          role="dialog"
          aria-label={volumeAria}
          className="nav-audio-popover"
        >
          <button
            type="button"
            onClick={toggle}
            aria-pressed={playing}
            data-playing={playing ? 'true' : undefined}
            className="nav-audio-popover__mute"
          >
            {muteLabel}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={playing ? volume : 0}
            onChange={(event) => handleVolumeChange(Number(event.target.value))}
            aria-label={lang === 'ta' ? 'அமைதி ஒலி அளவு' : 'Ambient volume'}
            className="nav-audio-popover__slider"
          />
          <span className="nav-audio-popover__pct">{playing ? `${volume}%` : '0%'}</span>
        </div>
      ) : null}
    </div>
  );
}

export default AmbientAudioToggle;
