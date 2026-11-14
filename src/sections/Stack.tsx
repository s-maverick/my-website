import { useState } from "react";
import { groupColor, stackGroups } from "@/content/stack";
import { spotlight } from "@/lib/spotlight";
import { SectionHeader } from "@/components/SectionHeader";
import { SkillSpace } from "@/components/SkillSpace";
import { Reveal } from "@/components/Words";

export function Stack() {
  // hovering a card lights its cluster in the figure, and the other way round
  const [active, setActive] = useState<number | null>(null);
  // the group currently facing the viewer in the figure
  const [front, setFront] = useState(0);

  return (
    <section id="stack" data-scene="dust" className="wrap py-20 md:py-36">
      <SectionHeader index="05" label="Toolchain" title="What I reach for, *by default*." />

      <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        <Reveal className="panel ticks overflow-hidden rounded-2xl lg:sticky lg:top-24">
          <p className="eyebrow flex items-center justify-between gap-4 px-5 pt-4 text-faint">
            <span className="shrink-0">
              <span className="text-blue">fig. 03</span> · skill space
            </span>
            <span className="text-right">{stackGroups[active ?? front].label}</span>
          </p>
          <SkillSpace
            groups={stackGroups}
            active={active}
            onActive={setActive}
            onFront={setFront}
          />
          <p className="eyebrow px-5 pb-4 text-center text-faint">drag to rotate</p>
        </Reveal>

        {/* phones: one swipe row; sm+: a grid */}
        <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
          {stackGroups.map((g, i) => (
            <li key={g.label} className="w-[80%] shrink-0 snap-center sm:w-auto">
              <Reveal delay={i * 0.05} y={16} className="h-full">
                <div
                  onPointerMove={spotlight}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  className={`spot panel h-full rounded-2xl p-5 transition-colors duration-300 ${active === i ? "!border-white/25" : ""}`}
                >
                  <h3 className="eyebrow flex items-center gap-2.5 text-dim">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: `rgb(${groupColor(i)})` }}
                    />
                    {g.label}
                    <span className="ml-auto tabular-nums text-faint">
                      {String(g.items.length).padStart(2, "0")}
                    </span>
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {g.items.map((it) => (
                      <li
                        key={it}
                        className="glow-hover rounded-full border border-line bg-white/[0.02] px-3 py-1.5 text-[0.82rem] text-ink/90"
                      >
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
