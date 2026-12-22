import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { bio, facts } from "@/content/about";
import { useIsDesktop } from "@/lib/hooks";
import { Minus, Plus } from "@/components/icons";
import { SectionHeader } from "@/components/SectionHeader";
import { Reveal } from "@/components/Words";

function ScrubWord({
  children,
  progress,
  range,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.5, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

/** The lead paragraph lights up word by word as it is scrolled through. */
function ScrubText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.5"] });
  const words = text.split(" ");
  return (
    <p
      ref={ref}
      className="text-[clamp(1.4rem,2.9vw,2.45rem)] leading-[1.24] tracking-[-0.025em] text-ink"
    >
      {reduce
        ? text
        : words.map((w, i) => (
            <ScrubWord
              key={i}
              progress={scrollYProgress}
              range={[i / words.length, Math.min(1, (i + 4) / words.length)]}
            >
              {w}
            </ScrubWord>
          ))}
    </p>
  );
}

export function About() {
  const desktop = useIsDesktop();
  // phones keep the section short: the rest of the bio sits behind "Read more"
  const [more, setMore] = useState(false);
  const showRest = desktop || more;
  return (
    <section id="about" data-scene="dust" className="wrap py-14 md:py-28">
      <SectionHeader
        index="01"
        label="About"
        title="I work where models meet the *people* who use them."
      />

      <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-[13rem_minmax(0,1fr)] md:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] lg:gap-x-20 lg:gap-y-14">
        <div className="sm:col-span-2 lg:col-span-1">
          <ScrubText text={bio.lead} />
          {showRest &&
            bio.rest.map((p, i) => (
              <Reveal key={i} delay={0.05 * i}>
                <p className="mt-6 max-w-2xl text-[1.08rem] leading-relaxed text-dim">{p}</p>
              </Reveal>
            ))}
          {!desktop && (
            <button
              type="button"
              aria-expanded={more}
              onClick={() => setMore((v) => !v)}
              className="glow-hover mt-6 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-dim"
            >
              {more ? <Minus width={12} height={12} /> : <Plus width={12} height={12} />}
              {more ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        <Reveal className="mx-auto w-full max-w-[12rem] self-center sm:max-w-none">
          <div className="portrait">
            <img
              src="/sangam.webp"
              alt="Sangam Patil"
              width={960}
              height={1016}
              loading="lazy"
              decoding="async"
            />
          </div>
        </Reveal>
        {/* quick facts: two columns, three across the full width on wide screens */}
        <dl className="grid grid-cols-2 border-t border-line lg:col-span-2 lg:grid-cols-3">
          {facts.map((f, i) => (
            <Reveal
              key={f.k}
              delay={0.04 * i}
              y={14}
              className="border-b border-line py-4 pr-5 lg:py-5 lg:pr-10"
            >
              <dt className="eyebrow text-blue">{f.k}</dt>
              <dd className="mt-1 leading-snug text-ink">{f.v}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
