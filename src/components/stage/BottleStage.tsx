'use client';

/**
 * The one fixed canvas: `#stage`.
 *
 * It paints two things from the same photograph — the five-slot hero arc, and
 * a single bottle that travels out of that arc, down through the pinned
 * "inside" section and into the active shop card. Each flavour is graded,
 * sealed, tagged and haloed from `vaigaiVariants`, so switching flavour
 * changes the glass, not only the copy.
 *
 * Geometry comes from `resolveStage` (pure); this file only eases towards it
 * and draws. It sits at z-index 2 and takes no pointer events (globals.css), so
 * the hero controls (60) and the pinned copy (3) stay above it while the shop
 * grid stays below it.
 */

import { useEffect, useRef } from 'react';
import { VAIGAI_VARIANTS, type VaigaiVariant } from '@/data/vaigaiVariants';
import { layoutArc } from '@/lib/heroArc';
import { approach, clamp } from '@/lib/motion';
import { withAlpha, roundedRect } from '@/lib/colour';
import { resolveStage, type Rect, type StageOutput } from '@/lib/stage';
import { stageBus, subscribeStage, wakeStage } from '@/lib/stageBus';

const ASPECT = 600 / 960;

type Box = { x: number; y: number; width: number; height: number };

type Current = Box & {
  frame: number;
  arc: number;
  solo: number;
  tilt: number;
  cutout: number;
  ready: boolean;
};

export type BottleStageProps = {
  /** Decoded frame bitmaps from `useFrameSequence`. */
  getImage: (index: number) => HTMLImageElement | null;
  totalFrames: number;
};

const EMPTY: Rect = { left: 0, top: -10_000, width: 0, height: 0 };

export function BottleStage({ getImage, totalFrames }: BottleStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const getImageRef = useRef(getImage);
  getImageRef.current = getImage;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const current: Current = {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      frame: totalFrames - 1,
      arc: 0,
      solo: 0,
      tilt: 0,
      cutout: 0,
      ready: false,
    };

    let raf = 0;
    let last = performance.now();
    /** Layout is only re-read after a scroll, a resize or a stage wake. */
    let needsMeasure = true;
    /** The canvas only repaints when something it paints actually moved. */
    let dirty = true;
    let target: StageOutput | null = null;
    let lastSolo: HTMLImageElement | null = null;

    const sectionNodes = new Map<string, HTMLElement>();
    const wellNodes = new Map<number, HTMLElement>();
    const readCachedRect = (id: string): Rect => {
      let node = sectionNodes.get(id);
      if (!node || !node.isConnected) {
        const found = document.getElementById(id);
        if (!found) return EMPTY;
        sectionNodes.set(id, found);
        node = found;
      }
      const rect = node.getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    };
    const readCachedWell = (index: number): Rect | null => {
      let node = wellNodes.get(index);
      if (!node || !node.isConnected) {
        const found = document.querySelector<HTMLElement>(`[data-stage-well="${index}"]`);
        if (!found) return null;
        wellNodes.set(index, found);
        node = found;
      }
      const rect = node.getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    };
    const lastTrace = { frame: '', arc: '', solo: '', active: '', heroActive: '' };

    // The loop sleeps once the bottle has settled instead of spinning at 60fps
    // for the whole visit; scroll, resize and stage wakes schedule it again.
    const schedule = () => {
      if (raf === 0) raf = window.requestAnimationFrame(loop);
    };
    const dirtyOnScroll = () => {
      needsMeasure = true;
      schedule();
    };
    const unsubscribe = subscribeStage(() => {
      dirty = true;
      schedule();
    });

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = window.innerWidth;
      const height = window.innerHeight;
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'medium';
      needsMeasure = true;
      dirty = true;
      schedule();
    };

    /** Nearest decoded frame to `index`; the run is a push, so clamp for the solo. */
    const resolveImage = (index: number): HTMLImageElement | null => {
      const total = Math.max(1, totalFrames);
      const base = clamp(Math.round(index), 0, total - 1);
      for (let distance = 0; distance < 10; distance += 1) {
        const after = getImageRef.current(Math.min(total - 1, base + distance));
        if (after) return after;
        const before = getImageRef.current(Math.max(0, base - distance));
        if (before) return before;
      }
      return null;
    };

    /** Decoded per-variant real product cutouts so every slot shows its real product. */
    const cutoutImages = new Map<string, HTMLImageElement>();
    /** Where each cutout's visible ink actually ends, as a fraction of its height. */
    const cutoutFeet = new Map<string, number>();

    /**
     * Read the alpha footprint of a cutout at thumbnail size (64 px wide) so the
     * ground shadow lands on the visible base, not on the transparent margin.
     */
    const measureFoot = (image: HTMLImageElement): number => {
      try {
        const w = 64;
        const h = Math.max(1, Math.round((w * image.naturalHeight) / Math.max(1, image.naturalWidth)));
        const plate = document.createElement('canvas');
        plate.width = w;
        plate.height = h;
        const plateCtx = plate.getContext('2d');
        if (!plateCtx) return 1;
        plateCtx.drawImage(image, 0, 0, w, h);
        const { data } = plateCtx.getImageData(0, 0, w, h);
        for (let y = h - 1; y >= 0; y -= 1) {
          for (let x = 0; x < w; x += 1) {
            if (data[(y * w + x) * 4 + 3] > 20) return (y + 1) / h;
          }
        }
      } catch {
        /* A tainted or failed canvas is not worth failing the paint over. */
      }
      return 1;
    };

    VAIGAI_VARIANTS.forEach((v) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        cutoutFeet.set(v.id, measureFoot(img));
        wakeStage();
      };
      img.src = v.cutoutImage;
      cutoutImages.set(v.id, img);
    });

    const resolveVariantImage = (
      variant: VaigaiVariant,
      frameIndex: number,
    ): { image: HTMLImageElement; cutout: boolean } | null => {
      const cutout = cutoutImages.get(variant.id);
      const cutoutReady = Boolean(cutout && cutout.complete && cutout.naturalWidth > 0);
      if (!variant.usesBottleSequence) {
        if (cutoutReady && cutout) return { image: cutout, cutout: true };
        const fallback = resolveImage(frameIndex);
        return fallback ? { image: fallback, cutout: false } : null;
      }
      const frameImage = resolveImage(frameIndex);
      if (frameImage) return { image: frameImage, cutout: false };
      // Immediate branded VY milk bottle fallback while the 3D frame sequence decodes.
      if (cutoutReady && cutout) return { image: cutout, cutout: true };
      return null;
    };

    const draw = () => {
      const { width, height, dpr } = sizeRef.current;
      if (width === 0 || height === 0) return;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const heroActive = stageBus.heroActive;
      const total = Math.max(1, totalFrames);
      const layout = layoutArc({
        width,
        height,
        active: heroActive,
        frame: stageBus.heroFrame,
        totalFrames: total,
        sweep: stageBus.heroSweep,
      });

      if (current.arc > 0.004) {
        const ordered = [...layout.slots].sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));
        for (const slot of ordered) {
          const alpha = slot.alpha * current.arc;
          if (alpha <= 0.012) continue;
          const variant = VAIGAI_VARIANTS[slot.variantIndex];
          if (!variant) continue;

          const box: Box = {
            x: slot.x,
            y: slot.y,
            width: slot.width,
            height: slot.height,
          };

          paintGround(context, box, variant, alpha, slot.offset === 0);
          const resolved = resolveVariantImage(variant, slot.frameIndex);
          if (!resolved) continue;

          paintBottle(context, resolved.image, box, variant, alpha, 0, {
            seal: !resolved.cutout && variant.usesBottleSequence,
            tag: !resolved.cutout && variant.usesBottleSequence && slot.offset === 0 && slot.height > 320,
            cutout: resolved.cutout,
          });
        }
      }

      if (current.solo > 0.004) {
        const variant = VAIGAI_VARIANTS[stageBus.active] ?? VAIGAI_VARIANTS[0];
        if (variant) {
          const box: Box = {
            x: current.x,
            y: current.y,
            width: current.height * ASPECT,
            height: current.height,
          };

          // Strictly ONE primary subject per active SKU on the solo stage — never
          // cross-fade a second glass bottle underneath a Ghee jar or Curd pot.
          const cutout = cutoutImages.get(variant.id) ?? null;
          const cutoutReady = Boolean(cutout && cutout.complete && cutout.naturalWidth > 0);
          const useCutout = !variant.usesBottleSequence && cutoutReady && Boolean(cutout);
          const bottleFrame = !useCutout ? resolveImage(current.frame) : null;
          const activeImage = useCutout ? cutout : bottleFrame ?? (cutoutReady ? cutout : null);
          const isCutoutRender = useCutout || (!bottleFrame && cutoutReady);

          const glassFoot = box.y + box.height * 0.445;
          let foot = glassFoot;
          let shadowWidth = 0.56;
          if (isCutoutRender && activeImage) {
            const draw = measureDraw(activeImage, box, true);
            const footFrac = cutoutFeet.get(variant.id) ?? 1;
            foot = box.y + draw.y + draw.height * footFrac;
            shadowWidth = (draw.width / box.width) * 0.7;
          }
          paintGround(context, box, variant, current.solo, true, current.tilt, foot, shadowWidth);

          if (activeImage) {
            paintBottle(
              context,
              activeImage,
              box,
              variant,
              current.solo,
              isCutoutRender ? current.tilt * 0.55 : current.tilt,
              {
                seal: !isCutoutRender,
                tag: !isCutoutRender && box.height > 320,
                cutout: isCutoutRender,
              },
            );
          }
        }
      }

      // Update trace attributes only when values change to avoid 60fps DOM attribute churn.
      const nextFrame = String(Math.round(current.frame));
      const nextArc = current.arc.toFixed(2);
      const nextSolo = current.solo.toFixed(2);
      const nextActive = String(stageBus.active);
      const nextHeroActive = String(stageBus.heroActive);
      if (nextFrame !== lastTrace.frame) {
        lastTrace.frame = nextFrame;
        canvas.dataset.frame = nextFrame;
      }
      if (nextArc !== lastTrace.arc) {
        lastTrace.arc = nextArc;
        canvas.dataset.arc = nextArc;
      }
      if (nextSolo !== lastTrace.solo) {
        lastTrace.solo = nextSolo;
        canvas.dataset.solo = nextSolo;
      }
      if (nextActive !== lastTrace.active) {
        lastTrace.active = nextActive;
        canvas.dataset.active = nextActive;
      }
      if (nextHeroActive !== lastTrace.heroActive) {
        lastTrace.heroActive = nextHeroActive;
        canvas.dataset.heroActive = nextHeroActive;
      }
    };

    const loop = (time: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (time - last) / 1000));
      last = time;
      const { width, height } = sizeRef.current;
      let moved = false;

      if (width > 0 && height > 0) {
        if (needsMeasure) {
          const variant = VAIGAI_VARIANTS[stageBus.active] ?? VAIGAI_VARIANTS[0];
          if (variant) {
            target = resolveStage({
              vw: width,
              vh: height,
              hero: readCachedRect('flavors'),
              inside: readCachedRect('inside'),
              shop: readCachedRect('shop'),
              range: readCachedRect('range'),
              well: readCachedWell(stageBus.active),
              variant,
              heroFrame: stageBus.heroFrame,
            });
          }
          needsMeasure = false;
        }

        if (target) {
          if (!current.ready) {
            current.x = target.x;
            current.y = target.y;
            current.height = target.height;
            current.width = target.height * ASPECT;
            current.frame = target.frame;
            current.arc = target.arc;
            current.solo = target.solo;
            current.tilt = target.tilt;
            current.cutout = target.cutout;
            current.ready = true;
            moved = true;
          } else {
            const before = {
              x: current.x,
              y: current.y,
              height: current.height,
              frame: current.frame,
              arc: current.arc,
              solo: current.solo,
              tilt: current.tilt,
              cutout: current.cutout,
            };

            // When a section that owns the bottle is jumped clear of in one
            // scroll, let the bottle leave the frame immediately instead of
            // easing back across whatever section is now on screen. It still
            // eases in normally whenever the target brings it back.
            if (target.arc <= 0.004) current.arc = 0;
            if (target.solo <= 0.004) current.solo = 0;

            // Coming back up from a section that had snapped the arc away:
            // restore the hero bottles in the same frame instead of easing up
            // from zero, which left the hero cream-only for a beat.
            if (target.arc > 0.004 && (current.arc <= 0.004 || target.arc - current.arc > 0.2)) {
              current.arc = target.arc;
            }

            current.x = approach(current.x, target.x, dt, 7);
            current.y = approach(current.y, target.y, dt, 7);
            current.height = approach(current.height, target.height, dt, 7);
            current.width = current.height * ASPECT;
            current.frame = approach(current.frame, target.frame, dt, 10);
            current.arc = approach(current.arc, target.arc, dt, 8);
            current.solo = approach(current.solo, target.solo, dt, 6);
            current.tilt = approach(current.tilt, target.tilt, dt, 5);
            current.cutout = approach(current.cutout, target.cutout, dt, 6);

            moved =
              Math.abs(current.x - before.x) > 0.03 ||
              Math.abs(current.y - before.y) > 0.03 ||
              Math.abs(current.height - before.height) > 0.03 ||
              Math.abs(current.frame - before.frame) > 0.03 ||
              Math.abs(current.arc - before.arc) > 0.001 ||
              Math.abs(current.solo - before.solo) > 0.001 ||
              Math.abs(current.tilt - before.tilt) > 0.0002 ||
              Math.abs(current.cutout - before.cutout) > 0.001;
          }

          // A frame that finished decoding after the last paint also needs one.
          if (current.arc > 0.004 || current.solo > 0.004) {
            const soloImage = resolveImage(current.frame);
            if (soloImage !== lastSolo) {
              lastSolo = soloImage;
              dirty = true;
            }
          }

          if (moved || dirty) {
            draw();
            dirty = false;
          }
        }
      }

      if (moved || dirty || needsMeasure) schedule();
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', dirtyOnScroll, { passive: true });
    schedule();

    return () => {
      window.cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', dirtyOnScroll);
      unsubscribe();
    };
  }, [totalFrames]);

  return (
    <div className="hero-stage-shell" aria-hidden="true">
      <canvas id="stage" ref={canvasRef} aria-hidden="true" data-ready="true" />
    </div>
  );
}

/* --------------------------------------------------------------- painting */

function paintGround(
  context: CanvasRenderingContext2D,
  box: Box,
  variant: VaigaiVariant,
  alpha: number,
  strong: boolean,
  tilt = 0,
  footY = box.y + box.height * 0.445,
  widthScale = 0.56,
): void {
  const accent = variant.colours.accent;
  const lean = Math.sin(tilt) * box.width * 0.22;
  const flatten = 1 - Math.min(0.22, Math.abs(Math.sin(tilt)) * 0.34);
  const shadowWidth = box.width * widthScale * flatten;

  // Feathered elliptical radial shadow — zero blur filter pass so 60fps stays locked.
  context.save();
  context.translate(box.x + lean, footY);
  context.scale(1, 0.12);
  const shadowGrad = context.createRadialGradient(0, 0, shadowWidth * 0.08, 0, 0, shadowWidth);
  shadowGrad.addColorStop(0, `rgba(13, 42, 28, ${(strong ? 0.34 : 0.14) * alpha})`);
  shadowGrad.addColorStop(0.42, `rgba(13, 42, 28, ${(strong ? 0.15 : 0.05) * alpha})`);
  shadowGrad.addColorStop(0.72, `rgba(13, 42, 28, ${(strong ? 0.05 : 0.02) * alpha})`);
  shadowGrad.addColorStop(1, 'rgba(13, 42, 28, 0)');
  context.fillStyle = shadowGrad;
  context.beginPath();
  context.arc(0, 0, shadowWidth, 0, Math.PI * 2);
  context.fill();

  // A tight, darker contact core so the product rests physically on the surface
  // instead of hovering above it.
  if (strong) {
    const coreWidth = shadowWidth * 0.36;
    const core = context.createRadialGradient(0, 0, 0, 0, 0, coreWidth);
    core.addColorStop(0, `rgba(10, 32, 21, ${0.46 * alpha})`);
    core.addColorStop(0.5, `rgba(10, 32, 21, ${0.2 * alpha})`);
    core.addColorStop(1, 'rgba(10, 32, 21, 0)');
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, coreWidth, 0, Math.PI * 2);
    context.fill();
  } else {
    const restingCore = shadowWidth * 0.42;
    const core = context.createRadialGradient(0, 0, 0, 0, 0, restingCore);
    core.addColorStop(0, `rgba(10, 32, 21, ${0.24 * alpha})`);
    core.addColorStop(0.6, `rgba(10, 32, 21, ${0.08 * alpha})`);
    core.addColorStop(1, 'rgba(10, 32, 21, 0)');
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, restingCore, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  // Feathered radial aura: smooth room-temperature tint around the bottle.
  const radius = box.height * (strong ? 0.54 : 0.4);
  const halo = context.createRadialGradient(box.x, box.y, box.height * 0.04, box.x, box.y, radius);
  halo.addColorStop(0, withAlpha(accent, (strong ? 0.12 : 0.1) * alpha));
  halo.addColorStop(0.45, withAlpha(accent, 0.05 * alpha));
  halo.addColorStop(0.75, withAlpha(accent, 0.015 * alpha));
  halo.addColorStop(1, withAlpha(accent, 0));

  context.save();
  context.fillStyle = halo;
  context.beginPath();
  context.arc(box.x, box.y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();

  if (strong) {
    context.save();
    context.translate(box.x, footY);
    context.scale(1, 0.1);
    const poolGrad = context.createRadialGradient(0, 0, 0, 0, 0, box.width * 0.44);
    poolGrad.addColorStop(0, withAlpha(accent, 0.15 * alpha));
    poolGrad.addColorStop(1, withAlpha(accent, 0));
    context.fillStyle = poolGrad;
    context.beginPath();
    context.arc(0, 0, box.width * 0.44, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

type PaintOptions = {
  seal: boolean;
  tag: boolean;
  /** The image is a product cutout rather than the 600 × 960 bottle frames. */
  cutout: boolean;
};

/**
 * Small cache of graded source plates keyed by image + variant grade.
 *
 * Grading with `context.filter` on every paint was the single most expensive
 * thing on the hero arc and the pinned section. Each unique frame/grade pair
 * is now graded once into an offscreen canvas and blitted cheaply afterwards.
 * The cap keeps decoded frame memory bounded while the five hero bottles stay
 * warm across frames.
 */
const gradedPlates = new Map<string, HTMLCanvasElement>();
const gradedPlateOrder: string[] = [];
const MAX_GRADED_PLATES = 4;

function gradedPlate(image: HTMLImageElement, grade: string): HTMLCanvasElement | null {
  const sw = image.naturalWidth;
  const sh = image.naturalHeight;
  if (sw === 0 || sh === 0) return null;

  const key = `${image.currentSrc || image.src}|${grade}`;
  const cached = gradedPlates.get(key);
  if (cached) return cached;

  const plate = document.createElement('canvas');
  plate.width = sw;
  plate.height = sh;
  const plateCtx = plate.getContext('2d');
  if (!plateCtx) return null;

  plateCtx.filter = grade;
  plateCtx.drawImage(image, 0, 0, sw, sh);
  plateCtx.filter = 'none';

  gradedPlates.set(key, plate);
  gradedPlateOrder.push(key);
  while (gradedPlateOrder.length > MAX_GRADED_PLATES) {
    const oldest = gradedPlateOrder.shift();
    if (oldest) gradedPlates.delete(oldest);
  }
  return plate;
}

/**
 * Draw the glass bottle with a shallow perspective tilt.
 *
 * A rotation about the horizontal axis cannot be expressed by one 2D matrix, so
 * the frame is painted in horizontal strips whose width changes from top to
 * bottom. At ~2% that reads as a bottle tipped a few degrees into the room —
 * enough to stop the pinned bottle looking pasted flat on the farm footage.
 */
function paintGlass(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  grade: string,
  tilt: number,
): void {
  const perspective = Math.sin(tilt) * 0.16;
  const plate = gradedPlate(image, grade);

  if (!plate) {
    context.filter = grade;
    context.drawImage(image, drawX, drawY, drawW, drawH);
    context.filter = 'none';
    return;
  }

  const sw = plate.width;
  const sh = plate.height;

  if (Math.abs(perspective) < 0.0015) {
    context.drawImage(plate, 0, 0, sw, sh, drawX, drawY, drawW, drawH);
    return;
  }

  const strips = 16;
  const srcH = sh / strips;
  const dstH = drawH / strips;
  for (let index = 0; index < strips; index += 1) {
    const t = (index + 0.5) / strips;
    const scale = 1 + perspective * (1 - 2 * t);
    const width = drawW * scale;
    context.drawImage(
      plate,
      0,
      index * srcH,
      sw,
      srcH,
      drawX + (drawW - width) / 2,
      drawY + index * dstH,
      width,
      dstH + 0.6,
    );
  }
}

type Draw = { x: number; y: number; width: number; height: number };

/**
 * Where the visible ink lands inside the bottle box.
 *
 * The glass frames are 600 × 960 and fill the box; a real cutout keeps its own
 * aspect inside the slot. Shared by the painter and by the shadow, so the
 * contact shadow can follow the actual base of the product.
 */
function measureDraw(image: HTMLImageElement, box: Box, cutout: boolean): Draw {
  const natW = image.naturalWidth || box.width;
  const natH = image.naturalHeight || box.height;
  const imgAspect = natW / Math.max(1, natH);
  let width = box.width;
  let height = box.height;
  if (cutout) {
    const maxW = box.width * 1.26;
    const maxH = box.height * 0.86;
    if (maxW / maxH > imgAspect) {
      height = maxH;
      width = height * imgAspect;
    } else {
      width = maxW;
      height = width / imgAspect;
    }
  }
  return {
    x: -width / 2,
    y: -box.height / 2 + (box.height - height) * 0.56,
    width,
    height,
  };
}

function paintBottle(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  box: Box,
  variant: VaigaiVariant,
  alpha: number,
  tilt: number,
  options: PaintOptions,
): void {
  const top = -box.height / 2;
  const half = box.width / 2;
  const draw = measureDraw(image, box, options.cutout);
  const drawX = draw.x;
  const drawY = draw.y;
  const drawW = draw.width;
  const drawH = draw.height;

  context.save();
  context.globalAlpha = clamp(alpha);
  context.translate(box.x, box.y);

  if (options.cutout) {
    if (tilt !== 0) context.rotate(tilt * 0.14);
    paintGlass(context, image, drawX, drawY, drawW, drawH, variant.grade, tilt);
  } else {
    if (tilt !== 0) context.rotate(tilt * 0.18);
    paintGlass(context, image, drawX, drawY, drawW, drawH, variant.grade, tilt);
  }

  // Subtle anti-aliased glass highlight only on the glass milk bottle sequence.
  if (!options.cutout) {
    context.save();
    const glint = context.createLinearGradient(
      -half * 0.32,
      top + box.height * 0.25,
      -half * 0.08,
      top + box.height * 0.72,
    );
    glint.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glint.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
    glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.strokeStyle = glint;
    context.lineWidth = Math.max(1, box.width * 0.012);
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-box.width * 0.13, top + box.height * 0.28);
    context.lineTo(-box.width * 0.13, top + box.height * 0.74);
    context.stroke();
    context.restore();
  }

  if (options.seal) {
    paintSeal(context, box, variant);
  }

  if (options.tag) {
    paintTag(context, box, variant);
  }

  context.restore();
}

/**
 * A coloured seal over the crown of the bottle.
 *
 * The frames already carry a silver cap; this paints the flavour's foil over
 * it, sized to the neck (0.25 of the source width) and pill-ended so the
 * silhouette still matches the photograph.
 */
function paintSeal(context: CanvasRenderingContext2D, box: Box, variant: VaigaiVariant): void {
  const top = -box.height / 2;
  // Measured from the frames: the bottle's crown begins at 18.0% of the frame
  // and the cap band ends at ~21.5%. Sitting the foil on that band is what makes
  // it read as a sealed cap instead of a sticker on the neck.
  const capWidth = box.width * 0.251;
  const capHeight = box.height * 0.0345;
  const capTop = top + box.height * 0.1805;
  const radius = capHeight * 0.42;

  context.save();
  const foil = context.createLinearGradient(0, capTop, 0, capTop + capHeight);
  foil.addColorStop(0, withAlpha(variant.colours.seal, 0.98));
  foil.addColorStop(0.58, withAlpha(variant.colours.seal, 0.94));
  foil.addColorStop(1, withAlpha(variant.colours.onSeal, 0.5));
  context.fillStyle = foil;
  roundedRect(context, -capWidth / 2, capTop, capWidth, capHeight, radius);
  context.fill();

  // A single glint along the top edge, less than a pixel at card size.
  context.fillStyle = withAlpha('#ffffff', 0.34);
  roundedRect(
    context,
    -capWidth / 2 + capWidth * 0.1,
    capTop + capHeight * 0.26,
    capWidth * 0.8,
    Math.max(1, capHeight * 0.11),
    capHeight * 0.05,
  );
  context.fill();
  context.restore();
}

/** A small neck tag hanging off the right of the bottle. */
function paintTag(context: CanvasRenderingContext2D, box: Box, variant: VaigaiVariant): void {
  const top = -box.height / 2;
  const tagHeight = box.height * 0.032;
  const tagWidth = box.width * 0.27;
  const neckX = box.width * 0.105;
  const neckY = top + box.height * 0.207;
  const tagX = box.width * 0.275;
  const tagY = neckY + tagHeight * 0.84;

  context.save();
  context.strokeStyle = withAlpha(variant.colours.ink, 0.42);
  context.lineWidth = Math.max(0.6, box.height * 0.0016);
  context.beginPath();
  context.moveTo(neckX, neckY);
  context.quadraticCurveTo(neckX + tagWidth * 0.12, tagY - tagHeight * 0.5, tagX - tagWidth * 0.42, tagY - tagHeight * 0.3);
  context.stroke();

  context.translate(tagX, tagY);
  context.rotate(-0.12);

  context.save();
  context.shadowColor = withAlpha('#0d2a1c', 0.22);
  context.shadowBlur = tagHeight * 0.7;
  context.shadowOffsetY = tagHeight * 0.22;
  context.fillStyle = withAlpha(variant.colours.seal, 0.97);
  roundedRect(context, -tagWidth / 2, -tagHeight / 2, tagWidth, tagHeight, tagHeight * 0.24);
  context.fill();
  context.restore();

  context.fillStyle = withAlpha(variant.colours.onSeal, 0.9);
  context.font = `600 ${Math.max(6, Math.round(tagHeight * 0.52))}px Archivo, ui-sans-serif, system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(variant.badge, 0, tagHeight * 0.02);
  context.restore();
}

export default BottleStage;
