import { useEffect, useRef } from "react";
import { useFinePointer } from "@/lib/hooks";

/**
 * The pointer carries a light. Three layers follow the mouse at different speeds:
 *  - a wide, soft glow that sits behind the content and lights the page,
 *  - a small bright core that stays right on the pointer,
 *  - a ring that trails behind and opens up over anything clickable.
 * The real cursor stays visible; this is an accent, not a replacement.
 */
export function Cursor() {
  const fine = useFinePointer();
  const glow = useRef<HTMLDivElement>(null);
  const core = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fine) return;
    const g = glow.current!;
    const c = core.current!;
    const r = ring.current!;
    const layers = [g, c, r];
    // target, then each layer's own eased position
    let tx = 0;
    let ty = 0;
    let gx = 0;
    let gy = 0;
    let rx = 0;
    let ry = 0;
    let scale = 1;
    let ts = 1;
    let over = false;
    let pressed = false;
    let seen = false;
    let raf = 0;

    const target = () => (pressed ? 0.7 : over ? 1.9 : 1);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        gx = rx = tx;
        gy = ry = ty;
        for (const l of layers) l.style.opacity = "1";
      }
      over = !!(e.target as Element | null)?.closest?.("a, button, [data-cursor]");
      ts = target();
      r.dataset.on = c.dataset.on = over ? "1" : "0";
      wake();
    };
    const down = () => {
      pressed = true;
      ts = target();
      wake();
    };
    const up = () => {
      pressed = false;
      ts = target();
      wake();
    };
    const leave = () => {
      seen = false;
      for (const l of layers) l.style.opacity = "0";
    };
    // runs only while something is still catching up with the mouse
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      gx += (tx - gx) * 0.09;
      gy += (ty - gy) * 0.09;
      rx += (tx - rx) * 0.2;
      ry += (ty - ry) * 0.2;
      scale += (ts - scale) * 0.2;
      g.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%)`;
      c.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;
      const rest =
        Math.abs(tx - gx) + Math.abs(ty - gy) + Math.abs(tx - rx) + Math.abs(ty - ry) < 0.3 &&
        Math.abs(ts - scale) < 0.004;
      raf = rest ? 0 : requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <>
      {/* z-[2]: above the 3D field, below the page content */}
      <div
        ref={glow}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[2] size-[34rem] rounded-full opacity-0 transition-opacity duration-700"
        style={{
          background:
            "radial-gradient(closest-side, oklch(0.8 0.15 220 / 0.13), oklch(0.8 0.15 220 / 0.04) 55%, transparent)",
        }}
      />
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[70] size-9 rounded-full border border-white/30 opacity-0 transition-[opacity,border-color,background-color,box-shadow] duration-300 data-[on='1']:border-blue/80 data-[on='1']:bg-blue/10 data-[on='1']:shadow-[0_0_22px_-2px_var(--color-blue)]"
      />
      <div
        ref={core}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[70] size-1.5 rounded-full bg-white opacity-0 shadow-[0_0_10px_2px_var(--color-blue),0_0_28px_8px_oklch(0.8_0.15_220/0.45)] transition-opacity duration-300"
      />
    </>
  );
}
