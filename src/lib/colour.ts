/** Small colour helpers for the canvas, which cannot use CSS colour-mix. */

import type { FlavourColours } from '@/data/vaigaiVariants';
import type { Theme } from '@/lib/i18n';

function channels(hex: string): [number, number, number] | null {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((part) => part + part)
          .join('')
      : value;
  if (full.length !== 6) return null;
  const number = Number.parseInt(full, 16);
  if (!Number.isFinite(number)) return null;
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

/** `weight` is how much of `to` lands in the result: 0 = from, 1 = to. */
export function mixColours(from: string, to: string, weight: number): string {
  const a = channels(from);
  const b = channels(to);
  if (!a || !b) return from;
  const t = Math.min(1, Math.max(0, weight));
  const part = (index: number) => Math.round(a[index]! + (b[index]! - a[index]!) * t);
  return `#${[part(0), part(1), part(2)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Brighter/darker companion used by the light/dark switch and the seals. */
export function shade(hex: string, amount: number): string {
  return amount >= 0 ? mixColours(hex, '#ffffff', amount) : mixColours(hex, '#000000', -amount);
}

/**
 * The flavour's palette, resolved for the visitor's light.
 *
 * Bright mode is the printed label: cream ground, dark ink. Dark mode keeps
 * the product's own accent and seal — the things the eye identifies — and
 * lifts the ground to a near-black green, so the milk still reads as milk
 * instead of the page turning into an inverted photograph.
 */
export function themedColours(colours: FlavourColours, theme: Theme): FlavourColours {
  if (theme === 'bright') return colours;

  const ground = mixColours('#0F2B1D', colours.accent, 0.05);
  return {
    ...colours,
    ground,
    surface: mixColours('#143624', colours.accent, 0.14),
    accent: mixColours(colours.accent, '#F8F4E6', 0.34),
    onAccent: '#0F2B1D',
    ingredient: mixColours(colours.ingredient, '#C89B3C', 0.18),
    ink: '#F4F1E8',
    muted: '#B7C7BB',
    seal: mixColours(colours.seal, '#C89B3C', 0.16),
  };
}

export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((part) => part + part)
          .join('')
      : value;
  const number = Number.parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(number)) return `rgba(246, 224, 22, ${alpha})`;
  const r = (number >> 16) & 255;
  const g = (number >> 8) & 255;
  const b = number & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** `roundRect` without relying on the newest Path2D API. */
export function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.arcTo(x + width, y, x + width, y + r, r);
  context.lineTo(x + width, y + height - r);
  context.arcTo(x + width, y + height, x + width - r, y + height, r);
  context.lineTo(x + r, y + height);
  context.arcTo(x, y + height, x, y + height - r, r);
  context.lineTo(x, y + r);
  context.arcTo(x, y, x + r, y, r);
  context.closePath();
}
