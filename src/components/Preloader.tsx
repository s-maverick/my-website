import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { site } from "@/content/site";
import { EASE } from "./Words";

const STAGES = ["loading weights", "compiling shaders", "indexing embeddings", "ready"];
const SEEN_KEY = "sp:seen";

/**
 * A real loader, not a delay: the count only reaches 100 once the 3D layer has
 * drawn its first frame and the fonts are in, so nothing heavy happens while
 * the page is being revealed. Repeat visits in the same tab get a much shorter one.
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
    const minMs = seen || reduced ? 350 : 1500;
    const maxMs = 7000;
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
      p += Math.max((target - p) * 0.09, target > p ? 0.25 : 0);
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
        }, 220);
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
      transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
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
            <p className="eyebrow mt-2 hidden text-faint sm:block">{site.roles.join(" / ")}</p>
          </div>
        </div>
        <div className="mt-6 h-px w-full bg-line">
          <div
            ref={bar}
            className="h-full origin-left bg-gradient-to-r from-blue to-green shadow-[0_0_14px_0_var(--color-blue)]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
