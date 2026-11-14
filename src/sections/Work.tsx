import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { projectFilters, projects, type Project } from "@/content/projects";
import { useIsDesktop } from "@/lib/hooks";
import { spotlight } from "@/lib/spotlight";
import { CountUp } from "@/components/CountUp";
import { Figure } from "@/components/Figure";
import { ArrowUpRight, GitHub, Minus, Plus } from "@/components/icons";
import { Magnetic } from "@/components/Magnetic";
import { SectionHeader } from "@/components/SectionHeader";
import { EASE } from "@/components/Words";

// cards shown before "show more": keeps the section short, especially on phones
const COLLAPSED = { mobile: 3, desktop: 5 };

function ProjectCard({ p, featured, index }: { p: Project; featured: boolean; index: number }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.7, delay: (index % 2) * 0.08, ease: EASE }}
      onPointerMove={spotlight}
      className={`spot panel group flex flex-col rounded-2xl ${featured ? "md:col-span-2 md:flex-row" : ""}`}
    >
      {/* the figure */}
      <div
        className={`relative overflow-hidden border-b border-line bg-black/25 ${
          featured
            ? "h-40 rounded-t-2xl md:h-auto md:min-h-[21rem] md:w-[46%] md:rounded-l-2xl md:rounded-tr-none md:border-b-0 md:border-r"
            : "h-40 rounded-t-2xl md:h-48"
        }`}
      >
        <Figure kind={p.figure} seed={p.slug} />
        <p className="eyebrow pointer-events-none absolute left-5 top-4 text-faint">
          <span className="text-blue">{String(index + 1).padStart(2, "0")}</span> · {p.caption}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <p className="eyebrow pt-1.5 text-blue">{p.tag}</p>
          {p.link && (
            <a
              href={p.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${p.title} on ${p.linkLabel}`}
              className="glow-hover inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-dim"
            >
              <GitHub width={13} height={13} />
              {p.linkLabel}
              <ArrowUpRight width={12} height={12} />
            </a>
          )}
        </div>
        <h3
          className={`mt-3 text-balance font-medium leading-tight tracking-[-0.03em] ${featured ? "text-[clamp(1.6rem,2.6vw,2.2rem)]" : "text-2xl"}`}
        >
          {p.title}
        </h3>
        <p className="mt-3 text-[0.92rem] leading-relaxed text-dim">{p.blurb}</p>

        <ul className="mt-5 flex flex-wrap gap-1.5">
          {p.stack.map((s) => (
            <li
              key={s}
              className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-dim transition-colors duration-300 group-hover:border-white/20"
            >
              {s}
            </li>
          ))}
        </ul>

        <dl className="mt-auto grid grid-cols-3 gap-4 pt-7">
          {p.metrics.map((m) => (
            <div key={m.k} className="border-t border-line pt-3.5">
              <dd className="text-[1.05rem] leading-tight tracking-[-0.01em] text-ink">
                <CountUp value={m.v} />
              </dd>
              <dt className="mt-1.5 font-mono text-[10px] uppercase leading-snug tracking-[0.12em] text-faint">
                {m.k}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </motion.article>
  );
}

export function Work() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const desktop = useIsDesktop();
  const [filter, setFilter] = useState(projectFilters[0]);
  const [expanded, setExpanded] = useState(false);

  const shown = projects.filter(filter.match);
  const limit = desktop ? COLLAPSED.desktop : COLLAPSED.mobile;
  const visible = expanded ? shown : shown.slice(0, limit);
  const hiddenCount = shown.length - visible.length;

  const collapse = () => {
    setExpanded(false);
    // don't strand the reader far below the now-shorter grid
    if ((section.current?.getBoundingClientRect().top ?? 0) < 0) {
      section.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <section ref={section} id="work" data-scene="streams" className="wrap py-20 md:py-36">
      <SectionHeader index="03" label="Selected work" title="Things I shipped that someone *used*.">
        Client, academic and personal builds. Each one solved a real problem for a real person,
        usually with a deadline.
      </SectionHeader>

      <div className="no-scrollbar -mx-5 mt-10 flex items-center gap-2 overflow-x-auto px-5 md:mx-0 md:mt-14 md:flex-wrap md:px-0">
        {projectFilters.map((f) => {
          const on = f.label === filter.label;
          return (
            <button
              key={f.label}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f)}
              className={`relative shrink-0 rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                on
                  ? "border-transparent text-bg"
                  : "border-line text-dim hover:border-white/30 hover:text-ink"
              }`}
            >
              {on && (
                <motion.span
                  layoutId="work-filter"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                />
              )}
              <span className="relative">{f.label}</span>
            </button>
          );
        })}
        <span
          className="ml-auto shrink-0 pl-3 font-mono text-xs tabular-nums text-faint"
          aria-live="polite"
        >
          {String(shown.length).padStart(2, "0")} / {projects.length}
        </span>
      </div>

      <motion.div layout id="project-grid" className="mt-8 grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {visible.map((p, i) => (
            <ProjectCard key={p.slug} p={p} index={i} featured={desktop && i === 0} />
          ))}
        </AnimatePresence>
      </motion.div>

      {shown.length > limit && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <Magnetic>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="project-grid"
              onClick={expanded ? collapse : () => setExpanded(true)}
              className="panel glow-hover inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-medium"
            >
              {expanded ? <Minus /> : <Plus />}
              {expanded
                ? "Show less"
                : `${hiddenCount} more project${hiddenCount === 1 ? "" : "s"}`}
            </button>
          </Magnetic>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-faint">
            showing {visible.length} of {shown.length}
          </span>
        </div>
      )}
    </section>
  );
}
