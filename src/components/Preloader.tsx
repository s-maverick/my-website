import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { site } from "@/content/site";
import { quality } from "@/lib/quality";
import { EASE } from "./Words";

const STAGES = ["Loading weights", "Compiling shaders", "Indexing embeddings", "Ready"];
const SEEN_KEY = "sp:seen";

/**
 * Covers the moment while fonts and the first 3D frame arrive. It waits for them
 * only briefly: on a slow device or connection the page opens anyway and the 3D
 * fades in behind it when it is ready.
 */
export function Preloader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* private mode */
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minMs = seen || reduced || quality.get() === "still" ? 150 : 700;
    const maxMs = quality.get() === "still" ? 500 : 1800;
    const t0 = performance.now();
    let fonts = false;
    document.fonts.ready.then(() => (fonts = true));
    let p = 0;
    let raf = 0;
    let finished = false;
    const tick = (now: number) => {
      const elapsed = now - t0;
      const ok = (readyRef.current && fonts) || elapsed > maxMs;
      // creep toward 90 while waiting, run to 100 once everything is in
      const target = ok && elapsed > minMs ? 100 : Math.min(90, (elapsed / (minMs + 900)) * 90);
      p += Math.max((target - p) * 0.16, target > p ? 0.5 : 0);
      p = Math.min(p, target);
      const shown = Math.round(p);
      if (count.current) count.current.textContent = String(shown).padStart(3, "0");
      if (bar.current) bar.current.style.transform = `scaleX(${p / 100})`;
      if (label.current)
        label.current.textContent = STAGES[Math.min(STAGES.length - 1, Math.floor(p / 34))];
      if (shown >= 100 && !finished) {
        finished = true;
        // hold on 100 for a beat, then lift
        setTimeout(() => {
          setLeaving(true);
          onDone();
        }, 90);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a click or key skips the wait
  useEffect(() => {
    if (leaving) return;
    const skip = () => {
      setLeaving(true);
      onDone();
    };
    window.addEventListener("keydown", skip, { once: true });
    return () => window.removeEventListener("keydown", skip);
  }, [leaving, onDone]);

  if (gone) return null;
  return (
    <motion.div
      role="status"
      aria-label="Loading"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-bg"
      initial={false}
      animate={leaving ? { clipPath: "inset(0% 0% 100% 0%)" } : { clipPath: "inset(0% 0% 0% 0%)" }}
      transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => leaving && setGone(true)}
      onClick={() => {
        if (!leaving) {
          setLeaving(true);
          onDone();
        }
      }}
    >
      <div className="wrap flex items-center justify-between pt-6 text-sm">
        <span className="font-medium tracking-tight">{site.name}</span>
        <span className="eyebrow text-faint">Portfolio · {new Date().getFullYear()}</span>
      </div>

      <motion.div
        className="wrap pb-8"
        animate={leaving ? { y: -60, opacity: 0 } : { y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <div className="flex items-end justify-between gap-6">
          <span
            ref={count}
            className="text-[clamp(5rem,19vw,13rem)] font-light leading-[0.8] tracking-[-0.06em] tabular-nums"
          >
            000
          </span>
          <div className="pb-2 text-right">
            <p className="eyebrow text-blue">
              <span ref={label}>{STAGES[0]}</span>
            </p>
            <p className="eyebrow mt-2 hidden text-faint sm:block">{site.roles[0]}</p>
          </div>
        </div>
        <div className="mt-6 h-px w-full bg-line">
          <div
            ref={bar}
            className="h-full origin-left bg-gradient-to-r from-blue to-ink shadow-[0_0_14px_0_var(--color-blue)]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
