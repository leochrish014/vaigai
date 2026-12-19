/**
 * Session gate for the opening film.
 *
 * The boot script in `app/layout.tsx` reads the same key before first paint and
 * stamps `data-intro="skip"` on `<html>` for returning sessions, so the plate
 * never flashes for a visitor who has already seen it.
 */

export const INTRO_SESSION_KEY = 'vaigai-intro-seen';

export function hasSeenIntro(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    /* Private mode or a blocked store: the film can simply play again. */
  }
}
