import { useEffect, useRef } from "react";
import { groupColor } from "@/content/stack";
import { label as nice } from "@/lib/label";
import { useQuality } from "@/lib/quality";

type Node = { x: number; y: number; z: number; label: string; group: number; hub: number };

// twelve directions, evenly spread: the corners of an icosahedron, tipped over a little
const PHI = (1 + Math.sqrt(5)) / 2;
const DIRS = [
  [0, 1, PHI],
  [1, PHI, 0],
  [PHI, 0, 1],
  [0, -1, PHI],
  [PHI, 0, -1],
  [1, -PHI, 0],
  [0, -1, -PHI],
  [-1, -PHI, 0],
  [-PHI, 0, -1],
  [0, 1, -PHI],
  [-1, PHI, 0],
  [-PHI, 0, 1],
].map(([x, y, z]) => {
  // a small tilt so no ring sits exactly edge-on
  const y2 = y * 0.96 - z * 0.28;
  const z2 = y * 0.28 + z * 0.96;
  const l = Math.hypot(x, y2, z2);
  return [x / l, y2 / l, z2 / l];
});

const HUB_R = 0.95;
const HOLD_MS = 3400;
const RING_R = 0.56;

/** Each group is a hub with its tools on a ring around it, facing outward. */
function build(groups: { label: string; items: string[] }[]) {
  const nodes: Node[] = [];
  groups.forEach((g, gi) => {
    const [hx, hy, hz] = DIRS[gi % DIRS.length];
    // two directions at right angles to the hub's
    const up = Math.abs(hy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [hy * up[2] - hz * up[1], hz * up[0] - hx * up[2], hx * up[1] - hy * up[0]];
    const ul = Math.hypot(u[0], u[1], u[2]);
    u = u.map((c) => c / ul);
    const v = [hy * u[2] - hz * u[1], hz * u[0] - hx * u[2], hx * u[1] - hy * u[0]];
    const hub = nodes.length;
    nodes.push({ x: hx * HUB_R, y: hy * HUB_R, z: hz * HUB_R, label: g.label, group: gi, hub: -1 });
    g.items.forEach((label, i) => {
      const th = (i / g.items.length) * 6.2831853 + 0.4;
      const c = Math.cos(th) * RING_R;
      const s = Math.sin(th) * RING_R;
      nodes.push({
        x: hx * HUB_R + u[0] * c + v[0] * s,
        y: hy * HUB_R + u[1] * c + v[1] * s,
        z: hz * HUB_R + u[2] * c + v[2] * s,
        label,
        group: gi,
        hub,
      });
    });
  });
  return nodes;
}

/** Breaks a label onto two lines at the space nearest its middle when it is wider than `room`. */
function splitToFit(ctx: CanvasRenderingContext2D, label: string, room: number) {
  if (ctx.measureText(label).width <= room || !label.includes(" ")) return [label];
  const mid = label.length / 2;
  let at = -1;
  for (let i = 0; i < label.length; i++) {
    if (label[i] === " " && (at < 0 || Math.abs(i - mid) < Math.abs(at - mid))) at = i;
  }
  return [label.slice(0, at), label.slice(at + 1)];
}

/** The yaw and pitch that turn group `gi` to face the viewer. */
function facing(gi: number) {
  const [hx, hy, hz] = DIRS[gi % DIRS.length];
  return { ay: Math.atan2(-hx, hz), ax: Math.atan2(hy, Math.hypot(hx, hz)) };
}

/**
 * The toolchain as a small embedding space: six clusters you can spin.
 * Whichever cluster faces you shows its labels; hovering a card beside the
 * figure turns that group to the front.
 */
export function SkillSpace({
  groups,
  active,
  onActive,
  onFront,
}: {
  groups: { label: string; items: string[] }[];
  active: number | null;
  onActive: (g: number | null) => void;
  /** called whenever a different group turns to face the viewer */
  onFront?: (g: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useQuality() === "still";
  const activeRef = useRef(active);
  activeRef.current = active;
  const onActiveRef = useRef(onActive);
  onActiveRef.current = onActive;
  const onFrontRef = useRef(onFront);
  onFrontRef.current = onFront;
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const nodes = build(groups);
    const reduced = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const proj = nodes.map(() => ({ x: 0, y: 0, z: 0 }));
    const order = nodes.map((_, i) => i);
    const glow = groups.map(() => 0.6);

    let w = 0;
    let h = 0;
    const start = facing(0);
    let ay = start.ay;
    let ax = start.ax;
    let vy = 0;
    let vx = 0;
    let dragging = false;
    let inside = false; // the mouse is over the figure itself
    let px = 0;
    let py = 0;
    let visible = false;
    let raf = 0;
    let last = 0;
    let frontGroup = -1;
    let tour = 0; // the group the idle tour is showing
    let holdUntil = performance.now() + HOLD_MS;

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const act = activeRef.current;
      let settled = true;
      if (!dragging) {
        ay += vy;
        ax += vx;
        vy *= 0.92;
        vx *= 0.92;
        if (Math.abs(vy) + Math.abs(vx) > 1e-4) settled = false;
        if (act !== null && !inside) {
          // a card is hovered: turn its group to the front
          const t = facing(act);
          const d = Math.atan2(Math.sin(t.ay - ay), Math.cos(t.ay - ay));
          ay += d * 0.1;
          ax += (t.ax - ax) * 0.1;
          if (Math.abs(d) + Math.abs(t.ax - ax) > 0.002) settled = false;
          tour = act;
          holdUntil = now + HOLD_MS;
        } else if (!inside && !reduced) {
          // idle: step from one group to the next, pausing on each so its labels can be read
          if (now > holdUntil) {
            tour = (tour + 1) % groups.length;
            holdUntil = now + HOLD_MS;
          }
          const t = facing(tour);
          const d = Math.atan2(Math.sin(t.ay - ay), Math.cos(t.ay - ay));
          ay += d * Math.min(1, dt * 2.6);
          ax += (t.ax - ax) * Math.min(1, dt * 2.6);
        }
      }
      ax = Math.max(-1.3, Math.min(1.3, ax));
      const cy = Math.cos(ay);
      const sy = Math.sin(ay);
      const cx = Math.cos(ax);
      const sx = Math.sin(ax);
      const narrow = w < 420;
      const R = Math.min(w, h) * (narrow ? 0.27 : 0.27);
      const D = 5;
      nodes.forEach((n, i) => {
        const x = n.x * cy + n.z * sy;
        const z0 = -n.x * sy + n.z * cy;
        const y = n.y * cx - z0 * sx;
        const z = n.y * sx + z0 * cx;
        const s = D / (D - z);
        proj[i].x = w / 2 + x * R * s;
        proj[i].y = h / 2 - y * R * s;
        proj[i].z = z;
      });
      order.sort((a, b) => proj[a].z - proj[b].z);
      // tell the header which group is in front
      let lead = -1;
      let leadZ = 0.7;
      nodes.forEach((n, i) => {
        if (n.hub < 0 && proj[i].z > leadZ) {
          leadZ = proj[i].z;
          lead = n.group;
        }
      });
      if (lead >= 0 && lead !== frontGroup) {
        frontGroup = lead;
        onFrontRef.current?.(lead);
      }

      glow.forEach((g, i) => {
        const target = act === null ? 0.6 : act === i ? 1 : 0.14;
        glow[i] = g + (target - g) * 0.16;
        if (Math.abs(target - glow[i]) > 0.01) settled = false;
      });

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      ctx.textBaseline = "middle";
      for (const i of order) {
        const n = nodes[i];
        const p = proj[i];
        const g = glow[n.group];
        const rgb = groupColor(n.group);
        const depth = 0.35 + 0.65 * Math.min(1, Math.max(0, (p.z + 1.4) / 2.8));
        if (n.hub < 0) {
          ctx.fillStyle = `rgba(${rgb},${Math.min(1, depth * (0.5 + g * 0.7))})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, 6.2832);
          ctx.fill();
          ctx.strokeStyle = `rgba(${rgb},${0.45 * g * depth})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 9, 0, 6.2832);
          ctx.stroke();
          // the hub's name only shows once the group has turned toward the viewer
          const front = Math.min(1, Math.max(0, (p.z - 0.62) / 0.25));
          if (front > 0.02 && !narrow) {
            ctx.font = '600 13px "Geist", sans-serif';
            ctx.textAlign = "center";
            ctx.fillStyle = `rgba(${rgb},${front * Math.min(1, 0.4 + g)})`;
            ctx.fillText(nice(n.label), p.x, p.y + 22);
          }
          continue;
        }
        const hub = proj[n.hub];
        ctx.strokeStyle = `rgba(${rgb},${0.34 * depth * g * (0.35 + 0.65 * Math.min(1, Math.max(0, (hub.z - 0.62) / 0.25)))})`;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        const front = Math.min(1, Math.max(0, (hub.z - 0.62) / 0.25));
        // groups that are turned away fall back, so the one in front reads clearly
        const a = Math.min(1, depth * (0.25 + g * 1.1)) * (0.4 + 0.6 * front);
        ctx.fillStyle = `rgba(${rgb},${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, 6.2832);
        ctx.fill();
        // labels belong to the group facing the viewer; the rest stay as points
        if (front > 0.02) {
          const dx = p.x - hub.x;
          const dy = p.y - hub.y;
          ctx.font = `${w < 420 ? 12.5 : 14}px "Geist", sans-serif`;
          ctx.fillStyle = `rgba(226,232,242,${front * Math.min(1, 0.3 + g * 1.1)})`;
          if (Math.abs(dx) < 16) {
            ctx.textAlign = "center";
            ctx.fillText(n.label, p.x, p.y + (dy < 0 ? -13 : 13));
          } else {
            // side labels read outward from the ring, pulled back in if they would leave the figure
            ctx.textAlign = "left";
            const room = dx < 0 ? p.x - 15 : w - 15 - p.x;
            const cut = splitToFit(ctx, n.label, room);
            cut.forEach((line, k) => {
              const tw = ctx.measureText(line).width;
              const lx = dx < 0 ? p.x - 9 - tw : p.x + 9;
              const ly = p.y + (k - (cut.length - 1) / 2) * 13;
              ctx.fillText(line, Math.max(6, Math.min(w - 6 - tw, lx)), ly);
            });
          }
        }
      }
      // keep animating while turning, or always when free to idle-spin
      const idleSpin = !reduced && !inside && act === null;
      if (visible && (idleSpin || dragging || !settled)) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    kickRef.current = kick;

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kick();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(canvas);
    // labels are drawn with web fonts: repaint once they are in
    document.fonts.ready.then(kick);

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      [px, py] = local(e);
      canvas.setPointerCapture(e.pointerId);
      kick();
    };
    const move = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (dragging) {
        vy = (x - px) * 0.008;
        vx = (y - py) * 0.006;
        ay += vy;
        ax += vx;
        px = x;
        py = y;
      } else if (e.pointerType === "mouse") {
        inside = true;
        // the nearest hub under the pointer picks the group
        let best: number | null = null;
        let bd = 70 * 70;
        nodes.forEach((n, i) => {
          if (n.hub >= 0 || proj[i].z < 0) return;
          const d = (proj[i].x - x) ** 2 + (proj[i].y - y) ** 2;
          if (d < bd) {
            bd = d;
            best = n.group;
          }
        });
        if (best !== activeRef.current) onActiveRef.current(best);
      }
      kick();
    };
    const up = () => {
      dragging = false;
      // carry on the tour from whichever group was left in front
      let front = 0;
      nodes.forEach((n, i) => {
        if (n.hub < 0 && proj[i].z > proj[nodes.findIndex((m) => m.group === front)].z)
          front = n.group;
      });
      tour = front;
      holdUntil = performance.now() + HOLD_MS;
      kick();
    };
    const leave = () => {
      inside = false;
      if (activeRef.current !== null) onActiveRef.current(null);
      kick();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [groups, still]);

  // a card was hovered or left: make sure the figure is drawing
  useEffect(() => {
    kickRef.current();
  }, [active]);

  return (
    <canvas
      ref={ref}
      data-cursor
      role="img"
      aria-label="Interactive map of the toolchain: six clusters of tools, one per group listed beside it."
      className="block aspect-square w-full cursor-grab touch-pan-y active:cursor-grabbing"
    />
  );
}
