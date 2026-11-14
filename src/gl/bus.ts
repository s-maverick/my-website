import type { Hud, Stage } from "./stage";

/**
 * The 3D stage loads in its own chunk, after the page shell. Components talk to
 * it through this small relay so none of them has to import three.js.
 */
let stage: Stage | null = null;
let hudListener: ((h: Hud) => void) | null = null;
let started = false;

export const bus = {
  attach(s: Stage | null) {
    stage = s;
    s?.onHud((h) => hudListener?.(h));
    if (s && started) s.start();
  },
  /** the preloader has lifted */
  start() {
    started = true;
    stage?.start();
  },
  onHud(fn: ((h: Hud) => void) | null) {
    hudListener = fn;
  },
  pulse() {
    stage?.pulse();
  },
};

export type { Hud };
