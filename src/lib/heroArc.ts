/**
 * Geometry for the five-slot hero arc. One place for the maths, so the canvas
 * that draws the bottles and the pointer that clicks one always agree.
 *
 * Coordinates are CSS pixels in the viewport: the canvas is fixed and full
 * screen, so a slot's rect is also its hit area.
 */

import { VAIGAI_VARIANTS } from '@/data/vaigaiVariants';
import { clamp, sweepEase } from '@/lib/motion';

/** Offsets either side of the centre bottle, far to near. */
export const SLOT_OFFSETS = [-2, -1, 0, 1, 2] as const;

/**
 * A phone cannot hold five bottles without cropping the outer two, so the arc
 * keeps its near neighbours only. Keys, drag and the Next arrow still walk all
 * five flavours; the arc just shows three bottles at a time.
 */
export const COMPACT_SLOT_OFFSETS = [-1, 0, 1] as const;

/** A turntable angle apart: enough that the arc reads as one object turning. */
const FRAME_STEP = 8;

const BOTTLE_ASPECT = 600 / 960;

export type ArcSlot = {
  /** -2 … 2, distance from the centre bottle. */
  offset: number;
  /** Which variant this bottle selects. */
  variantIndex: number;
  /** Frame the bottle is painted from. */
  frameIndex: number;
  /** Centre, in CSS pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** 1 at the centre, easing to ~0.8 at the edges. */
  scale: number;
  /** 0 while the sweep is still off screen, 1 when settled. */
  alpha: number;
};

export type ArcLayout = {
  slots: ArcSlot[];
  cx: number;
  cy: number;
  /** Radius of the faint rings behind the arc. */
  ringRadius: number;
  /** Bottle height at the centre. */
  bottleHeight: number;
};

export type LayoutInput = {
  width: number;
  height: number;
  active: number;
  frame: number;
  totalFrames: number;
  /** 0…1, the intro sweep. */
  sweep: number;
};

export function layoutArc({
  width,
  height,
  active,
  frame,
  totalFrames,
  sweep,
}: LayoutInput): ArcLayout {
  const compact = width < 900;
  const eased = sweepEase(clamp(sweep));
  const offsets: readonly number[] = compact ? COMPACT_SLOT_OFFSETS : SLOT_OFFSETS;

  const cx = width / 2;
  // The bottles sit in the band below the title row, above the price row.
  const cy = height * (compact ? 0.49 : 0.575);
  const gap = compact ? width * 0.32 : Math.min(width * 0.16, 230);
  const bottleHeight = Math.min(
    height * (compact ? 0.36 : 0.54),
    compact ? 330 : 500,
  );

  const slots: ArcSlot[] = offsets.map((offset) => {
    const distance = Math.abs(offset);
    const scale = offset === 0 ? 1 : 0.82 - distance * 0.05;
    const h = bottleHeight * scale;
    const w = h * BOTTLE_ASPECT;

    // The arc: edges sit lower and further out than the centre bottle.
    const lift = Math.pow(distance, 1.5) * height * 0.02;
    const variantIndex = ((active + offset) % VAIGAI_VARIANTS.length + VAIGAI_VARIANTS.length) % VAIGAI_VARIANTS.length;
    const phase = VAIGAI_VARIANTS[variantIndex]?.phase ?? 0;
    const settled = VAIGAI_VARIANTS[variantIndex]?.posterFrame ?? totalFrames - 1;
    // At rest every bottle shows its own settled bead of water, not a bottle
    // caught mid-pour. While the visitor drags, the arc leans with the scrub so
    // the five read as one turntable.
    const resting = frame >= totalFrames - 1 - FRAME_STEP * 2;
    const frameIndex = resting
      ? settled
      : Math.min(
          totalFrames - 1,
          Math.max(0, Math.round(frame) + offset * FRAME_STEP - phase),
        );

    return {
      offset,
      variantIndex,
      frameIndex,
      x: cx + offset * gap,
      y: cy + lift + (1 - eased) * (height * 0.16),
      width: w,
      height: h,
      scale,
      alpha: eased * (offset === 0 ? 1 : 0.92),
    };
  });

  return {
    slots,
    cx,
    cy,
    ringRadius: Math.min(width * 0.44, height * 0.46),
    bottleHeight,
  };
}

export type Hit = { slot: ArcSlot; index: number };

/** The bottle under a point; the nearest to the centre wins an overlap. */
export function hitTest(layout: ArcLayout, x: number, y: number): Hit | null {
  let best: Hit | null = null;
  for (let index = 0; index < layout.slots.length; index += 1) {
    const slot = layout.slots[index];
    if (!slot) continue;
    const dx = Math.abs(x - slot.x);
    const dy = Math.abs(y - slot.y);
    if (dx > slot.width / 2 || dy > slot.height / 2) continue;
    if (!best || Math.abs(slot.offset) < Math.abs(best.slot.offset)) best = { slot, index };
  }
  return best;
}

/** Where the colour reveal blooms from: the centre bottle's middle. */
export function revealOrigin(layout: ArcLayout): { x: number; y: number; radius: number } {
  return { x: layout.cx, y: layout.cy, radius: layout.bottleHeight * 0.95 };
}

/** `01` … `05`, from a zero-based index. */
export function counterLabel(index: number, total = VAIGAI_VARIANTS.length): string {
  return String(((index % total) + total) % total + 1).padStart(2, '0');
}
