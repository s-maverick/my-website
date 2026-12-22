import { useEffect, useRef } from "react";
import type { FigureKind } from "@/content/projects";
import { useQuality } from "@/lib/quality";
import { gauss, hash, mulberry32 } from "@/lib/random";

/**
 * Small generative figures for the project cards: each kind is a living
 * diagram of what the project does (a nearest-neighbour search, a loss curve,
 * a pipeline…). Drawn on a 2D canvas, seeded per project, and only animated
 * while on screen.
 */

type Ctx = CanvasRenderingContext2D;
type Rng = () => number;
type Fig<D = unknown> = {
  make: (rng: Rng) => D;
  draw: (c: Ctx, w: number, h: number, t: number, d: D) => void;
};

const BLUE = "86,198,247";
const SUN = "255,206,110";
const CORAL = "255,118,92";
const INK = "226,232,242";
const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

// the drawable area: leaves room for the caption at the top of the card
const box = (w: number, h: number) => ({ x: 24, y: 44, w: w - 48, h: h - 68 });

function dot(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, r, 0, 6.2832);
  c.fillStyle = fill;
  c.fill();
}
function ring(c: Ctx, x: number, y: number, r: number, stroke: string, lw = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, 6.2832);
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.stroke();
}
function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, stroke: string, lw = 1) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.stroke();
}
function axes(c: Ctx, b: ReturnType<typeof box>) {
  c.beginPath();
  c.moveTo(b.x, b.y);
  c.lineTo(b.x, b.y + b.h);
  c.lineTo(b.x + b.w, b.y + b.h);
  c.strokeStyle = rgba(INK, 0.18);
  c.lineWidth = 1;
  c.stroke();
}
const loop = (t: number, speed: number, hold = 0.35) => Math.min(1, (t * speed) % (1 + hold));

const retrieval: Fig<{ x: number; y: number }[]> = {
  make(rng) {
    const centers = Array.from({ length: 5 }, () => [0.12 + rng() * 0.76, 0.14 + rng() * 0.72]);
    return Array.from({ length: 70 }, (_, i) => {
      const c = centers[i % centers.length];
      return { x: c[0] + gauss(rng) * 0.07, y: c[1] + gauss(rng) * 0.09 };
    });
  },
  draw(c, w, h, t, pts) {
    const b = box(w, h);
    const qx = b.x + (0.5 + 0.34 * Math.sin(t * 0.55)) * b.w;
    const qy = b.y + (0.5 + 0.3 * Math.sin(t * 0.41 + 1.2)) * b.h;
    const P = pts.map((p) => {
      const x = b.x + p.x * b.w;
      const y = b.y + p.y * b.h;
      return { x, y, d: (x - qx) ** 2 + (y - qy) ** 2 };
    });
    const near = new Set([...P].sort((a, z) => a.d - z.d).slice(0, 5));
    for (const p of P) {
      if (near.has(p)) {
        line(c, qx, qy, p.x, p.y, rgba(BLUE, 0.7));
        dot(c, p.x, p.y, 2.6, rgba(INK, 0.95));
        ring(c, p.x, p.y, 5.5, rgba(BLUE, 0.6));
      } else dot(c, p.x, p.y, 1.7, rgba(INK, 0.3));
    }
    ring(c, qx, qy, 7, rgba(INK, 0.9), 1.2);
    dot(c, qx, qy, 2.4, rgba(INK, 1));
  },
};

const curves: Fig<number[][]> = {
  make: (rng) => [0, 1].map(() => Array.from({ length: 48 }, () => gauss(rng))),
  draw(c, w, h, t, noise) {
    const b = box(w, h);
    axes(c, b);
    const p = loop(t, 0.2);
    const defs = [
      { rgb: BLUE, base: 0.1, amp: 0.78, k: 4.2, n: 0.012 },
      { rgb: SUN, base: 0.2, amp: 0.66, k: 3.1, n: 0.022 },
    ];
    defs.forEach((d, ci) => {
      const steps = 47;
      c.beginPath();
      let hx = 0;
      let hy = 0;
      for (let i = 0; i <= steps; i++) {
        const x = i / steps;
        if (x > p) break;
        const y = d.base + d.amp * Math.exp(-x * d.k) + noise[ci][i] * d.n;
        hx = b.x + x * b.w;
        hy = b.y + (1 - y) * b.h;
        if (i === 0) c.moveTo(hx, hy);
        else c.lineTo(hx, hy);
      }
      c.strokeStyle = rgba(d.rgb, 0.9);
      c.lineWidth = 1.5;
      c.stroke();
      dot(c, hx, hy, 3, rgba(d.rgb, 1));
    });
  },
};

const pipeline: Fig<{ n: number; lift: number[] }> = {
  make: (rng) => ({ n: 6, lift: Array.from({ length: 6 }, () => (rng() - 0.5) * 0.36) }),
  draw(c, w, h, t, d) {
    const b = box(w, h);
    const at = (i: number) => ({
      x: b.x + 10 + (i / (d.n - 1)) * (b.w - 20),
      y: b.y + b.h * (0.5 + d.lift[i]),
    });
    const a = (t * 0.8) % (d.n + 0.6);
    for (let i = 0; i < d.n - 1; i++) {
      const p = at(i);
      const q = at(i + 1);
      line(c, p.x, p.y, q.x, q.y, rgba(INK, 0.18));
      const u = a - i;
      if (u > 0 && u < 1) {
        line(c, p.x, p.y, p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, rgba(SUN, 0.9), 1.5);
        dot(c, p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, 3, rgba(SUN, 1));
      } else if (u >= 1) line(c, p.x, p.y, q.x, q.y, rgba(SUN, 0.55), 1.5);
    }
    for (let i = 0; i < d.n; i++) {
      const p = at(i);
      const done = a >= i;
      c.beginPath();
      c.roundRect(p.x - 8, p.y - 8, 16, 16, 4);
      c.fillStyle = done ? rgba(SUN, 0.16) : "rgba(8,11,16,0.9)";
      c.fill();
      c.strokeStyle = done ? rgba(SUN, 0.9) : rgba(INK, 0.35);
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = rgba(INK, done ? 0.9 : 0.4);
      c.font = "500 12px 'Geist Mono', monospace";
      c.textAlign = "center";
      c.fillText(String(i + 1), p.x, p.y + 25);
    }
  },
};

const matrix: Fig<{ v: number[][]; best: number[] }> = {
  make(rng) {
    const rows = 6;
    const cols = 16;
    const best = Array.from({ length: rows }, () => Math.floor(rng() * cols));
    const v = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, cI) =>
        cI === best[r] ? 1 : Math.max(0, rng() ** 2 - 0.1 * Math.abs(cI - best[r]) * 0.2),
      ),
    );
    return { v, best };
  },
  draw(c, w, h, t, d) {
    const b = box(w, h);
    const rows = d.v.length;
    const cols = d.v[0].length;
    const cw = b.w / cols;
    const ch = b.h / rows;
    const sweep = (t * 1.4) % (rows + 2);
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const on = sweep >= r;
        const hit = on && k === d.best[r];
        c.beginPath();
        c.roundRect(b.x + k * cw + 1.5, b.y + r * ch + 1.5, cw - 3, ch - 3, 2);
        c.fillStyle = hit
          ? rgba(SUN, 0.95)
          : rgba(BLUE, on ? 0.1 + 0.55 * d.v[r][k] : 0.05 + 0.12 * d.v[r][k]);
        c.fill();
      }
  },
};

const turns: Fig<{ wdt: number }[]> = {
  make: (rng) => Array.from({ length: 7 }, () => ({ wdt: 0.32 + rng() * 0.36 })),
  draw(c, w, h, t, bars) {
    const b = box(w, h);
    const rowH = b.h / bars.length;
    const n = Math.floor((t * 1.3) % (bars.length + 3));
    const rail = b.x + 4;
    line(c, rail, b.y + rowH / 2, rail, b.y + b.h - rowH / 2, rgba(INK, 0.14));
    bars.forEach((bar, i) => {
      if (i > n) return;
      const y = b.y + i * rowH + rowH * 0.22;
      const bw = bar.wdt * (b.w - 26);
      const user = i % 2 === 0;
      const x = user ? b.x + 20 : b.x + b.w - bw;
      c.beginPath();
      c.roundRect(x, y, bw, rowH * 0.56, 4);
      c.fillStyle = user ? rgba(INK, 0.2) : rgba(BLUE, 0.5);
      c.fill();
      dot(c, rail, y + rowH * 0.28, 2.5, rgba(SUN, 0.95));
    });
    const last = Math.min(n, bars.length - 1);
    line(c, rail, b.y + rowH / 2, rail, b.y + last * rowH + rowH / 2, rgba(SUN, 0.7), 1.5);
  },
};

const tokens: Fig<{ wdt: number; keep: boolean }[]> = {
  make: (rng) => Array.from({ length: 30 }, () => ({ wdt: 12 + rng() * 26, keep: rng() > 0.32 })),
  draw(c, w, h, t, toks) {
    const b = box(w, h);
    const p = loop(t, 0.22);
    const rowH = 11;
    const flow = (
      list: typeof toks,
      top: number,
      paint: (tk: (typeof toks)[0], i: number) => string,
    ) => {
      let x = b.x;
      let y = top;
      list.forEach((tk, i) => {
        if (x + tk.wdt > b.x + b.w) {
          x = b.x;
          y += rowH + 4;
        }
        if (y + rowH > top + b.h * 0.46) return;
        c.beginPath();
        c.roundRect(x, y, tk.wdt, rowH, 2.5);
        c.fillStyle = paint(tk, i);
        c.fill();
        x += tk.wdt + 4;
      });
    };
    flow(toks, b.y, (tk) => (tk.keep ? rgba(INK, 0.22) : rgba(CORAL, 0.55 * (1 - p * 0.75))));
    line(c, b.x, b.y + b.h * 0.5, b.x + b.w, b.y + b.h * 0.5, rgba(INK, 0.12));
    const kept = toks.filter((k) => k.keep);
    flow(kept, b.y + b.h * 0.56, (_, i) => rgba(SUN, i / kept.length < p ? 0.75 : 0.1));
  },
};

const scatter: Fig<{ x: number; y: number }[]> = {
  make: (rng) =>
    Array.from({ length: 64 }, () => {
      const x = 0.04 + rng() * 0.92;
      return { x, y: Math.min(0.98, Math.max(0.02, x + gauss(rng) * 0.075)) };
    }),
  draw(c, w, h, t, pts) {
    const b = box(w, h);
    axes(c, b);
    const p = loop(t, 0.2);
    for (const q of pts) {
      const a = q.x < p ? 0.75 : 0.12;
      dot(c, b.x + q.x * b.w, b.y + (1 - q.y) * b.h, 2, rgba(BLUE, a));
    }
    line(c, b.x, b.y + b.h, b.x + p * b.w, b.y + (1 - p) * b.h, rgba(SUN, 0.95), 1.5);
    dot(c, b.x + p * b.w, b.y + (1 - p) * b.h, 3, rgba(SUN, 1));
  },
};

const distributions: Fig<{ m1: number; m2: number; s1: number; s2: number }> = {
  make: (rng) => ({
    m1: 0.34 + rng() * 0.06,
    m2: 0.58 + rng() * 0.08,
    s1: 0.1 + rng() * 0.03,
    s2: 0.11 + rng() * 0.04,
  }),
  draw(c, w, h, t, d) {
    const b = box(w, h);
    line(c, b.x, b.y + b.h, b.x + b.w, b.y + b.h, rgba(INK, 0.18));
    const m2 = d.m2 + 0.03 * Math.sin(t * 0.8);
    const bell = (m: number, s: number, rgb: string) => {
      c.beginPath();
      c.moveTo(b.x, b.y + b.h);
      for (let i = 0; i <= 60; i++) {
        const x = i / 60;
        const y = Math.exp(-((x - m) ** 2) / (2 * s * s));
        c.lineTo(b.x + x * b.w, b.y + b.h - y * b.h * 0.82);
      }
      c.lineTo(b.x + b.w, b.y + b.h);
      c.fillStyle = rgba(rgb, 0.14);
      c.fill();
      c.strokeStyle = rgba(rgb, 0.9);
      c.lineWidth = 1.5;
      c.stroke();
      c.setLineDash([3, 4]);
      line(c, b.x + m * b.w, b.y + b.h, b.x + m * b.w, b.y + b.h * 0.12, rgba(rgb, 0.6));
      c.setLineDash([]);
    };
    bell(d.m1, d.s1, BLUE);
    bell(m2, d.s2, SUN);
    const y = b.y + b.h * 0.06;
    line(c, b.x + d.m1 * b.w, y, b.x + m2 * b.w, y, rgba(CORAL, 0.9), 1.2);
    line(c, b.x + d.m1 * b.w, y - 4, b.x + d.m1 * b.w, y + 4, rgba(CORAL, 0.9), 1.2);
    line(c, b.x + m2 * b.w, y - 4, b.x + m2 * b.w, y + 4, rgba(CORAL, 0.9), 1.2);
  },
};

const streams: Fig<{ y0: number; y1: number; o: number }[]> = {
  make: (rng) =>
    Array.from({ length: 7 }, (_, i) => ({
      y0: 0.06 + (i / 6) * 0.88,
      y1: i % 2 ? 0.34 : 0.66,
      o: rng(),
    })),
  draw(c, w, h, t, lanes) {
    const b = box(w, h);
    c.setLineDash([2, 5]);
    for (const x of [1 / 3, 2 / 3]) {
      line(c, b.x + x * b.w, b.y, b.x + x * b.w, b.y + b.h, rgba(INK, 0.16));
    }
    c.setLineDash([]);
    const at = (l: (typeof lanes)[0], u: number) => {
      // ease from the lane's own height to the merged output
      const k = u * u * (3 - 2 * u);
      return { x: b.x + u * b.w, y: b.y + (l.y0 + (l.y1 - l.y0) * k) * b.h };
    };
    for (const l of lanes) {
      c.beginPath();
      for (let i = 0; i <= 30; i++) {
        const p = at(l, i / 30);
        if (i === 0) c.moveTo(p.x, p.y);
        else c.lineTo(p.x, p.y);
      }
      c.strokeStyle = rgba(INK, 0.16);
      c.lineWidth = 1;
      c.stroke();
      for (let k = 0; k < 2; k++) {
        const u = (t * 0.22 + l.o + k * 0.5) % 1;
        const p = at(l, u);
        dot(c, p.x, p.y, 2.4, rgba(u > 2 / 3 ? SUN : u > 1 / 3 ? BLUE : INK, 0.9));
      }
    }
  },
};

const map: Fig<{ grid: number[][]; sites: { x: number; y: number; r: number; bad: boolean }[] }> = {
  make(rng) {
    const grid: number[][] = [];
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 7; j++) {
        if (rng() < 0.12) continue;
        grid.push([(i + 0.5) / 15 + (rng() - 0.5) * 0.02, (j + 0.5) / 7 + (rng() - 0.5) * 0.03]);
      }
    const sites = Array.from({ length: 5 }, (_, i) => ({
      x: 0.12 + (i / 4) * 0.76 + (rng() - 0.5) * 0.08,
      y: 0.25 + rng() * 0.5,
      r: 0.16 + rng() * 0.1,
      bad: i === 3,
    }));
    return { grid, sites };
  },
  draw(c, w, h, t, d) {
    const b = box(w, h);
    for (const g of d.grid) dot(c, b.x + g[0] * b.w, b.y + g[1] * b.h, 1.3, rgba(INK, 0.24));
    d.sites.forEach((s, i) => {
      const rgb = s.bad ? CORAL : BLUE;
      const x = b.x + s.x * b.w;
      const y = b.y + s.y * b.h;
      const r = s.r * b.h * (0.9 + 0.1 * Math.sin(t * 1.2 + i));
      c.beginPath();
      c.arc(x, y, r, 0, 6.2832);
      c.fillStyle = rgba(rgb, 0.1);
      c.fill();
      c.strokeStyle = rgba(rgb, 0.65);
      c.lineWidth = 1;
      c.stroke();
      dot(c, x, y, 2.8, rgba(rgb, 1));
    });
  },
};

const chain: Fig<null> = {
  make: () => null,
  draw(c, w, h, t) {
    const b = box(w, h);
    const s = Math.min(46, b.h * 0.5);
    const gap = 26;
    const step = s + gap;
    const shift = ((t * 0.3) % 1) * step;
    const y = b.y + b.h / 2 - s / 2;
    const count = Math.ceil(b.w / step) + 2;
    c.save();
    c.beginPath();
    c.rect(b.x, b.y - 4, b.w, b.h + 8);
    c.clip();
    for (let i = 0; i < count; i++) {
      const x = b.x + i * step - shift;
      const fresh = i === count - 2;
      const edge = Math.min(1, (x - b.x + s) / s, (b.x + b.w - x) / s);
      const a = Math.max(0, edge);
      line(c, x + s, y + s / 2, x + step, y + s / 2, rgba(INK, 0.3 * a));
      c.beginPath();
      c.roundRect(x, y, s, s, 6);
      c.fillStyle = rgba(fresh ? SUN : BLUE, 0.1 * a);
      c.fill();
      c.strokeStyle = rgba(fresh ? SUN : BLUE, 0.8 * a);
      c.lineWidth = 1.2;
      c.stroke();
      for (let k = 0; k < 3; k++) {
        const lw = s * (0.6 - k * 0.14);
        line(c, x + 9, y + 13 + k * 8, x + 9 + lw, y + 13 + k * 8, rgba(INK, 0.4 * a));
      }
    }
    c.restore();
  },
};

const figures: Record<FigureKind, Fig> = {
  retrieval,
  curves,
  pipeline,
  matrix,
  turns,
  tokens,
  scatter,
  distributions,
  streams,
  map,
  chain,
} as Record<FigureKind, Fig>;

// one shared clock for every figure on screen, ~30 fps
type Entry = { render: (t: number) => void };
const live = new Set<Entry>();
let raf = 0;
let lastPaint = 0;
function frame(now: number) {
  raf = live.size ? requestAnimationFrame(frame) : 0;
  if (now - lastPaint < 33) return;
  lastPaint = now;
  for (const e of live) e.render(now / 1000);
}
function watch(e: Entry, on: boolean) {
  if (on) live.add(e);
  else live.delete(e);
  if (live.size && !raf) raf = requestAnimationFrame(frame);
}

export function Figure({ kind, seed }: { kind: FigureKind; seed: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // weak devices get the finished diagram, not the animation
  const still = useQuality() === "still";

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fig = figures[kind];
    const id = hash(seed);
    const data = fig.make(mulberry32(id));
    const offset = (id % 1000) / 100; // so cards aren't in step with each other
    const reduced = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    const entry: Entry = {
      render(t) {
        if (!w) return;
        ctx.clearRect(0, 0, w, h);
        fig.draw(ctx, w, h, reduced ? 4.2 : t + offset, data);
      },
    };
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      entry.render(performance.now() / 1000);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => watch(entry, e.isIntersecting && !reduced));
    io.observe(canvas);
    return () => {
      ro.disconnect();
      io.disconnect();
      watch(entry, false);
    };
  }, [kind, seed, still]);

  return <canvas ref={ref} aria-hidden className="block size-full" />;
}
