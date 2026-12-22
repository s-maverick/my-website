import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform, type Variants } from "framer-motion";
import { bus } from "@/gl/bus";
import { builds, heroIntro, metrics } from "@/content/hero";
import { site } from "@/content/site";
import { useQuality } from "@/lib/quality";
import { ButtonLink } from "@/components/Button";
import { CountUp } from "@/components/CountUp";
import { ArrowDown, ArrowUpRight, FileText } from "@/components/icons";
import { Magnetic } from "@/components/Magnetic";
import { SocialLinks } from "@/components/SocialLinks";
import { EASE } from "@/components/Words";

const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.9, delay: d, ease: EASE } }),
};
const letters: Variants = {
  hidden: {},
  show: (d: number) => ({ transition: { staggerChildren: 0.035, delayChildren: d } }),
};
const letter: Variants = {
  hidden: { y: "108%" },
  show: { y: 0, transition: { duration: 1.1, ease: EASE } },
};

/** One word of the name; each letter rises out of a mask. */
function NameWord({ text, show, delay }: { text: string; show: boolean; delay: number }) {
  // the mask comes off once the letters have risen, so their hover glow isn't clipped
  const [risen, setRisen] = useState(false);
  return (
    <motion.span
      aria-hidden
      className={`-mb-[0.12em] inline-flex pb-[0.12em] pr-[0.04em] ${risen ? "name-glitch" : "overflow-hidden"}`}
      data-text={text}
      variants={letters}
      custom={delay}
      initial="hidden"
      animate={show ? "show" : "hidden"}
      onAnimationComplete={(name) => name === "show" && setRisen(true)}
    >
      {[...text].map((ch, i) => (
        <motion.span key={i} variants={letter} className="inline-block">
          <span className="name-letter">{ch}</span>
        </motion.span>
      ))}
    </motion.span>
  );
}

/** The rotating noun in "I build ___ that actually ship." */
function BuildRotator({ play }: { play: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => setI((v) => (v + 1) % builds.length), 2600);
    return () => clearInterval(id);
  }, [play]);
  return (
    <span className="-my-[0.16em] inline-flex overflow-hidden py-[0.16em] align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={builds[i]}
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-110%", opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="accent inline-block whitespace-nowrap text-[1.12em] leading-none"
        >
          {builds[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Labels for the live retrieval figure. The 3D stage reports where the query
 * and its nearest chunks are on screen; this writes them straight to the DOM.
 */
function RetrievalHud() {
  const ring = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const shown = [-1, -1, -1];
    bus.onHud((h) => {
      const r = ring.current;
      if (r) {
        r.style.opacity = h.active ? (h.auto ? "1" : "0.55") : "0";
        r.style.transform = `translate3d(${h.qx}px, ${h.qy}px, 0) translate(-50%, -50%)`;
      }
      tags.current.forEach((el, j) => {
        if (!el) return;
        const hit = h.active ? h.hits[j] : undefined;
        if (!hit) {
          el.style.opacity = "0";
          return;
        }
        el.style.opacity = "1";
        // near the right edge the label sits to the left of its point
        el.style.transform =
          hit.x > window.innerWidth - 170
            ? `translate3d(${hit.x - 12}px, ${hit.y - 7}px, 0) translateX(-100%)`
            : `translate3d(${hit.x + 12}px, ${hit.y - 7}px, 0)`;
        if (shown[j] !== hit.id || j === 0) {
          shown[j] = hit.id;
          el.textContent = `chunk_${String(hit.id).padStart(4, "0")} · ${hit.score.toFixed(2)}`;
        }
      });
    });
    return () => bus.onHud(null);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      {/* the query vector */}
      <div
        ref={ring}
        className="absolute left-0 top-0 size-5 rounded-full border border-ink/80 opacity-0 transition-opacity duration-500"
      >
        <span className="absolute inset-[6px] rounded-full bg-ink" />
        <span className="absolute left-7 top-1/2 hidden -translate-y-1/2 whitespace-nowrap text-[13px] tracking-wide text-ink/90 sm:block">
          Query
        </span>
      </div>
      {[0, 1, 2].map((j) => (
        <div
          key={j}
          ref={(el) => {
            tags.current[j] = el;
          }}
          className="absolute left-0 top-0 hidden whitespace-nowrap rounded-sm bg-bg/75 px-1.5 py-0.5 text-[13px] tabular-nums tracking-wide text-ink/85 opacity-0 transition-opacity duration-300 sm:block"
        />
      ))}
    </div>
  );
}

/** `show` flips when the preloader lifts; everything here is mounted and laid out before that. */
export function Hero({ show }: { show: boolean }) {
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const live = useQuality() !== "still";
  const state = show ? "show" : "hidden";

  return (
    <section
      ref={section}
      id="top"
      data-scene="clusters"
      className="relative flex min-h-svh flex-col"
    >
      {live && <RetrievalHud />}

      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="wrap relative z-10 flex flex-1 flex-col justify-center pb-8 pt-28 short:pb-5 short:pt-24"
      >
        <motion.p
          variants={rise}
          custom={0.1}
          initial="hidden"
          animate={state}
          className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.05rem] text-ink"
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-pulse-dot rounded-full bg-sun" />
            <span className="relative inline-flex size-2 rounded-full bg-sun" />
          </span>
          {site.roles[0]}
        </motion.p>

        <h1
          aria-label={site.name}
          className="mt-6 text-[clamp(4.1rem,11vw,10.25rem)] font-medium leading-[0.86] tracking-[-0.058em] short:mt-4 short:text-[clamp(4.1rem,9.6vw,10.25rem)]"
        >
          <NameWord text="Sangam" show={show} delay={0.15} />{" "}
          <NameWord text="Patil" show={show} delay={0.32} />
        </h1>

        <motion.p
          variants={rise}
          custom={0.7}
          initial="hidden"
          animate={state}
          className="mt-7 text-[clamp(1.55rem,3.3vw,2.85rem)] leading-[1.12] tracking-[-0.03em] text-ink/90 short:mt-5 short:text-[clamp(1.55rem,2.9vw,2.85rem)]"
        >
          <span className="sr-only">I build AI systems that actually ship.</span>
          <span aria-hidden>
            I build <BuildRotator play={show} />
            <br />
            that actually ship.
          </span>
        </motion.p>

        <motion.p
          variants={rise}
          custom={0.85}
          initial="hidden"
          animate={state}
          className="mt-7 max-w-[33rem] leading-relaxed text-dim sm:text-[1.1rem] short:mt-5 short:text-[1.02rem]"
        >
          {heroIntro.before}
          <span className="text-ink">{heroIntro.org}</span>
          {heroIntro.after}
        </motion.p>

        <motion.div
          variants={rise}
          custom={1}
          initial="hidden"
          animate={state}
          className="mt-9 flex flex-wrap items-center gap-3 short:mt-6"
        >
          <Magnetic>
            <ButtonLink href="#work" icon={<ArrowDown />}>
              View work
            </ButtonLink>
          </Magnetic>
          {site.resumeUrl && (
            <Magnetic>
              <ButtonLink
                variant="ghost"
                href={site.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                icon={<FileText />}
              >
                Résumé
              </ButtonLink>
            </Magnetic>
          )}
          <Magnetic>
            <ButtonLink variant="ghost" href="#contact" icon={<ArrowUpRight />}>
              Get in touch
            </ButtonLink>
          </Magnetic>
          <span aria-hidden className="mx-1 hidden h-6 w-px bg-line sm:block" />
          <SocialLinks />
        </motion.div>
      </motion.div>

      {/* caption for the live figure on the right */}
      {live && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: show ? 1 : 0 }}
          transition={{ delay: 2.2, duration: 1 }}
          className="pointer-events-none absolute inset-x-0 bottom-[11.5rem] hidden lg:block short:bottom-[9.5rem]"
        >
          <p className="wrap eyebrow text-right text-faint">
            <span className="text-blue">Live search demo</span>
            <span className="ml-auto block max-w-[21rem] text-dim">
              Move your mouse through the cloud to find the nearest points
            </span>
          </p>
        </motion.div>
      )}

      {/* headline results, straight from the work */}
      <motion.div
        variants={rise}
        custom={1.15}
        initial="hidden"
        animate={state}
        className="wrap relative z-10 pb-7 short:pb-4"
      >
        <ul className="grid grid-cols-2 border-t border-line lg:grid-cols-4">
          {metrics.map((m, i) => (
            <li
              key={m.label}
              className={`py-5 lg:py-6 short:py-4 ${i % 2 ? "pl-5" : ""} ${i ? "lg:border-l lg:border-line lg:pl-7" : ""} ${i > 1 ? "border-t border-line lg:border-t-0" : ""}`}
            >
              <p className="text-[clamp(2.1rem,3.5vw,3.1rem)] font-medium leading-none tracking-[-0.04em] text-blue tabular-nums">
                <CountUp value={m.value} play={show} />
              </p>
              <p className="eyebrow mt-3 text-ink first-letter:uppercase">{m.label}</p>
              <p className="mt-1 text-sm leading-snug text-dim first-letter:uppercase">{m.note}</p>
            </li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}
