import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { education, work, type Degree, type Role } from "@/content/experience";
import { useIsDesktop } from "@/lib/hooks";
import { spotlight } from "@/lib/spotlight";
import { Minus, Plus } from "@/components/icons";
import { Emph } from "@/components/Emph";
import { SectionHeader } from "@/components/SectionHeader";
import { EASE, Reveal } from "@/components/Words";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// how many bullets show before "+ N more"
const PREVIEW = { mobile: 2, desktop: 3 };

function RoleRow({ role }: { role: Role }) {
  const desktop = useIsDesktop();
  const [toggled, setToggled] = useState<boolean | null>(null);
  // the current role opens by default where there is room; phones stay compact
  const open = toggled ?? (desktop && !!role.current);
  const preview = desktop ? PREVIEW.desktop : PREVIEW.mobile;
  const extra = role.points.length - preview;
  const shown = open ? role.points : role.points.slice(0, preview);

  return (
    <li className="glow-line border-t border-line">
      <Reveal
        y={20}
        className="group grid gap-x-10 gap-y-4 py-7 md:grid-cols-[14.5rem_minmax(0,1fr)] md:py-11"
      >
        <div className="flex items-baseline justify-between gap-4 md:block">
          <p className="eyebrow flex items-center gap-3 text-faint">{role.date}</p>
          <p className="flex items-center gap-2 text-[1.05rem] font-medium text-ink md:mt-2">
            {role.current && (
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full animate-pulse-dot rounded-full bg-sun" />
                <span className="relative inline-flex size-2 rounded-full bg-sun" />
              </span>
            )}
            {role.org}
            {role.current && <span className="sr-only">(current)</span>}
          </p>
        </div>

        <div>
          <h3 className="text-[clamp(1.45rem,2.5vw,2rem)] font-medium leading-tight tracking-[-0.03em] transition-colors duration-300 group-hover:text-blue">
            {role.title}
          </h3>
          <p className="mt-1.5 text-dim">{role.where}</p>

          <ul className="mt-5 max-w-3xl">
            <AnimatePresence initial={false}>
              {shown.map((p) => (
                <motion.li
                  key={p}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="overflow-hidden"
                >
                  <span className="flex gap-3.5 py-1.5 text-[1.06rem] leading-relaxed text-ink/90">
                    <span
                      aria-hidden
                      className="mt-[0.62em] size-[7px] shrink-0 rounded-[2px] bg-blue"
                    />
                    <span>
                      <Emph>{cap(p)}</Emph>
                    </span>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {extra > 0 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setToggled(!open)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-dim transition-colors hover:border-blue hover:text-blue"
            >
              {open ? <Minus width={12} height={12} /> : <Plus width={12} height={12} />}
              {open ? "Show less" : `${extra} more`}
            </button>
          )}
        </div>
      </Reveal>
    </li>
  );
}

function DegreeCard({ d, index }: { d: Degree; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Reveal
      delay={index * 0.08}
      className="h-auto w-[84%] shrink-0 snap-center md:h-full md:w-auto"
    >
      <article
        onPointerMove={spotlight}
        className="spot panel flex h-full flex-col rounded-2xl p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-blue">{d.short}</p>
          <p className="eyebrow text-faint">{d.date}</p>
        </div>
        <p className="mt-7 text-[2.6rem] font-medium leading-none tracking-[-0.04em] tabular-nums">
          {d.gpa}
          <span className="ml-1.5 text-base tracking-normal text-faint">/ {d.gpaOutOf} CGPA</span>
        </p>
        <h4 className="mt-5 text-lg font-medium leading-snug tracking-[-0.015em]">{d.title}</h4>
        <p className="mt-1 text-[1rem] text-dim">{d.where}</p>
        <p className="mt-4 text-[1rem] leading-relaxed text-ink/90">
          <span className="text-faint">Research focus: </span>
          {d.focus}
        </p>

        <div className="mt-auto pt-5">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-dim transition-colors hover:text-blue"
          >
            {open ? <Minus width={12} height={12} /> : <Plus width={12} height={12} />}
            Coursework
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex flex-wrap gap-1.5 overflow-hidden pt-3"
              >
                {d.coursework.map((c) => (
                  <li
                    key={c}
                    className="rounded-full border border-line px-2.5 py-1 text-xs text-dim"
                  >
                    {c}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </article>
    </Reveal>
  );
}

export function Experience() {
  return (
    <section id="experience" data-scene="streams" className="wrap py-14 md:py-28">
      <SectionHeader index="02" label="Experience" title="Where I've *shipped*.">
        Applied AI in insurance today. Client-facing engineering, machine learning and data science
        before that.
      </SectionHeader>

      <ol className="mt-12 border-b border-line md:mt-16">
        {work.map((r) => (
          <RoleRow key={r.title + r.date} role={r} />
        ))}
      </ol>

      <div id="education" className="mt-14 md:mt-24">
        <SectionHeader size="md" label="Education" title="Where I *studied*." />
        {/* phones: one swipe row; md+: three columns */}
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
          {education.map((d, i) => (
            <DegreeCard key={d.title} d={d} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
