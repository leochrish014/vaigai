/**
 * The travelling bottle's director.
 *
 * One bottle lives on the fixed canvas for the whole page: it starts as the
 * centre of the hero arc, hands over to the pinned "inside" stage, then rides
 * into the shop card that matches the active flavour. `resolveStage` is pure —
 * give it four viewport rects and it returns where the bottle goes and how
 * visible the arc / the solo bottle are. The canvas adds the easing.
 */

import { settledFrame, type VaigaiVariant } from '@/data/vaigaiVariants';
import { clamp, smoothstep } from '@/lib/motion';

export type Rect = { left: number; top: number; width: number; height: number };

export type StageInput = {
  vw: number;
  vh: number;
  /** Viewport rects of the four sections. */
  hero: Rect;
  inside: Rect;
  shop: Rect;
  range: Rect;
  /** The active card's bottle well, viewport rect; null when not mounted. */
  well: Rect | null;
  /** The flavour the page is on. */
  variant: VaigaiVariant;
  /** Frame the hero scrubber is showing (may be mid-drag). */
  heroFrame: number;
};

export type StageOutput = {
  /** 0…1 arc visibility. */
  arc: number;
  /** 0…1 solo-bottle visibility. */
  solo: number;
  /** Solo bottle centre and height, CSS px. */
  x: number;
  y: number;
  height: number;
  /** Frame the solo bottle paints (fractional between frames). */
  frame: number;
  /** In-plane tilt in radians (the pinned stage turns it a little per step). */
  tilt: number;
  /**
   * 0…1 cross-fade from the photographed glass bottle to the flavour's real
   * product cutout. Only the final flavour step and the shop hand-over need the
   * cutout; the farm, lab and bottling steps stay a glass bottle of milk.
   */
  cutout: number;
  /** 0…1 progress through the pinned section. */
  progress: number;
  /** 0…3, which pinned step is on. */
  step: number;
  /** Ambient glow strength behind the bottle. */
  glow: number;
};

/** Same numbers as `heroArc`: the hand-over starts exactly where the arc is. */
export function heroAnchor(vw: number, vh: number): { x: number; y: number; height: number } {
  const compact = vw < 900;
  return {
    x: vw / 2,
    y: vh * (compact ? 0.49 : 0.575),
    height: Math.min(vh * (compact ? 0.36 : 0.54), compact ? 330 : 500),
  };
}

/** Where the bottle rests for the pinned section. */
export function insideAnchor(vw: number, vh: number): { x: number; y: number; height: number } {
  const compact = vw < 900;
  return {
    x: vw * (compact ? 0.5 : 0.66),
    y: vh * (compact ? 0.62 : 0.5),
    height: compact ? Math.min(vh * 0.32, 290) : Math.min(vh * 0.48, 470),
  };
}

export function resolveStage(input: StageInput): StageOutput {
  const { vw, vh, hero, inside, shop, range, variant } = input;
  const heroBox = heroAnchor(vw, vh);

  // The glow behind the solo bottle only while the page is on the bottle.
  const glow = 0.55;

  // Hero Carousel owns `#stage` (`arc`). Keep `solo = 0` so no floating
  // bottle/jar cutout is pasted over Farm Story (01–04) grazing-cows or
  // glass-bottle scenes, Pour Chamber, or Grab a Bottle.
  const heroOut = 1 - smoothstep(0, vh * 0.52, hero.top + hero.height);
  const arc = 1 - smoothstep(0, 0.34, heroOut);

  const insideProgress = clamp(-inside.top / Math.max(1, inside.height - vh));
  const step = clamp(Math.floor(insideProgress * 4), 0, 3);

  const x = heroBox.x;
  const y = heroBox.y;
  const height = heroBox.height;
  const solo = 0;

  const frame = settledFrame(variant);
  const soloFrame = input.heroFrame ?? frame;
  const tilt = 0;
  const cutout = variant.usesBottleSequence ? 0 : 1;
  void shop;
  void range;

  return {
    arc,
    solo,
    x,
    y,
    height,
    frame: soloFrame,
    tilt,
    cutout,
    progress: insideProgress,
    step,
    glow,
  };
}
