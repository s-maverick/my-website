import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useQuality } from "@/lib/quality";

const FONT = (px: number) => `600 ${px}px Geist, system-ui, sans-serif`;
const TRACK = -0.03; // letter spacing, in em
const FRAME = 1000 / 30;

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

/**
 * The name as a window onto a welding arc: a white-blue light with drifting smoke and
 * orange sparks, falling off to dark navy at the ends. Everything is drawn on one canvas
 * and then cut to the shape of the letters. It draws only while it is on screen, and the
 * light follows the mouse when there is one.
 */
export function GlowName({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const frozen = useQuality() === "still" || !!reduce;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const mask = document.createElement("canvas");
    // the soft light needs no detail: drawn tiny, then stretched
    const soft = document.createElement("canvas");
    const s = soft.getContext("2d")!;
    soft.width = 256;
    soft.height = 48;

    let W = 0; // css pixels
    let H = 0;
    let raf = 0;
    let last = 0;
    let time = 4;
    let visible = false;
    let gone = false;
    let arc = 0.5; // where the light is, 0 to 1 across the name
    let mouse: number | null = null;
    let power = 0.9;
    let powerTo = 0.9;
    let powerAt = 0;
    let sparks: Spark[] = [];

    /** Sizes the letters to the full width and prepares their cut-out. */
    const layout = () => {
      W = canvas.clientWidth;
      if (!W) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const m = mask.getContext("2d")!;
      const set = (px: number) => {
        m.font = FONT(px);
        if ("letterSpacing" in m) m.letterSpacing = `${px * TRACK}px`;
      };
      set(100);
      const probe = m.measureText(text);
      const size = (100 * W) / (probe.actualBoundingBoxRight + probe.actualBoundingBoxLeft);
      const k = size / 100;
      H = Math.ceil((probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent) * k) + 2;
      canvas.style.height = `${H}px`;
      canvas.width = mask.width = Math.round(W * dpr);
      canvas.height = mask.height = Math.round(H * dpr);
      m.scale(dpr, dpr);
      set(size);
      m.fillText(text, probe.actualBoundingBoxLeft * k, probe.actualBoundingBoxAscent * k + 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const blob = (x: number, y: number, rx: number, ry: number, rgb: string, a: number) => {
      s.save();
      s.translate(x, y);
      s.scale(rx, ry);
      const g = s.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      s.fillStyle = g;
      s.fillRect(-1, -1, 2, 2);
      s.restore();
    };

    const draw = () => {
      const w = soft.width;
      const h = soft.height;
      const x = arc * w;
      s.globalCompositeOperation = "source-over";
      s.fillStyle = "rgb(7,13,52)"; // the unlit letters: navy, still readable on black
      s.fillRect(0, 0, w, h);
      s.globalCompositeOperation = "lighter";
      blob(x, h * 0.5, w * 0.62, h * 2.6, "22,58,190", 0.8 * power);
      blob(x, h * 0.45, w * 0.3, h * 1.7, "72,112,215", 0.72 * power);
      // smoke: slow pale and dark patches sliding through the light
      for (let i = 0; i < 9; i++) {
        const dir = i % 2 ? 1 : -1;
        const px = (((i * 0.377 + dir * time * (0.012 + i * 0.0016)) % 1) + 1) % 1;
        const near = Math.max(0, 1 - Math.abs(px - arc) * 2.1);
        const py = h * (0.5 + 0.42 * Math.sin(time * 0.35 + i * 2.1));
        s.globalCompositeOperation = i % 3 ? "lighter" : "source-over";
        blob(
          px * w,
          py,
          w * (0.045 + (i % 4) * 0.016),
          h * (0.4 + (i % 3) * 0.16),
          i % 3 ? "165,180,255" : "5,12,62",
          (i % 3 ? 0.62 : 0.95) * near * power,
        );
      }
      s.globalCompositeOperation = "lighter";
      // a warm trace on one side, where the sparks land
      blob(x - w * 0.2, h * 0.95, w * 0.12, h * 0.6, "215,95,45", 0.6 * power);
      blob(x, h * 0.42, w * 0.13, h * 1.25, "255,240,250", Math.min(1, 1.1 * power));

      ctx.globalCompositeOperation = "source-over";
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(soft, 0, 0, W, H);
      ctx.lineCap = "round";
      for (const p of sparks) {
        const a = 1 - p.life / p.max;
        ctx.strokeStyle = `rgba(255,${Math.round(120 + 70 * a)},${Math.round(40 + 60 * a)},${Math.min(1, a * 1.6)})`;
        ctx.lineWidth = Math.max(1.2, H * 0.016);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(mask, 0, 0, W, H);
    };

    const step = (dt: number) => {
      time += dt;
      const to = mouse ?? 0.52 + 0.24 * Math.sin(time * 0.32) + 0.06 * Math.sin(time * 0.83);
      arc += (to - arc) * Math.min(1, dt * (mouse === null ? 1.2 : 4));
      // it shimmers rather than flashes: strong flicker is unpleasant and unsafe for some
      if (time > powerAt) {
        powerTo = 0.76 + Math.random() * 0.26;
        powerAt = time + 0.25 + Math.random() * 0.5;
      }
      power += (powerTo - power) * Math.min(1, dt * 5);

      if (sparks.length < 46 && Math.random() < dt * 26) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = W * (0.16 + Math.random() * 0.5);
          sparks.push({
            x: arc * W,
            y: H * (0.35 + Math.random() * 0.3),
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.4,
            life: 0,
            max: 0.6 + Math.random() * 0.9,
          });
        }
      }
      for (const p of sparks) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += H * 1.1 * dt;
        if (p.y > H && p.vy > 0) p.vy *= -0.45; // bounces off the floor
      }
      sparks = sparks.filter((p) => p.life < p.max);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < FRAME - 2) return;
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
    };
    const play = () => {
      cancelAnimationFrame(raf);
      if (visible && !frozen) raf = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      play();
    });
    let width = 0;
    const size = new ResizeObserver(() => {
      if (canvas.clientWidth === width) return;
      width = canvas.clientWidth;
      layout();
    });
    seen.observe(canvas);
    size.observe(canvas);
    // measured again once the real font is in
    document.fonts.load(FONT(100), text).then(
      () => !gone && layout(),
      () => {},
    );

    const area = canvas.closest("footer") ?? canvas;
    const move = (e: Event) => {
      const p = e as PointerEvent;
      if (p.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      mouse = Math.min(1, Math.max(0, (p.clientX - r.left) / r.width));
    };
    const leave = () => (mouse = null);
    area.addEventListener("pointermove", move, { passive: true });
    area.addEventListener("pointerleave", leave);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      seen.disconnect();
      size.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [text, frozen]);

  // the height is a close guess until the letters are measured
  return <canvas ref={ref} aria-hidden className={`block aspect-[6/1] w-full ${className}`} />;
}
