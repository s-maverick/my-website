import { gauss, mulberry32 } from "@/lib/random";

/**
 * Every 3D picture on the site is the same set of points, rearranged.
 * A formation is just "where does point i sit, and what colour is it".
 */
export type SceneId =
  | "clusters" // hero: an embedding space with live nearest-neighbour retrieval
  | "dust" // quiet backdrop
  | "boundary" // rule 01: a decision boundary between two classes
  | "contours" // rule 02: loss contours with a descent path
  | "lattice" // rule 03: a structured dataset with a moat around it
  | "streams" // experience / work: signals travelling along lanes
  | "floor" // research: a dot grid receding to the horizon
  | "tunnel"; // contact: rings pulling toward the centre

export type Formation = {
  /** xyz per point */
  pos: Float32Array;
  /** rgb + weight (alpha/size multiplier) per point */
  col: Float32Array;
  /** indices of the points that act as retrievable "chunks" (hero only) */
  anchors?: Uint32Array;
};

type RGB = readonly [number, number, number];
// mild, not neon: these are multiplied by small alphas in the shader
export const BLUE: RGB = [0.3, 0.76, 0.97];
export const GREEN: RGB = [0.33, 0.86, 0.5];
export const CORAL: RGB = [1.0, 0.45, 0.35];
export const WHITE: RGB = [0.8, 0.86, 0.95];

function mixRGB(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function writer(n: number) {
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  let i = 0;
  return {
    pos,
    col,
    get count() {
      return i;
    },
    put(x: number, y: number, z: number, c: RGB, w: number) {
      if (i >= n) return;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      col[i * 4] = c[0];
      col[i * 4 + 1] = c[1];
      col[i * 4 + 2] = c[2];
      col[i * 4 + 3] = w;
      i++;
    },
  };
}

/** Hero. Looks like a UMAP plot: islands and filaments of related vectors. */
function clusters(n: number): Formation {
  const rng = mulberry32(7);
  const w = writer(n);
  const palette: RGB[] = [BLUE, GREEN, WHITE, BLUE, mixRGB(BLUE, GREEN, 0.5), WHITE, GREEN, BLUE];
  const K = 11;
  const defs = Array.from({ length: K }, (_, k) => {
    // spread the centres over an ellipsoid shell so islands don't pile up
    const th = (k / K) * 6.2831853 + rng() * 0.7;
    const rad = 0.55 + rng() * 0.95;
    const c: [number, number, number] = [
      Math.cos(th) * rad * 1.45,
      Math.sin(th) * rad * 1.0,
      (rng() - 0.5) * 1.7,
    ];
    const a: [number, number, number] = [gauss(rng), gauss(rng) * 0.8, gauss(rng) * 0.8];
    const al = Math.hypot(a[0], a[1], a[2]) || 1;
    const len = 0.28 + rng() * 0.6;
    const b: [number, number, number] = [gauss(rng), gauss(rng), gauss(rng)];
    const bl = Math.hypot(b[0], b[1], b[2]) || 1;
    const bend = 0.1 + rng() * 0.38;
    return {
      c,
      a: [(a[0] / al) * len, (a[1] / al) * len, (a[2] / al) * len],
      b: [(b[0] / bl) * bend, (b[1] / bl) * bend, (b[2] / bl) * bend],
      sigma: 0.085 + rng() * 0.1,
      color: k === 4 ? CORAL : palette[k % palette.length],
      share: k === 4 ? 0.35 : 0.6 + rng() * 0.9,
    };
  });
  const total = defs.reduce((s, d) => s + d.share, 0);
  const noise = Math.floor(n * 0.12);
  const clustered = n - noise;
  const anchors: number[] = [];
  for (const d of defs) {
    const m = Math.round((d.share / total) * clustered);
    for (let j = 0; j < m; j++) {
      const s = rng() * 2 - 1;
      const q = s * s - 0.33;
      const sg = d.sigma * (0.55 + 0.9 * Math.abs(s));
      const x = d.c[0] + d.a[0] * s + d.b[0] * q + gauss(rng) * sg;
      const y = d.c[1] + d.a[1] * s + d.b[1] * q + gauss(rng) * sg;
      const z = d.c[2] + d.a[2] * s + d.b[2] * q + gauss(rng) * sg;
      if (w.count < n && j % 80 === 0) anchors.push(w.count);
      w.put(x, y, z, mixRGB(d.color, WHITE, rng() * 0.35), 0.4 + rng() * 0.45);
    }
  }
  // sparse background vectors
  while (w.count < n) {
    w.put(gauss(rng) * 1.9, gauss(rng) * 1.25, gauss(rng) * 1.2, WHITE, 0.22 + rng() * 0.25);
  }
  return { pos: w.pos, col: w.col, anchors: Uint32Array.from(anchors) };
}

function dust(n: number): Formation {
  const rng = mulberry32(11);
  const w = writer(n);
  while (w.count < n) {
    w.put(
      (rng() * 2 - 1) * 8,
      (rng() * 2 - 1) * 4.6,
      -7 + rng() * 9.5,
      rng() < 0.22 ? BLUE : rng() < 0.08 ? GREEN : WHITE,
      0.25 + rng() * 0.4,
    );
  }
  return { pos: w.pos, col: w.col };
}

/** Rule 01: two classes and the surface that separates them. */
function boundary(n: number): Formation {
  const rng = mulberry32(23);
  const w = writer(n);
  const f = (x: number) => 0.42 * Math.sin(1.5 * x + 0.4) + 0.14 * x;
  const sheet = Math.floor(n * 0.1);
  for (let i = 0; i < sheet; i++) {
    const x = (rng() * 2 - 1) * 2.15;
    w.put(x, f(x), (rng() * 2 - 1) * 0.75, CORAL, 0.75 + rng() * 0.25);
  }
  const gap = 0.16;
  while (w.count < n) {
    const x = Math.max(-2.2, Math.min(2.2, gauss(rng) * 1.0));
    let y = Math.max(-1.5, Math.min(1.5, gauss(rng) * 0.72));
    const z = gauss(rng) * 0.36;
    let d = y - f(x);
    if (Math.abs(d) < gap) {
      d = (d >= 0 ? 1 : -1) * (gap + rng() * 0.08);
      y = f(x) + d;
    }
    w.put(x, y, z, mixRGB(d > 0 ? BLUE : GREEN, WHITE, rng() * 0.3), 0.5 + rng() * 0.4);
  }
  return { pos: w.pos, col: w.col };
}

/** Rule 02: contour lines of a loss bowl, and the stepped path that walks down to its minimum. */
function contours(n: number): Formation {
  const rng = mulberry32(31);
  const w = writer(n);
  const rot = 0.12;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const place = (r: number, th: number): [number, number, number] => {
    const ex = r * 1.3 * Math.cos(th);
    const ez = r * 0.84 * Math.sin(th);
    return [ex * cr - ez * sr, 0.3 * r * r - 0.62, ex * sr + ez * cr];
  };
  // descent path: big steps first, smaller as it converges
  const steps: [number, number, number][] = [];
  let r = 1.86;
  let th = 0.5;
  for (let k = 0; k < 8; k++) {
    steps.push(place(r, th));
    r *= 0.66;
    th += k % 2 === 0 ? 2.2 : -1.5;
  }
  steps.push(place(0, 0));
  const lift = 0.05; // the path floats just above the surface
  const pathN = Math.floor(n * 0.07);
  for (let i = 0; i < pathN; i++) {
    const u = rng() * (steps.length - 1);
    const k = Math.floor(u);
    const t = u - k;
    const a = steps[k];
    const b = steps[k + 1];
    w.put(
      a[0] + (b[0] - a[0]) * t + gauss(rng) * 0.006,
      a[1] + (b[1] - a[1]) * t + lift,
      a[2] + (b[2] - a[2]) * t + gauss(rng) * 0.006,
      CORAL,
      0.75,
    );
  }
  // a marker at every step taken
  const dotN = Math.floor(n * 0.035);
  for (let i = 0; i < dotN; i++) {
    const k = i % steps.length;
    const sgm = k === steps.length - 1 ? 0.035 : 0.022;
    w.put(
      steps[k][0] + gauss(rng) * sgm,
      steps[k][1] + lift + gauss(rng) * sgm * 0.5,
      steps[k][2] + gauss(rng) * sgm,
      k === steps.length - 1 ? GREEN : WHITE,
      0.7,
    );
  }
  const rings = 9;
  const radii = Array.from({ length: rings }, (_, j) => 0.24 + 0.2 * j);
  const rsum = radii.reduce((a, v) => a + v, 0);
  const remaining = n - w.count;
  radii.forEach((rj, j) => {
    const m = Math.floor((rj / rsum) * remaining);
    for (let i = 0; i < m; i++) {
      const p = place(rj + gauss(rng) * 0.005, rng() * 6.2831853);
      w.put(p[0], p[1], p[2], mixRGB(BLUE, WHITE, j / rings), 0.4 + rng() * 0.3);
    }
  });
  // whatever is left over from rounding: faint dust around the bowl
  while (w.count < n) {
    w.put(gauss(rng) * 1.8, -0.2 + rng() * 1.2, gauss(rng) * 1.4, WHITE, 0.15);
  }
  return { pos: w.pos, col: w.col };
}

/** Rule 03: an ordered block of data, and the moat dug around it. */
function lattice(n: number): Formation {
  const rng = mulberry32(43);
  const w = writer(n);
  const g = 10;
  const side = 1.5;
  const nodes = g * g * g;
  // several points share each lattice node, so every node reads as one crisp light
  const cubeN = Math.floor(n * 0.52);
  for (let q = 0; q < cubeN; q++) {
    const id = q % nodes;
    const i = id % g;
    const j = Math.floor(id / g) % g;
    const k = Math.floor(id / (g * g));
    const edge = [i, j, k].filter((v) => v === 0 || v === g - 1).length;
    w.put(
      (i / (g - 1) - 0.5) * side + gauss(rng) * 0.003,
      (j / (g - 1) - 0.5) * side + gauss(rng) * 0.003,
      (k / (g - 1) - 0.5) * side + gauss(rng) * 0.003,
      edge >= 2 ? WHITE : mixRGB(BLUE, WHITE, 0.3),
      edge >= 2 ? 0.6 : edge === 1 ? 0.32 : 0.16,
    );
  }
  // the moat: a square channel around the block, level with its base
  const inner = 1.16;
  const outer = 1.5;
  while (w.count < n) {
    const x = (rng() * 2 - 1) * outer;
    const z = (rng() * 2 - 1) * outer;
    if (Math.abs(x) < inner && Math.abs(z) < inner) continue;
    const rim = Math.max(Math.abs(x), Math.abs(z)) > outer - 0.03;
    w.put(x, -side / 2 + gauss(rng) * 0.012, z, rim ? WHITE : GREEN, rim ? 0.45 : 0.4);
  }
  return { pos: w.pos, col: w.col };
}

/** Experience / work: lanes of signal that pinch together and fan out, like layers. */
function streams(n: number): Formation {
  const rng = mulberry32(57);
  const w = writer(n);
  const lanes = 44;
  const defs = Array.from({ length: lanes }, (_, l) => ({
    y: (rng() * 2 - 1) * 3.3,
    z: -5.5 + rng() * 6.5,
    a1: 0.12 + rng() * 0.4,
    f1: 0.35 + rng() * 0.55,
    p1: rng() * 6.28,
    a2: 0.04 + rng() * 0.12,
    f2: 1.1 + rng() * 1.4,
    p2: rng() * 6.28,
    color: l % 13 === 5 ? CORAL : l % 4 === 1 ? GREEN : l % 3 === 0 ? BLUE : WHITE,
    wgt: 0.4 + rng() * 0.45,
  }));
  while (w.count < n) {
    const d = defs[Math.floor(rng() * lanes)];
    const x = (rng() * 2 - 1) * 8.5;
    const pinch = 0.52 + 0.48 * Math.cos(x * 0.5);
    w.put(
      x,
      (d.y + d.a1 * Math.sin(x * d.f1 + d.p1) + d.a2 * Math.sin(x * d.f2 + d.p2)) * pinch,
      d.z + 0.35 * Math.sin(x * 0.6 + d.p2),
      d.color,
      d.wgt,
    );
  }
  return { pos: w.pos, col: w.col };
}

/** Research: a regular grid of points running to the horizon, gently rolling. */
function floor(n: number): Formation {
  const rng = mulberry32(61);
  const w = writer(n);
  const g = Math.floor(Math.sqrt(n * 0.94));
  for (let i = 0; i < g; i++)
    for (let j = 0; j < g; j++) {
      const x = (i / (g - 1) - 0.5) * 17;
      const z = -13 + (j / (g - 1)) * 15.5;
      const y =
        -1.5 + 0.16 * Math.sin(x * 0.8) * Math.cos(z * 0.6) + 0.07 * Math.sin(x * 2.1 + z * 1.6);
      const major = i % 8 === 0 || j % 8 === 0;
      w.put(x, y, z, major ? BLUE : WHITE, major ? 0.75 : 0.3);
    }
  while (w.count < n) {
    w.put((rng() * 2 - 1) * 8, -0.6 + rng() * 4.5, -7 + rng() * 8, WHITE, 0.2 + rng() * 0.25);
  }
  return { pos: w.pos, col: w.col };
}

/** Contact: rings receding into the screen. The form sits in the empty middle. */
function tunnel(n: number): Formation {
  const rng = mulberry32(73);
  const w = writer(n);
  const rings = 64;
  const per = Math.floor((n * 0.9) / rings);
  for (let r = 0; r < rings; r++) {
    const z = 3 - r * 0.42;
    const rad = 2.5 + 0.22 * Math.sin(r * 0.55);
    const c = mixRGB(BLUE, GREEN, r / rings);
    for (let i = 0; i < per; i++) {
      const th = (i / per) * 6.2831853 + r * 0.09 + gauss(rng) * 0.004;
      w.put(Math.cos(th) * rad * 1.25, Math.sin(th) * rad, z, c, i % 9 === 0 ? 0.95 : 0.45);
    }
  }
  while (w.count < n) {
    const th = rng() * 6.2831853;
    const rad = 2.9 + rng() * 2.6;
    w.put(Math.cos(th) * rad * 1.25, Math.sin(th) * rad, 3 - rng() * 26, WHITE, 0.2 + rng() * 0.2);
  }
  return { pos: w.pos, col: w.col };
}

const builders: Record<SceneId, (n: number) => Formation> = {
  clusters,
  dust,
  boundary,
  contours,
  lattice,
  streams,
  floor,
  tunnel,
};

export function buildFormation(id: SceneId, n: number): Formation {
  return builders[id](n);
}

/** Where the formation sits on screen and how it behaves. `x`/`y` are fractions of the half-viewport. */
export type Placement = {
  x: number;
  y: number;
  scale: number;
  rx: number;
  ry: number;
  /** radians per second around y */
  spin: number;
  dim: number;
  /** travelling brightness pulses: amplitude, spatial frequency, speed, direction */
  wave: number;
  waveK: number;
  waveSpeed: number;
  waveDir: readonly [number, number, number];
};

const base: Placement = {
  x: 0,
  y: 0,
  scale: 1,
  rx: 0,
  ry: 0,
  spin: 0,
  dim: 1,
  wave: 0,
  waveK: 1,
  waveSpeed: 1,
  waveDir: [1, 0, 0],
};

/**
 * `wide` = there is a free column beside the text to put the figure in.
 * `fit` (viewport width / 1440, clamped) shrinks the figures and nudges them
 * outward on smaller laptops so they keep clear of the text.
 */
export function placementFor(id: SceneId, wide: boolean, fit = 1): Placement {
  const p = rawPlacement(id, wide);
  if (wide && p.x !== 0) {
    p.scale *= fit;
    p.x += (1 - fit) * 0.24;
  }
  return p;
}

function rawPlacement(id: SceneId, wide: boolean): Placement {
  switch (id) {
    case "clusters":
      return wide
        ? { ...base, x: 0.45, y: 0.05, scale: 0.96, rx: 0.1, spin: 0.045, dim: 1 }
        : { ...base, x: 0.34, y: 0.5, scale: 0.6, rx: 0.1, spin: 0.045, dim: 0.7 };
    case "dust":
      return { ...base, dim: wide ? 0.55 : 0.4, spin: 0.01 };
    case "boundary":
      return wide
        ? { ...base, x: 0.48, scale: 0.92, rx: 0.12, ry: -0.35, spin: 0, dim: 1 }
        : { ...base, y: -0.55, scale: 0.6, rx: 0.12, ry: -0.3, dim: 0.5 };
    case "contours":
      return wide
        ? { ...base, x: 0.47, y: 0.06, scale: 0.8, rx: 0.86, ry: 0, spin: 0, dim: 1 }
        : { ...base, y: -0.55, scale: 0.56, rx: 0.86, dim: 0.5 };
    case "lattice":
      return wide
        ? { ...base, x: 0.47, y: 0.04, scale: 0.84, rx: 0.5, ry: 0.6, spin: 0.07, dim: 1 }
        : { ...base, y: -0.55, scale: 0.52, rx: 0.5, ry: 0.6, spin: 0.07, dim: 0.5 };
    case "streams":
      return {
        ...base,
        dim: wide ? 0.5 : 0.34,
        wave: 1.6,
        waveK: 1.15,
        waveSpeed: 1.5,
        waveDir: [1, 0, 0],
      };
    case "floor":
      return {
        ...base,
        dim: wide ? 0.62 : 0.45,
        wave: 1.3,
        waveK: 1.4,
        waveSpeed: 1.6,
        waveDir: [0, 0, 1],
      };
    case "tunnel":
      return {
        ...base,
        dim: wide ? 0.72 : 0.5,
        wave: 1.5,
        waveK: 0.9,
        waveSpeed: 2.2,
        waveDir: [0, 0, -1],
      };
  }
}
