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
  const insideBox = insideAnchor(vw, vh);

  // The glow behind the solo bottle only while the page is on the bottle.
  const glow = 0.55;

  // Hero → Pour Chamber → Morning Harvest (`#inside`).
  // Fade the hero arc cleanly as the hero scrolls off, yield the centre stage
  // while the grounded Milk Pour Chamber is active so there is zero double-bottle
  // overlap, then glide the solo bottle into `#inside` as Morning Harvest arrives.
  const heroOut = 1 - smoothstep(0, vh * 0.52, hero.top + hero.height);
  const arc = 1 - smoothstep(0, 0.58, heroOut);
  const handOver = smoothstep(0.18, 0.92, heroOut);
  const insideArrival = 1 - smoothstep(vh * 0.08, vh * 0.56, inside.top);

  // Inside → shop. Fade the floating canvas bottle cleanly out as the shop
  // rises so every Grab a Bottle card stays strictly isolated with zero
  // overlapping canvas cutouts (e.g. Curd colliding across cards).
  const shopEnter = 1 - smoothstep(0, vh * 0.85, shop.top);

  const insideProgress = clamp(-inside.top / Math.max(1, inside.height - vh));
  const step = clamp(Math.floor(insideProgress * 4), 0, 3);

  // The solo bottle glides into the pinned Morning Harvest anchor cleanly…
  let x = heroBox.x + (insideBox.x - heroBox.x) * Math.max(handOver, insideArrival);
  let y = heroBox.y + (insideBox.y - heroBox.y) * Math.max(handOver, insideArrival);
  let height = heroBox.height + (insideBox.height - heroBox.height) * Math.max(handOver, insideArrival);
  let solo = handOver * insideArrival;

  // Scroll depth: through the pinned section the bottle comes a few percent
  // closer. The centre rises by half the growth so the foot — and therefore the
  // contact shadow — stays planted on the same ground line.
  const depth = smoothstep(0, 1, insideProgress) * handOver;
  if (depth > 0) {
    const grown = height * (1 + 0.05 * depth);
    y -= (grown - height) * 0.445;
    height = grown;
  }

  // A slow lateral drift while the pinned section scrolls.
  const parallax = Math.sin(insideProgress * Math.PI) * vw * 0.006 * handOver * (1 - shopEnter);
  x += parallax;

  // Exit cleanly before the Grab a Bottle grid enters the viewport.
  const shopExit = 1 - smoothstep(0.04, 0.36, shopEnter);
  solo *= shopExit;
  y -= shopEnter * 24;

  // Also ensure the bottle is fully gone before the pack builder.
  solo *= smoothstep(0, vh * 0.35, range.top);
  if (solo < 0.01) solo = 0;

  // Pinned stage: a slow turn of the glass so the four steps are not a still.
  const turn = smoothstep(0, 1, insideProgress);
  const frame = settledFrame(variant) + Math.round(turn * 6) - 6;
  const soloFrame = heroOut < 0.5 ? input.heroFrame : frame;
  const tilt = heroOut > 0.98 ? Math.sin(insideProgress * Math.PI * 2.2) * 0.105 * shopExit : 0;
  const cutout = variant.usesBottleSequence ? 0 : smoothstep(0.72, 0.86, insideProgress);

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
