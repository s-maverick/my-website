import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { principles } from "@/content/about";
import { useMediaQuery } from "@/lib/hooks";
import { useQuality } from "@/lib/quality";
import { Emph } from "@/components/Emph";
import { SectionHeader } from "@/components/SectionHeader";
import { EASE, Reveal } from "@/components/Words";

/**
 * Wide screens: the section pins for three screens of scroll. Each rule takes
 * the left half in turn while the particle field on the right re-forms into a
 * picture of it (decision boundary → descent path → structured data).
 */
function Pinned() {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  useMotionValueEvent(scrollYProgress, "change", (p) =>
    setStep(Math.min(principles.length - 1, Math.floor(p * principles.length))),
  );
  const rule = principles[step];

  return (
    <section
      ref={section}
      id="principles"
      data-scene={rule.scene}
      className="relative"
      style={{ height: `${principles.length * 100 + 40}vh` }}
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="wrap grid grid-cols-2 gap-16">
          <div className="relative">
            <p className="eyebrow flex items-center gap-3 text-faint">
              <span aria-hidden className="h-px w-8 bg-line" />
              How I work
            </p>
            <h2 className="mt-4 text-xl tracking-[-0.02em] text-dim">
              Three rules I <span className="accent text-[1.15em]">actually</span> follow.
            </h2>

            <div className="relative mt-9 h-[27.5rem]">
              <AnimatePresence mode="wait">
                <motion.article
                  key={rule.n}
                  initial={{ opacity: 0, y: 36, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -28, filter: "blur(8px)" }}
                  transition={{ duration: 0.55, ease: EASE }}
                >
                  <span
                    aria-hidden
                    className="outline-type block text-[5.5rem] font-medium leading-none tracking-[-0.04em]"
                  >
                    {rule.n}
                  </span>
                  <h3 className="mt-5 text-balance text-[clamp(2.2rem,4.1vw,3.75rem)] font-medium leading-[1.03] tracking-[-0.04em]">
                    {rule.title}
                  </h3>
                  <p className="mt-6 max-w-lg text-lg leading-relaxed text-dim">{rule.body}</p>
                  <p className="mt-7 max-w-lg border-l border-blue/60 pl-4 text-[1rem] leading-relaxed text-ink/90">
                    <span className="eyebrow mb-1.5 block text-blue">Proof</span>
                    <Emph>{rule.proof}</Emph>
                  </p>
                </motion.article>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex items-center gap-4">
              <span className="text-sm tabular-nums text-ink">
                {rule.n} <span className="text-faint">/ 0{principles.length}</span>
              </span>
              <div className="h-px w-40 bg-line">
                <motion.div className="h-full origin-left bg-blue" style={{ scaleX: bar }} />
              </div>
            </div>
          </div>

          {/* the right half belongs to the 3D figure */}
          <div className="relative" aria-hidden>
            <AnimatePresence mode="wait">
              <motion.p
                key={rule.figure}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="eyebrow absolute bottom-0 right-0 text-right text-faint"
              >
                <span className="first-letter:uppercase block">{rule.figure}</span>
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Phones and tablets: a swipe row (phones) or three columns, no pinning. */
function Stacked() {
  return (
    <section id="principles" data-scene="boundary" className="wrap py-14 md:py-28">
      <SectionHeader size="md" label="How I work" title="Three rules I *actually* follow." />
      <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {principles.map((p, i) => (
          <Reveal
            key={p.n}
            delay={i * 0.08}
            className="panel flex w-[84%] shrink-0 snap-center flex-col rounded-2xl p-6 md:w-auto"
          >
            <span
              aria-hidden
              className="outline-type text-6xl font-medium leading-none tracking-[-0.05em]"
            >
              {p.n}
            </span>
            <h3 className="mt-5 text-2xl font-medium leading-tight tracking-[-0.03em]">
              {p.title}
            </h3>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-dim">{p.body}</p>
            <p className="mt-auto pt-6 text-[1rem] leading-relaxed text-ink/90">
              <span className="eyebrow mb-1.5 block border-t border-line pt-4 text-blue">
                Proof
              </span>
              <Emph>{p.proof}</Emph>
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Principles() {
  const roomy = useMediaQuery("(min-width: 1024px) and (min-height: 720px)");
  const reduce = useReducedMotion();
  // the pinned version leaves half the screen to the 3D figure, so it needs one
  const live = useQuality() !== "still";
  return roomy && !reduce && live ? <Pinned /> : <Stacked />;
}
