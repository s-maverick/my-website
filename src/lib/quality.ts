import { useSyncExternalStore } from "react";

/**
 * How much the visitor's device is asked to draw.
 *  - full:  the whole 3D field
 *  - lite:  the same field with fewer points at a lower resolution, and no blur or grain
 *  - still: no WebGL at all (three.js isn't even downloaded), just a picture of the hero
 *
 * The first guess comes from what the browser says about the device. After that the
 * stage watches its own frame rate and steps down if the guess was too hopeful.
 */
export type Quality = "full" | "lite" | "still";

const SLOW = "sp:3d-slow"; // this device already failed to keep up in this tab

function failedBefore() {
  try {
    return sessionStorage.getItem(SLOW) === "1";
  } catch {
    return false; // private mode
  }
}
function rememberFailure() {
  try {
    sessionStorage.setItem(SLOW, "1");
  } catch {
    /* private mode */
  }
}

const NAME = `(canvas) => {
  const gl = canvas.getContext("webgl2");
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}`;

/**
 * The graphics card's name, null when there is no WebGL, or "" when it can't be told.
 * Waking the card can take a second or two on a weak machine, so a worker does the asking
 * and the page stays free to open.
 */
function gpuName(): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof OffscreenCanvas === "undefined") return resolve("");
    try {
      const url = URL.createObjectURL(
        new Blob([`postMessage((${NAME})(new OffscreenCanvas(1, 1)))`]),
      );
      const worker = new Worker(url);
      const done = (name: string | null) => {
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve(name);
      };
      worker.onmessage = (e: MessageEvent<string | null>) => done(e.data);
      worker.onerror = () => done("");
    } catch {
      resolve("");
    }
  });
}

/** The quick guess, made before anything is on screen. The graphics card is asked later. */
function detect(): Quality {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const memory = nav.deviceMemory ?? 8; // only Chromium reports it
  const cores = nav.hardwareConcurrency ?? 8;
  const net = nav.connection;

  if (failedBefore()) return "still";
  if (net?.saveData || /2g|3g/.test(net?.effectiveType ?? "")) return "still";
  if (memory <= 2 || cores <= 2) return "still";
  return memory <= 4 || cores <= 4 ? "lite" : "full";
}

let current = detect();
const listeners = new Set<() => void>();

function set(q: Quality) {
  if (q === current) return;
  current = q;
  document.documentElement.dataset.fx = q;
  listeners.forEach((l) => l());
}
document.documentElement.dataset.fx = current;

export const quality = {
  get: () => current,
  /** Looks at the graphics card, before three.js is downloaded. */
  async probe() {
    const gpu = await gpuName();
    // no WebGL, or no real graphics card: the processor would have to draw every pixel
    const software = /swiftshader|llvmpipe|softpipe|software|basic render/i;
    if (gpu === null || software.test(gpu)) {
      quality.giveUp();
    } else if (
      current === "full" &&
      /Intel.*HD Graphics|Mali-[4T]|Adreno \(TM\) [2-5]\d\d|PowerVR/i.test(gpu)
    ) {
      set("lite");
    }
    return current;
  },
  /** the stage could not hold a usable frame rate, or lost the graphics card */
  giveUp() {
    rememberFailure();
    set("still");
  },
};

export function useQuality() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
