/**
 * A tiny mutable bus between the React sections and the one fixed canvas.
 *
 * The hero owns `heroFrame` / `heroActive` / `heroSweep`; the page owns
 * `active`; the frame loader owns `revision`. The canvas reads them inside its
 * animation loop, so a drag or a decode never has to re-render the whole page.
 */

export type StageBusState = {
  heroFrame: number;
  heroActive: number;
  heroSweep: number;
  active: number;
  revision: number;
};

export const stageBus: StageBusState = {
  heroFrame: 239,
  heroActive: 0,
  heroSweep: 0,
  active: 0,
  revision: 0,
};

const listeners = new Set<() => void>();

/** Ask the canvas to repaint on its next animation frame. */
export function wakeStage(): void {
  for (const listener of listeners) listener();
}

export function subscribeStage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Write the parts that changed (or all of them) and repaint. */
export function writeStage(patch: Partial<StageBusState>): void {
  let changed = false;
  if (patch.heroFrame !== undefined && patch.heroFrame !== stageBus.heroFrame) {
    stageBus.heroFrame = patch.heroFrame;
    changed = true;
  }
  if (patch.heroActive !== undefined && patch.heroActive !== stageBus.heroActive) {
    stageBus.heroActive = patch.heroActive;
    changed = true;
  }
  if (patch.heroSweep !== undefined && patch.heroSweep !== stageBus.heroSweep) {
    stageBus.heroSweep = patch.heroSweep;
    changed = true;
  }
  if (patch.active !== undefined && patch.active !== stageBus.active) {
    stageBus.active = patch.active;
    changed = true;
  }
  if (patch.revision !== undefined) {
    stageBus.revision = patch.revision;
    changed = true;
  }
  if (changed) wakeStage();
}
